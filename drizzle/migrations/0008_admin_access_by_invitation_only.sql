-- Keep today's access for accounts that only had it through the old company-domain default.
INSERT INTO public.admin_emails(email, enabled, role, updated_at)
SELECT lower(u.email), true, 'admin', now() FROM auth.users u
WHERE u.email_confirmed_at IS NOT NULL AND split_part(lower(u.email), '@', 2) = 'biohackers.world'
ON CONFLICT (email) DO NOTHING;

-- Access is by explicit grant only: no admin_emails row, no access.
CREATE OR REPLACE FUNCTION public.effective_team_role(_email text)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT CASE
    WHEN a.enabled = false THEN 'revoked'
    WHEN a.role IS NOT NULL THEN a.role
    ELSE 'none' END
  FROM (SELECT 1) x LEFT JOIN public.admin_emails a ON a.email = lower(_email)
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users u
    WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL
      AND public.effective_team_role(u.email) IN ('admin','editor','viewer')
  )
$$;

CREATE OR REPLACE FUNCTION public.team_members()
RETURNS TABLE(email text, name text, avatar text, last_sign_in_at timestamp with time zone, role text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  SELECT a.email,
    coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name')::text,
    coalesce(u.raw_user_meta_data->>'avatar_url', u.raw_user_meta_data->>'picture')::text,
    u.last_sign_in_at,
    (CASE WHEN a.enabled THEN a.role ELSE 'revoked' END)::text
  FROM public.admin_emails a
  LEFT JOIN auth.users u ON lower(u.email) = a.email
  ORDER BY CASE WHEN NOT a.enabled THEN 4 WHEN a.role = 'admin' THEN 1 WHEN a.role = 'editor' THEN 2 ELSE 3 END, 1
$function$;

-- Bring the content-editing role in line for every account.
DO $$ DECLARE r record; BEGIN
  FOR r IN SELECT id FROM auth.users LOOP PERFORM public.sync_admin_role(r.id); END LOOP;
END $$;