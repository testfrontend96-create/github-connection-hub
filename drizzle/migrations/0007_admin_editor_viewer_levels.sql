ALTER TABLE public.admin_emails DROP CONSTRAINT IF EXISTS admin_emails_role;
ALTER TABLE public.admin_emails DROP CONSTRAINT IF EXISTS admin_emails_role_check;
UPDATE public.admin_emails SET role = 'admin' WHERE role = 'editor';
ALTER TABLE public.admin_emails ADD CONSTRAINT admin_emails_role CHECK (role = ANY (ARRAY['admin'::text, 'editor'::text, 'viewer'::text]));
ALTER TABLE public.admin_emails ALTER COLUMN role SET DEFAULT 'viewer';

-- One place decides a person's level: an admin_emails row wins (revocation first),
-- otherwise verified company-domain accounts get the default level.
CREATE OR REPLACE FUNCTION public.effective_team_role(_email text)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT CASE
    WHEN a.enabled = false THEN 'revoked'
    WHEN a.role IS NOT NULL THEN a.role
    WHEN split_part(lower(_email), '@', 2) = 'biohackers.world' THEN 'admin'
    ELSE 'none' END
  FROM (SELECT 1) x LEFT JOIN public.admin_emails a ON a.email = lower(_email)
$$;
REVOKE EXECUTE ON FUNCTION public.effective_team_role(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.effective_team_role(text) TO service_role;

-- Team managers: the Admin level only.
CREATE OR REPLACE FUNCTION public.is_team_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users u
    WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL
      AND public.effective_team_role(u.email) = 'admin'
  )
$$;
REVOKE EXECUTE ON FUNCTION public.is_team_admin() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_team_admin() TO authenticated, service_role;

-- Level shown to the panel: admin, editor, viewer or none.
CREATE OR REPLACE FUNCTION public.my_team_role()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT CASE WHEN public.is_admin() AND public.is_team_admin() THEN 'admin'
              WHEN public.is_admin() THEN 'editor'
              WHEN public.is_staff() THEN 'viewer' ELSE 'none' END
$$;
REVOKE EXECUTE ON FUNCTION public.my_team_role() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_team_role() TO authenticated, service_role;

