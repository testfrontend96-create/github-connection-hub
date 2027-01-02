ALTER TABLE public.admin_emails DROP CONSTRAINT admin_emails_role;
ALTER TABLE public.admin_emails ADD CONSTRAINT admin_emails_role CHECK (role = ANY (ARRAY['admin'::text, 'operator'::text, 'editor'::text, 'viewer'::text]));

-- Admins and Operators may read Analytics. Team management and tracking settings stay on is_team_admin().
CREATE OR REPLACE FUNCTION public.can_view_analytics()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM auth.users u
    WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL
      AND public.effective_team_role(u.email) IN ('admin','operator')
  )
$function$;
REVOKE EXECUTE ON FUNCTION public.can_view_analytics() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_view_analytics() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_staff()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM auth.users u
    WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL
      AND public.effective_team_role(u.email) IN ('admin','operator','editor','viewer')
  )
$function$;

CREATE OR REPLACE FUNCTION public.my_team_role()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT CASE WHEN public.is_admin() AND public.is_team_admin() THEN 'admin'
              WHEN public.is_admin() AND public.can_view_analytics() THEN 'operator'
              WHEN public.is_admin() THEN 'editor'
              WHEN public.is_staff() THEN 'viewer' ELSE 'none' END
$function$;

CREATE OR REPLACE FUNCTION public.sync_admin_role(_uid uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE u record;
BEGIN
  SELECT id, lower(email) AS email, email_confirmed_at INTO u FROM auth.users WHERE id = _uid;
  IF u.id IS NULL THEN RETURN; END IF;
  IF u.email_confirmed_at IS NOT NULL AND public.effective_team_role(u.email) IN ('admin','operator','editor') THEN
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
  IF NOT public.is_team_admin() THEN RAISE EXCEPTION 'Only admins can change roles'; END IF;
  IF e !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' OR length(e) > 255 THEN RAISE EXCEPTION 'Invalid email'; END IF;
  IF new_role NOT IN ('admin','operator','editor','viewer','revoked') THEN RAISE EXCEPTION 'Invalid role'; END IF;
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

CREATE OR REPLACE FUNCTION public.team_members()
 RETURNS TABLE(email text, name text, avatar text, last_sign_in_at timestamp with time zone, role text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT a.email,
    coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name')::text,
    coalesce(u.raw_user_meta_data->>'avatar_url', u.raw_user_meta_data->>'picture')::text,
    u.last_sign_in_at,
    (CASE WHEN a.enabled THEN a.role ELSE 'revoked' END)::text
  FROM public.admin_emails a
  LEFT JOIN auth.users u ON lower(u.email) = a.email
  ORDER BY CASE WHEN NOT a.enabled THEN 5 WHEN a.role = 'admin' THEN 1 WHEN a.role = 'operator' THEN 2 WHEN a.role = 'editor' THEN 3 ELSE 4 END, 1
$function$;

CREATE OR REPLACE FUNCTION public.list_admins()
 RETURNS TABLE(email text, name text, avatar text, last_sign_in_at timestamp with time zone, has_access boolean, source text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.is_staff() THEN RAISE EXCEPTION 'Team members only'; END IF;
  RETURN QUERY SELECT t.email, t.name, t.avatar, t.last_sign_in_at, t.role IN ('admin','operator','editor'), initcap(t.role) FROM public.team_members() t;
END $function$;

-- Analytics readers: swap the Admin-only gate for the Admin-or-Operator gate, leaving each body otherwise unchanged.
DO $$
DECLARE n text; f record; found boolean;
BEGIN
  FOREACH n IN ARRAY ARRAY['page_time_stats','instagram_open_stats','hub_analytics','hub_analytics_sources','hub_activity_analytics','hub_basic_analytics','hub_traffic_stats','hub_content_usage','hub_content_median_usage','classify_bot_views'] LOOP
    found := false;
    FOR f IN SELECT p.oid, pg_get_functiondef(p.oid) AS def FROM pg_proc p JOIN pg_namespace ns ON ns.oid = p.pronamespace WHERE ns.nspname = 'public' AND p.proname = n LOOP
      IF position('is_team_admin()' IN f.def) = 0 THEN RAISE EXCEPTION 'Function % has no Admin gate to replace', n; END IF;
      EXECUTE replace(replace(f.def, 'public.is_team_admin()', 'public.can_view_analytics()'), 'is_team_admin()', 'public.can_view_analytics()');
      found := true;
    END LOOP;
    IF NOT found THEN RAISE EXCEPTION 'Function % not found', n; END IF;
  END LOOP;
END $$;

ALTER POLICY "Admins read traffic log switch" ON public.traffic_detail_settings USING (public.can_view_analytics());
ALTER POLICY "Admins read traffic log" ON public.traffic_detail_log USING (public.can_view_analytics());
ALTER POLICY "Admins read performance runs" ON public.page_performance_runs USING (public.can_view_analytics());
ALTER POLICY "Admins save performance runs" ON public.page_performance_runs WITH CHECK (public.can_view_analytics());
ALTER POLICY "Team admins read site statistics" ON public.site_stats USING (public.can_view_analytics());
ALTER POLICY "Admins read basic totals" ON public.basic_page_totals USING ((SELECT public.can_view_analytics()));
ALTER POLICY "Admins read anonymous durations" ON public.basic_page_durations USING (public.can_view_analytics());
ALTER POLICY "Admins read anonymous referrers" ON public.basic_page_referrers USING ((SELECT public.can_view_analytics()));