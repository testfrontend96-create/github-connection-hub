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
       public.is_owner_email(u.email)
       OR (a.enabled IS TRUE AND a.role = 'editor')
       OR (a.enabled IS NULL AND split_part(u.email, '@', 2) = 'biohackers.world')
     ) THEN
    INSERT INTO public.user_roles(user_id, role) VALUES (u.id, 'admin') ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM public.user_roles WHERE user_id = u.id AND role = 'admin';
  END IF;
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
      (CASE WHEN public.is_owner_email(e.email) THEN 'owner'
            WHEN a.enabled = false THEN 'revoked'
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
  ORDER BY CASE t.role WHEN 'owner' THEN 0 WHEN 'editor' THEN 1 WHEN 'viewer' THEN 2 ELSE 3 END, 1;
END $function$;

-- Upgrade company-domain people who already signed in.
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT id FROM auth.users WHERE split_part(lower(email), '@', 2) = 'biohackers.world' LOOP
    PERFORM public.sync_admin_role(r.id);
  END LOOP;
END $$;