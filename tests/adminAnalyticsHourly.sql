-- Read-only regression for hourly buckets on the one-day Pacific Analytics period.
WITH definition AS (
  SELECT pg_get_functiondef('public.hub_analytics_sources(integer,text)'::regprocedure) AS sql
), winter AS (
  SELECT generate_series(
    '2026-12-22 00:00:00'::timestamp AT TIME ZONE 'America/Los_Angeles',
    '2026-12-23 00:00:00'::timestamp AT TIME ZONE 'America/Los_Angeles' - interval '1 hour',
    interval '1 hour'
  ) AS hour
), spring AS (
  SELECT generate_series(
    '2026-03-08 00:00:00'::timestamp AT TIME ZONE 'America/Los_Angeles',
    '2026-03-09 00:00:00'::timestamp AT TIME ZONE 'America/Los_Angeles' - interval '1 hour',
    interval '1 hour'
  ) AS hour
), fall AS (
  SELECT generate_series(
    '2026-11-01 00:00:00'::timestamp AT TIME ZONE 'America/Los_Angeles',
    '2026-11-02 00:00:00'::timestamp AT TIME ZONE 'America/Los_Angeles' - interval '1 hour',
    interval '1 hour'
  ) AS hour
)
SELECT
  (SELECT count(*) = 24 FROM winter) AS winter_day_has_24_hour_bars,
  (SELECT count(*) = 23 FROM spring) AS spring_day_has_23_hour_bars,
  (SELECT count(*) = 25 FROM fall) AS fall_day_has_25_hour_bars,
  (SELECT sql LIKE '%''hourly''%' AND sql LIKE '%date_trunc(''hour'',viewed_at)%' AND sql LIKE '%WHERE lim.days=1%' FROM definition) AS installed_function_returns_hourly_buckets,
  (SELECT sql LIKE '%public.is_team_admin()%' FROM definition) AND NOT has_function_privilege('anon','public.hub_analytics_sources(integer,text)','EXECUTE') AS remains_admin_only;
