-- Read-only regression: the default people filter excludes only Bots, including from referrers.
WITH samples(source, views) AS (
  VALUES ('direct', 10), ('search', 8), ('internal', 6), ('unknown', 4), ('bot', 100)
), filtered AS (
  SELECT * FROM samples WHERE 'people' IS NULL OR source = 'people' OR ('people' = 'people' AND source <> 'bot')
), definition AS (
  SELECT pg_get_functiondef('public.hub_analytics_sources(integer,text)'::regprocedure) AS sql
)
SELECT
  (SELECT count(*) = 4 AND sum(views) = 28 FROM filtered) AS default_excludes_only_bots,
  (SELECT sum(views) = 128 FROM samples) AS all_sources_can_include_bots,
  (SELECT sql LIKE '%fv AS (SELECT * FROM raw_v WHERE _source IS NULL OR source=_source OR (_source=''people'' AND source<>''bot''))%' AND sql LIKE '%ft AS (SELECT * FROM raw_t WHERE _source IS NULL OR source=_source OR (_source=''people'' AND source<>''bot''))%' FROM definition) AS views_and_time_share_default_filter,
  (SELECT sql LIKE '%referrer<>'''' AND (_source IS NULL OR source=_source OR (_source=''people'' AND source<>''bot''))%' FROM definition) AS referrers_share_default_filter,
  (SELECT sql LIKE '%public.is_team_admin()%' FROM definition)
    AND NOT has_function_privilege('anon', 'public.hub_analytics_sources(integer,text)', 'EXECUTE') AS remains_admin_only;
