CREATE TABLE public.tracking_scripts (provider text PRIMARY KEY CHECK (provider IN ('google_analytics','gtm','hyros','yespo')), enabled boolean NOT NULL DEFAULT true);
GRANT SELECT ON public.tracking_scripts TO anon, authenticated;
GRANT UPDATE ON public.tracking_scripts TO authenticated;
GRANT ALL ON public.tracking_scripts TO service_role;
ALTER TABLE public.tracking_scripts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public script status" ON public.tracking_scripts FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins control scripts" ON public.tracking_scripts FOR UPDATE TO authenticated USING (public.is_team_admin()) WITH CHECK (public.is_team_admin());
INSERT INTO public.tracking_scripts (provider, enabled) VALUES ('google_analytics',true),('gtm',true),('hyros',true),('yespo',true);