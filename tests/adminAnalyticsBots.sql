-- Read-only Bot-category regression: the confirmed crawl is separate and Admin filtering still applies.
WITH definition AS (
  SELECT pg_get_functiondef('public.hub_analytics_sources(integer,text)'::regprocedure) AS sql
), source_constraint AS (
  SELECT pg_get_constraintdef(oid) AS sql
  FROM pg_constraint
  WHERE conrelid = 'public.page_views'::regclass AND conname = 'page_views_source_check'
)
SELECT
  (SELECT sql LIKE '%''bot''%' FROM source_constraint) AS bot_source_allowed,
  (SELECT count(*) = 121 FROM public.page_views
   WHERE kind = 'episode' AND source = 'bot'
     AND viewed_at >= '2026-12-23 10:30:00+00' AND viewed_at < '2026-12-23 11:34:00+00') AS confirmed_crawl_categorized,
  (SELECT count(*) = 0 FROM public.page_views
   WHERE kind = 'episode' AND source = 'unknown' AND referrer = ''
     AND viewed_at >= '2026-12-23 10:30:00+00' AND viewed_at < '2026-12-23 11:34:00+00') AS crawl_removed_from_unknown,
  (SELECT sql LIKE '%public.is_team_admin()%' FROM definition)
    AND NOT has_function_privilege('anon', 'public.hub_analytics_sources(integer,text)', 'EXECUTE') AS remains_admin_only,
  (SELECT sql LIKE '%fv AS (SELECT * FROM raw_v WHERE _source IS NULL OR source=_source OR (_source=''people'' AND source<>''bot''))%' FROM definition) AS source_filter_covers_bots_and_people;
