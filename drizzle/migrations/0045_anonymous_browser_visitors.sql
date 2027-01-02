CREATE TABLE public.hub_visitor_days (day date NOT NULL, token uuid NOT NULL, section text NOT NULL, source text NOT NULL, PRIMARY KEY(day,token,section,source));
GRANT ALL ON public.hub_visitor_days TO service_role;
ALTER TABLE public.hub_visitor_days ENABLE ROW LEVEL SECURITY;
CREATE INDEX hub_visitor_days_day_source_idx ON public.hub_visitor_days(day,source);
CREATE OR REPLACE FUNCTION public.record_hub_visitor(_token uuid, _section text, _source text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE today date := (now() AT TIME ZONE 'America/Los_Angeles')::date;
BEGIN
 IF _section NOT IN ('page','hub','article','episode','entity','biohacker') OR _source NOT IN ('direct','search','internal','social','referral','campaign','unknown','bot') THEN RETURN; END IF;
 DELETE FROM public.hub_visitor_days WHERE day < today-89;
 INSERT INTO public.hub_visitor_days(day,token,section,source) VALUES(today,_token,_section,_source) ON CONFLICT DO NOTHING;
END; $$;
REVOKE ALL ON FUNCTION public.record_hub_visitor(uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.record_hub_visitor(uuid,text,text) TO service_role;
CREATE OR REPLACE FUNCTION public.hub_visitor_stats(_days integer DEFAULT 30,_source text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb;
BEGIN
 IF NOT public.can_view_analytics() THEN RAISE EXCEPTION 'Analytics access required'; END IF;
 WITH filtered AS (SELECT token,section FROM public.hub_visitor_days WHERE day BETWEEN (now() AT TIME ZONE 'America/Los_Angeles')::date-(least(greatest(coalesce(_days,30),1),90)-1) AND (now() AT TIME ZONE 'America/Los_Angeles')::date AND (_source IS NULL OR source=_source OR (_source='people' AND source<>'bot'))),
 sections AS (SELECT section,count(DISTINCT token) visitors FROM filtered GROUP BY section)
 SELECT jsonb_build_object('visitors',(SELECT count(DISTINCT token) FROM filtered),'sections',coalesce((SELECT jsonb_object_agg(section,visitors) FROM sections),'{}'::jsonb)) INTO result;
 RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.hub_visitor_stats(integer,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.hub_visitor_stats(integer,text) TO authenticated;