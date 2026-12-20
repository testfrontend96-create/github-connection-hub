DO $migration$
DECLARE definition text;
BEGIN
  SELECT pg_get_functiondef('public.hub_analytics_sources(integer,text)'::regprocedure) INTO definition;
  IF position('FROM raw_v WHERE referrer<>'''' GROUP BY source,referrer' IN definition)=0 THEN RAISE EXCEPTION 'Expected referrer query not found'; END IF;
  definition := replace(definition, 'FROM raw_v WHERE referrer<>'''' GROUP BY source,referrer', 'FROM raw_v WHERE referrer<>'''' AND (_source IS NULL OR source=_source) GROUP BY source,referrer');
  EXECUTE definition;
END
$migration$;