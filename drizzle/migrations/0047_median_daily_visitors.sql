CREATE OR REPLACE FUNCTION public.hub_visitor_stats(_days integer DEFAULT 30,_source text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb;
BEGIN
 IF NOT public.can_view_analytics() THEN RAISE EXCEPTION 'Analytics access required'; END IF;
 WITH filtered AS (SELECT day,token,section FROM public.hub_visitor_days WHERE day BETWEEN (now() AT TIME ZONE 'America/Los_Angeles')::date-(least(greatest(coalesce(_days,30),1),90)-1) AND (now() AT TIME ZONE 'America/Los_Angeles')::date AND (_source IS NULL OR source=_source OR (_source='people' AND source<>'bot'))),
 sections AS (SELECT section,count(DISTINCT token) visitors FROM filtered GROUP BY section),
 daily AS (SELECT day,count(DISTINCT token) visitors FROM filtered GROUP BY day),
 section_daily AS (SELECT section,day,count(DISTINCT token) visitors FROM filtered GROUP BY section,day),
 section_medians AS (SELECT section,percentile_cont(0.5) WITHIN GROUP (ORDER BY visitors) median FROM section_daily GROUP BY section)
 SELECT jsonb_build_object('visitors',(SELECT count(DISTINCT token) FROM filtered),'sections',coalesce((SELECT jsonb_object_agg(section,visitors) FROM sections),'{}'::jsonb),
 'median_daily_visitors',(SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY visitors) FROM daily),
 'section_median_daily_visitors',coalesce((SELECT jsonb_object_agg(section,median) FROM section_medians),'{}'::jsonb)) INTO result;
 RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.hub_visitor_stats(integer,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.hub_visitor_stats(integer,text) TO authenticated;