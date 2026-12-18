CREATE TABLE public.instagram_openings (
 post_id text NOT NULL CHECK (post_id ~ '^[A-Za-z0-9_-]{1,100}$'),
 visit uuid NOT NULL,
 opened_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (post_id, visit)
);
CREATE INDEX instagram_openings_date_idx ON public.instagram_openings (opened_at, post_id);
GRANT ALL ON public.instagram_openings TO service_role;
ALTER TABLE public.instagram_openings ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.record_instagram_open(_post_id text, _visit uuid, _agent text, _automated boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF _post_id IS NULL OR _post_id !~ '^[A-Za-z0-9_-]{1,100}$' OR _visit IS NULL OR _automated IS DISTINCT FROM false OR coalesce(_agent,'') = '' OR _agent ~* 'bot|crawl|spider|slurp|headless|playwright|puppeteer|selenium|phantomjs|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|scanner|bingpreview|facebookexternalhit|whatsapp|embedly|python|curl|wget|httpclient|axios|go-http|java/|okhttp|node-fetch|scrapy' THEN RETURN; END IF;
 INSERT INTO public.instagram_openings (post_id,visit) VALUES (_post_id,_visit) ON CONFLICT DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.record_instagram_open(text,uuid,text,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_instagram_open(text,uuid,text,boolean) TO anon, authenticated;
CREATE FUNCTION public.instagram_open_stats() RETURNS TABLE(post_id text, opens bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT post_id, count(*) FROM public.instagram_openings WHERE public.is_team_admin() AND opened_at > now() - interval '30 days' GROUP BY post_id
$$;
REVOKE ALL ON FUNCTION public.instagram_open_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.instagram_open_stats() TO authenticated;
