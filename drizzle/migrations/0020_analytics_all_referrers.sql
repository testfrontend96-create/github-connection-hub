DO $migration$
DECLARE definition text;
BEGIN
  SELECT pg_get_functiondef('public.hub_analytics_sources(integer,text)'::regprocedure) INTO definition;
  IF position('FROM (SELECT * FROM referrers ORDER BY views DESC,referrer LIMIT 100) r' in definition) = 0 THEN
    RAISE EXCEPTION 'Expected Analytics referrer cutoff not found';
  END IF;
  definition := replace(definition, 'FROM (SELECT * FROM referrers ORDER BY views DESC,referrer LIMIT 100) r', 'FROM referrers r');
  EXECUTE definition;
END
$migration$;