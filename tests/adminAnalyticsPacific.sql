-- Read-only regression for the installed Pacific-day Analytics aggregation.
WITH samples(at, expected) AS (
  VALUES ('2026-12-21 03:22:00+00'::timestamptz, '2026-12-20'::date),
         ('2026-12-21 08:00:00+00'::timestamptz, '2026-12-21'::date),
         ('2026-07-21 06:59:59+00'::timestamptz, '2026-07-20'::date),
         ('2026-07-21 07:00:00+00'::timestamptz, '2026-07-21'::date)
), definition AS (
  SELECT pg_get_functiondef('public.hub_analytics_sources(integer,text)'::regprocedure) AS sql
)
SELECT
  (SELECT bool_and((at AT TIME ZONE 'America/Los_Angeles')::date=expected) FROM samples) AS winter_and_summer_midnights_correct,
  (('2026-03-09'::timestamp AT TIME ZONE 'America/Los_Angeles') - ('2026-03-08'::timestamp AT TIME ZONE 'America/Los_Angeles') = interval '23 hours') AS spring_day_is_23_hours,
  (('2026-11-02'::timestamp AT TIME ZONE 'America/Los_Angeles') - ('2026-11-01'::timestamp AT TIME ZONE 'America/Los_Angeles') = interval '25 hours') AS fall_day_is_25_hours,
  (SELECT sql LIKE '%(viewed_at AT TIME ZONE ''America/Los_Angeles'')::date%' AND sql LIKE '%(at AT TIME ZONE ''America/Los_Angeles'')::date%' AND sql NOT LIKE '%AT TIME ZONE ''UTC''%' FROM definition) AS views_and_time_use_pacific,
  (SELECT sql LIKE '%today-(days-1)%' AND sql LIKE '%p.viewed_at>=lim.since%' AND sql LIKE '%p.recorded_at>=lim.since%' AND sql LIKE '%lim.today-i%' FROM definition) AS totals_and_chart_share_calendar_window,
  (SELECT sql LIKE '%public.is_team_admin()%' FROM definition) AND NOT has_function_privilege('anon','public.hub_analytics_sources(integer,text)','EXECUTE') AS remains_admin_only;