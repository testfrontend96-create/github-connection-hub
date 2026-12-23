-- Read-only checks for FAQ activity privacy, counting and Pacific date windows.
WITH defs AS (
 SELECT pg_get_functiondef('public.record_faq_open(text,text,uuid,text,boolean)'::regprocedure) AS record,
        pg_get_functiondef('public.hub_activity_analytics(integer)'::regprocedure) AS aggregate
)
SELECT
 (SELECT relrowsecurity FROM pg_class WHERE oid='public.faq_openings'::regclass)
 AND NOT EXISTS(SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='faq_openings') AS raw_rows_locked,
 NOT has_function_privilege('anon','public.hub_activity_analytics(integer)','EXECUTE') AND aggregate LIKE '%public.is_team_admin()%' AS aggregate_admin_only,
 record LIKE '%ON CONFLICT DO NOTHING%' AND EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.faq_openings'::regclass AND contype='p' AND pg_get_constraintdef(oid)='PRIMARY KEY (question, page, visit)') AS question_page_tab_deduplication,
 record LIKE '%_automated IS DISTINCT FROM false%' AND record LIKE '%headless%' AS automation_filtered,
 aggregate LIKE '%America/Los_Angeles%' AND aggregate LIKE '%opened_at>=lim.since%' AS pacific_period,
 aggregate LIKE '%''instagram''%' AND aggregate LIKE '%''social''%' AND aggregate LIKE '%''faq''%' AS all_interactions_retained
FROM defs;
