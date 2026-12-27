CREATE FUNCTION public.hub_content_usage(_kind text) RETURNS TABLE(slug text,views bigint,avg_seconds integer) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
WITH bv AS (SELECT slug,sum(views)::bigint views FROM public.basic_page_totals WHERE kind=_kind AND day>=(now() AT TIME ZONE 'America/Los_Angeles')::date-29 GROUP BY slug),
v AS (SELECT slug,views FROM public.popular_items(_kind,5000) UNION ALL SELECT slug,views FROM bv),
t AS (SELECT slug,avg_seconds::numeric*visits seconds,visits FROM public.page_time_stats(_kind) UNION ALL SELECT slug,sum(seconds::bigint*samples)::numeric,sum(samples)::bigint FROM public.basic_page_durations WHERE kind=_kind AND day>=(now() AT TIME ZONE 'America/Los_Angeles')::date-29 GROUP BY slug),
vg AS (SELECT slug,sum(views)::bigint views FROM v GROUP BY slug),tg AS (SELECT slug,round(sum(seconds)/nullif(sum(visits),0))::integer avg_seconds FROM t GROUP BY slug)
SELECT slug,coalesce(views,0),avg_seconds FROM vg FULL JOIN tg USING(slug) WHERE public.is_team_admin() ORDER BY views DESC NULLS LAST,slug $$;
REVOKE ALL ON FUNCTION public.hub_content_usage(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.hub_content_usage(text) TO authenticated;