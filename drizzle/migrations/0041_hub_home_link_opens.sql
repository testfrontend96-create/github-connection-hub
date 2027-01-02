CREATE TABLE public.hub_link_openings(day date NOT NULL, destination text NOT NULL, title text NOT NULL, opens bigint NOT NULL DEFAULT 1, last_open timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(day,destination));
GRANT ALL ON public.hub_link_openings TO service_role;
ALTER TABLE public.hub_link_openings ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.record_hub_link_open(_destination text,_title text,_agent text,_automated boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public AS $$
BEGIN
 IF _destination IS NULL OR length(_destination)>500 OR _destination !~ '^(/[a-zA-Z0-9/_-]*|https://[a-zA-Z0-9.-]+(:[0-9]+)?(/[a-zA-Z0-9/_.%~-]*)?)$' OR _destination LIKE '/admin%' OR _title IS NULL OR length(trim(_title)) NOT BETWEEN 1 AND 250 OR _automated IS DISTINCT FROM false OR coalesce(_agent,'')='' OR _agent ~* 'bot|crawl|spider|slurp|headless|playwright|puppeteer|selenium|phantomjs|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|scanner|bingpreview|facebookexternalhit|whatsapp|embedly|python|curl|wget|httpclient|axios|go-http|java/|okhttp|node-fetch|scrapy' THEN RETURN; END IF;
 INSERT INTO public.hub_link_openings(day,destination,title) VALUES ((now() AT TIME ZONE 'America/Los_Angeles')::date,_destination,trim(_title)) ON CONFLICT(day,destination) DO UPDATE SET opens=hub_link_openings.opens+1,title=excluded.title,last_open=now();
END $$;
REVOKE ALL ON FUNCTION public.record_hub_link_open(text,text,text,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_hub_link_open(text,text,text,boolean) TO anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.hub_activity_analytics(_days integer DEFAULT 30) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO public AS $$
WITH period AS (SELECT least(greatest(coalesce(_days,30),1),365) AS days,(now() AT TIME ZONE 'America/Los_Angeles')::date AS today), lim AS (SELECT days,((today-(days-1))::timestamp AT TIME ZONE 'America/Los_Angeles') AS since FROM period), activity AS (
 SELECT 'instagram'::text kind,post_id slug,NULL::text path,NULL::text title,count(*) opens,max(opened_at) last_open FROM public.instagram_openings,lim WHERE opened_at>=lim.since AND opened_at<=now() GROUP BY post_id
 UNION ALL SELECT 'social',platform,NULL::text,NULL::text,count(*),max(opened_at) FROM public.social_openings,lim WHERE opened_at>=lim.since AND opened_at<=now() GROUP BY platform
 UNION ALL SELECT 'faq',question,page,NULL::text,count(*),max(opened_at) FROM public.faq_openings,lim WHERE opened_at>=lim.since AND opened_at<=now() GROUP BY question,page
 UNION ALL SELECT 'link',destination,destination,(array_agg(title ORDER BY last_open DESC))[1],sum(opens),max(last_open) FROM public.hub_link_openings,lim WHERE day>=(lim.since AT TIME ZONE 'America/Los_Angeles')::date AND last_open<=now() GROUP BY destination
) SELECT CASE WHEN public.is_team_admin() THEN jsonb_build_object('days',(SELECT days FROM lim),'activity',coalesce((SELECT jsonb_agg(to_jsonb(activity) ORDER BY opens DESC,kind,slug,path) FROM activity),'[]'::jsonb)) END $$;
REVOKE ALL ON FUNCTION public.hub_activity_analytics(integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.hub_activity_analytics(integer) TO authenticated,service_role;