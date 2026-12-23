CREATE TABLE public.faq_openings (
 question text NOT NULL CHECK (char_length(question) BETWEEN 1 AND 500),
 page text NOT NULL CHECK (page ~ '^/[a-zA-Z0-9/_-]*$' AND char_length(page) <= 300 AND page !~ '^/admin'),
 visit uuid NOT NULL,
 opened_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (question,page,visit)
);
GRANT ALL ON public.faq_openings TO service_role;
ALTER TABLE public.faq_openings ENABLE ROW LEVEL SECURITY;
CREATE INDEX faq_openings_date_idx ON public.faq_openings(opened_at);
CREATE FUNCTION public.record_faq_open(_question text,_page text,_visit uuid,_agent text,_automated boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF _question IS NULL OR char_length(trim(_question)) NOT BETWEEN 1 AND 500 OR _page IS NULL OR _page !~ '^/[a-zA-Z0-9/_-]*$' OR char_length(_page)>300 OR _page ~ '^/admin' OR _visit IS NULL OR _automated IS DISTINCT FROM false OR coalesce(_agent,'')='' OR _agent ~* 'bot|crawl|spider|slurp|headless|playwright|puppeteer|selenium|phantomjs|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|scanner|bingpreview|facebookexternalhit|whatsapp|embedly|python|curl|wget|httpclient|axios|go-http|java/|okhttp|node-fetch|scrapy' THEN RETURN; END IF;
 INSERT INTO public.faq_openings(question,page,visit) VALUES(trim(_question),_page,_visit) ON CONFLICT DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.record_faq_open(text,text,uuid,text,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_faq_open(text,text,uuid,text,boolean) TO anon,authenticated;
CREATE OR REPLACE FUNCTION public.hub_activity_analytics(_days integer DEFAULT 30) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
WITH period AS (
 SELECT least(greatest(coalesce(_days,30),1),365) AS days,(now() AT TIME ZONE 'America/Los_Angeles')::date AS today
), lim AS (
 SELECT days,((today-(days-1))::timestamp AT TIME ZONE 'America/Los_Angeles') AS since FROM period
), activity AS (
 SELECT 'instagram'::text AS kind,post_id AS slug,NULL::text AS path,count(*) AS opens,max(opened_at) AS last_open
 FROM public.instagram_openings,lim WHERE opened_at>=lim.since AND opened_at<=now() GROUP BY post_id
 UNION ALL
 SELECT 'social',platform,NULL::text,count(*),max(opened_at)
 FROM public.social_openings,lim WHERE opened_at>=lim.since AND opened_at<=now() GROUP BY platform
 UNION ALL
 SELECT 'faq',question,page,count(*),max(opened_at)
 FROM public.faq_openings,lim WHERE opened_at>=lim.since AND opened_at<=now() GROUP BY question,page
)
SELECT CASE WHEN public.is_team_admin() THEN jsonb_build_object('days',(SELECT days FROM lim),'activity',coalesce((SELECT jsonb_agg(to_jsonb(activity) ORDER BY opens DESC,kind,slug,path) FROM activity),'[]'::jsonb)) END
$$;
REVOKE ALL ON FUNCTION public.hub_activity_analytics(integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.hub_activity_analytics(integer) TO authenticated;