-- Admins and Editors both hold the content-editing role.
CREATE OR REPLACE FUNCTION public.sync_admin_role(_uid uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE u record;
BEGIN
  SELECT id, lower(email) AS email, email_confirmed_at INTO u FROM auth.users WHERE id = _uid;
  IF u.id IS NULL THEN RETURN; END IF;
  IF u.email_confirmed_at IS NOT NULL AND public.effective_team_role(u.email) IN ('admin','editor') THEN
    INSERT INTO public.user_roles(user_id, role) VALUES (u.id, 'admin') ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM public.user_roles WHERE user_id = u.id AND role = 'admin';
  END IF;
END $function$;

CREATE OR REPLACE FUNCTION public.team_members()
RETURNS TABLE(email text, name text, avatar text, last_sign_in_at timestamp with time zone, role text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  SELECT t.email, t.name, t.avatar, t.last_sign_in_at, t.role FROM (
    SELECT e.email,
      coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name')::text AS name,
      coalesce(u.raw_user_meta_data->>'avatar_url', u.raw_user_meta_data->>'picture')::text AS avatar,
      u.last_sign_in_at,
      (CASE public.effective_team_role(e.email) WHEN 'none' THEN 'viewer' ELSE public.effective_team_role(e.email) END)::text AS role
    FROM (
      SELECT lower(au.email) AS email FROM auth.users au
        WHERE au.email_confirmed_at IS NOT NULL AND (split_part(lower(au.email), '@', 2) = 'biohackers.world' OR au.id IN (SELECT user_id FROM public.user_roles))
      UNION SELECT ae.email FROM public.admin_emails ae
    ) e
    LEFT JOIN auth.users u ON lower(u.email) = e.email
  ) t
  ORDER BY CASE t.role WHEN 'admin' THEN 1 WHEN 'editor' THEN 2 WHEN 'viewer' THEN 3 ELSE 4 END, 1
$function$;
REVOKE EXECUTE ON FUNCTION public.team_members() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.team_members() TO service_role;

-- The full team list with levels is for Admins only.
CREATE OR REPLACE FUNCTION public.list_team()
RETURNS TABLE(email text, name text, avatar text, last_sign_in_at timestamp with time zone, role text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
BEGIN
  IF NOT public.is_team_admin() THEN RAISE EXCEPTION 'Admins only'; END IF;
  RETURN QUERY SELECT * FROM public.team_members();
END $function$;

-- Names for "who edited this" stay available to the whole team.
CREATE OR REPLACE FUNCTION public.list_admins()
RETURNS TABLE(email text, name text, avatar text, last_sign_in_at timestamp with time zone, has_access boolean, source text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
BEGIN
  IF NOT public.is_staff() THEN RAISE EXCEPTION 'Team members only'; END IF;
  RETURN QUERY SELECT t.email, t.name, t.avatar, t.last_sign_in_at, t.role IN ('admin','editor'), initcap(t.role) FROM public.team_members() t;
END $function$;

CREATE OR REPLACE FUNCTION public.set_team_role(target_email text, new_role text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE e text := lower(trim(target_email)); uid uuid;
BEGIN
  IF NOT public.is_team_admin() THEN RAISE EXCEPTION 'Only admins can change roles'; END IF;
  IF e !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' OR length(e) > 255 THEN RAISE EXCEPTION 'Invalid email'; END IF;
  IF new_role NOT IN ('admin','editor','viewer','revoked') THEN RAISE EXCEPTION 'Invalid role'; END IF;
  SELECT id INTO uid FROM auth.users WHERE lower(email) = e;
  -- The last admin cannot be demoted or removed, so someone can always manage the team.
  IF new_role <> 'admin' AND public.effective_team_role(e) = 'admin'
     AND NOT EXISTS (SELECT 1 FROM auth.users o WHERE lower(o.email) <> e AND o.email_confirmed_at IS NOT NULL
                       AND public.effective_team_role(o.email) = 'admin') THEN
    RAISE EXCEPTION 'At least one admin must remain';
  END IF;
  INSERT INTO public.admin_emails(email, enabled, role, added_by, updated_at)
  VALUES (e, new_role <> 'revoked', CASE WHEN new_role = 'revoked' THEN 'viewer' ELSE new_role END, auth.uid(), now())
  ON CONFLICT (email) DO UPDATE SET enabled = EXCLUDED.enabled,
    role = CASE WHEN new_role = 'revoked' THEN public.admin_emails.role ELSE EXCLUDED.role END,
    added_by = EXCLUDED.added_by, updated_at = now();
  IF uid IS NOT NULL THEN
    PERFORM public.sync_admin_role(uid);
    UPDATE public.admin_requests SET status = CASE WHEN new_role = 'revoked' THEN 'declined' ELSE 'approved' END WHERE user_id = uid;
  END IF;
END $function$;

CREATE OR REPLACE FUNCTION public.decline_admin_request(target_user uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
BEGIN
  IF NOT public.is_team_admin() THEN RAISE EXCEPTION 'Only admins can manage access'; END IF;
  UPDATE public.admin_requests SET status = 'declined' WHERE user_id = target_user;
END $function$;

DROP POLICY IF EXISTS "Admins read admin emails" ON public.admin_emails;
CREATE POLICY "Admins read admin emails" ON public.admin_emails FOR SELECT TO authenticated USING ((select public.is_team_admin()));
DROP POLICY IF EXISTS "Own or editor read requests" ON public.admin_requests;
CREATE POLICY "Own or admin read requests" ON public.admin_requests FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR (select public.is_team_admin()));