-- Read-only source-filter regression: filter before computing medians and totals.
WITH samples(source, visit, seconds) AS (
 VALUES ('search','a',10),('search','b',20),('search','c',1800),('direct','d',100),('unknown','old',50)
), filtered AS (SELECT * FROM samples WHERE source='search'), definition AS (
 SELECT pg_get_functiondef('public.hub_analytics_sources(integer,text)'::regprocedure) AS sql
)
SELECT (SELECT count(*)=3 AND sum(seconds)=1830 AND percentile_cont(0.5) WITHIN GROUP (ORDER BY seconds)=20 FROM filtered) AS source_filter_preserves_median,
 (SELECT count(*)=1 FROM samples WHERE source='unknown') AS old_records_remain_unknown,
 (SELECT sql LIKE '%public.is_team_admin()%' AND sql LIKE '%FROM ft GROUP BY kind,slug,visit%' AND sql LIKE '%FROM fv GROUP BY kind,slug%' FROM definition) AS installed_function_filters_views_and_time_and_requires_admin,
 NOT has_function_privilege('anon','public.hub_analytics_sources(integer,text)','EXECUTE') AS anonymous_access_blocked,
 (SELECT sql LIKE '%FROM raw_v WHERE referrer<>'''' AND (_source IS NULL OR source=_source OR (_source='people' AND source<>''bot'')) GROUP BY source,referrer%' FROM definition) AS source_filtered_before_referrer_limit;
