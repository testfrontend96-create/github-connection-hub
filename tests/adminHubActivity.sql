-- Read-only regression for installed Hub activity aggregation and access rules.
WITH definitions AS (
  SELECT pg_get_functiondef('public.hub_activity_analytics(integer)'::regprocedure) AS activity_sql,
         pg_get_functiondef('public.record_social_open(text,uuid,text,boolean)'::regprocedure) AS record_sql
)
SELECT
  (SELECT activity_sql LIKE '%public.is_team_admin()%' AND activity_sql LIKE '%public.instagram_openings%' AND activity_sql LIKE '%public.social_openings%' FROM definitions) AS admin_only_instagram_and_social_activity,
  (SELECT activity_sql LIKE '%America/Los_Angeles%' AND activity_sql LIKE '%today-(days-1)%' AND activity_sql LIKE '%opened_at>=lim.since%' FROM definitions) AS activity_uses_pacific_calendar_window,
  NOT has_function_privilege('anon','public.hub_activity_analytics(integer)','EXECUTE') AS anonymous_activity_read_denied,
  has_function_privilege('anon','public.record_social_open(text,uuid,text,boolean)','EXECUTE') AS visitors_can_record_opens,
  (SELECT record_sql LIKE '%_automated IS DISTINCT FROM false%' AND record_sql LIKE '%ON CONFLICT DO NOTHING%' FROM definitions) AS bots_excluded_and_sessions_deduplicated,
  (SELECT relrowsecurity FROM pg_class WHERE oid='public.social_openings'::regclass) AS raw_openings_protected_by_rls;
