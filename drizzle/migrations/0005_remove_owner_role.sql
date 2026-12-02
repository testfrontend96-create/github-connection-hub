CREATE OR REPLACE FUNCTION public.my_admin_role()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT CASE WHEN public.is_admin() THEN 'editor' WHEN public.is_staff() THEN 'viewer' ELSE 'none' END
$function$;

CREATE OR REPLACE FUNCTION public.sync_admin_role(_uid uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE u record; a record;
BEGIN
  SELECT id, lower(email) AS email, email_confirmed_at INTO u FROM auth.users WHERE id = _uid;
  IF u.id IS NULL THEN RETURN; END IF;
  SELECT enabled, role INTO a FROM public.admin_emails WHERE email = u.email;
  -- Verified company-domain accounts are editors by default; an explicit admin_emails row (viewer / revoked) wins.
  IF u.email_confirmed_at IS NOT NULL AND (
       (a.enabled IS TRUE AND a.role = 'editor')
       OR (a.enabled IS NULL AND split_part(u.email, '@', 2) = 'biohackers.world')
     ) THEN
    INSERT INTO public.user_roles(user_id, role) VALUES (u.id, 'admin') ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM public.user_roles WHERE user_id = u.id AND role = 'admin';
  END IF;
END $function$;

CREATE OR REPLACE FUNCTION public.set_team_role(target_email text, new_role text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE e text := lower(trim(target_email)); uid uuid;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Only editors can change roles'; END IF;
  IF e !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' OR length(e) > 255 THEN RAISE EXCEPTION 'Invalid email'; END IF;
  IF new_role NOT IN ('editor','viewer','revoked') THEN RAISE EXCEPTION 'Invalid role'; END IF;
  -- Nobody changes their own access, so at least one editor always remains.
  IF e = (SELECT lower(email) FROM auth.users WHERE id = auth.uid()) THEN RAISE EXCEPTION 'You cannot change your own access'; END IF;
  INSERT INTO public.admin_emails(email, enabled, role, added_by, updated_at)
  VALUES (e, new_role <> 'revoked', CASE WHEN new_role = 'revoked' THEN 'viewer' ELSE new_role END, auth.uid(), now())
  ON CONFLICT (email) DO UPDATE SET enabled = EXCLUDED.enabled,
    role = CASE WHEN new_role = 'revoked' THEN public.admin_emails.role ELSE EXCLUDED.role END,
    added_by = EXCLUDED.added_by, updated_at = now();
  SELECT id INTO uid FROM auth.users WHERE lower(email) = e;
  IF uid IS NOT NULL THEN
    PERFORM public.sync_admin_role(uid);
    UPDATE public.admin_requests SET status = CASE WHEN new_role = 'revoked' THEN 'declined' ELSE 'approved' END WHERE user_id = uid;
  END IF;
END $function$;

CREATE OR REPLACE FUNCTION public.decline_admin_request(target_user uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Only editors can manage access'; END IF;
  UPDATE public.admin_requests SET status = 'declined' WHERE user_id = target_user;
END $function$;

CREATE OR REPLACE FUNCTION public.list_team()
 RETURNS TABLE(email text, name text, avatar text, last_sign_in_at timestamp with time zone, role text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.is_staff() THEN RAISE EXCEPTION 'Team members only'; END IF;
  RETURN QUERY
  SELECT t.email, t.name, t.avatar, t.last_sign_in_at, t.role FROM (
    SELECT e.email,
      coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name')::text AS name,
      coalesce(u.raw_user_meta_data->>'avatar_url', u.raw_user_meta_data->>'picture')::text AS avatar,
      u.last_sign_in_at,
      (CASE WHEN a.enabled = false THEN 'revoked'
            WHEN a.role IS NOT NULL THEN a.role
            WHEN split_part(e.email, '@', 2) = 'biohackers.world' THEN 'editor'
            ELSE 'viewer' END)::text AS role
    FROM (
      SELECT lower(au.email) AS email FROM auth.users au
        WHERE au.email_confirmed_at IS NOT NULL AND (split_part(lower(au.email), '@', 2) = 'biohackers.world' OR au.id IN (SELECT user_id FROM public.user_roles))
      UNION SELECT ae.email FROM public.admin_emails ae
    ) e
    LEFT JOIN auth.users u ON lower(u.email) = e.email
    LEFT JOIN public.admin_emails a ON a.email = e.email
  ) t
  ORDER BY CASE t.role WHEN 'editor' THEN 1 WHEN 'viewer' THEN 2 ELSE 3 END, 1;
END $function$;

DROP POLICY IF EXISTS "Own or owner read requests" ON public.admin_requests;
CREATE POLICY "Own or editor read requests" ON public.admin_requests FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());

COMMENT ON FUNCTION public.is_owner() IS 'DEPRECATED: the owner role was removed; team management is gated by is_admin()';
COMMENT ON FUNCTION public.is_owner_email(text) IS 'DEPRECATED: the owner role was removed';

DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT id FROM auth.users LOOP
    PERFORM public.sync_admin_role(r.id);
  END LOOP;
END $$;