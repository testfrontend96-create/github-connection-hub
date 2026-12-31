CREATE FUNCTION public.hub_content_median_usage(_kind text) RETURNS TABLE(slug text, views bigint, median_seconds integer) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
WITH lim AS (SELECT (now() AT TIME ZONE 'America/Los_Angeles')::date today),
bv AS (SELECT b.slug,sum(b.views)::bigint views FROM public.basic_page_totals b,lim WHERE b.kind=_kind AND b.source<>'bot' AND b.day BETWEEN lim.today-29 AND lim.today GROUP BY b.slug),
v AS (SELECT slug,views FROM public.popular_items(_kind,5000) UNION ALL SELECT slug,views FROM bv),
tv AS (SELECT t.slug,least(sum(t.seconds),1800)::integer seconds,1::bigint samples FROM public.page_time t,lim WHERE t.kind=_kind AND t.source<>'bot' AND t.recorded_at>=((lim.today-29)::timestamp AT TIME ZONE 'America/Los_Angeles') AND t.recorded_at<=now() GROUP BY t.slug,t.visit HAVING sum(t.seconds)>=5 UNION ALL SELECT d.slug,d.seconds,d.samples FROM public.basic_page_durations d,lim WHERE d.kind=_kind AND d.source<>'bot' AND d.day BETWEEN lim.today-29 AND lim.today),
hist AS (SELECT slug,seconds,sum(samples) samples FROM tv GROUP BY slug,seconds),
ranked AS (SELECT *,sum(samples) OVER(PARTITION BY slug ORDER BY seconds) c,sum(samples) OVER(PARTITION BY slug) n FROM hist),
tg AS (SELECT slug,round((min(seconds) FILTER(WHERE c>=floor((n+1)/2))+min(seconds) FILTER(WHERE c>=floor((n+2)/2)))::numeric/2)::integer median_seconds FROM ranked GROUP BY slug),
vg AS (SELECT slug,sum(views)::bigint views FROM v GROUP BY slug)
SELECT slug,coalesce(views,0),median_seconds FROM vg FULL JOIN tg USING(slug) WHERE public.is_team_admin() ORDER BY views DESC NULLS LAST,slug
$$;
REVOKE ALL ON FUNCTION public.hub_content_median_usage(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.hub_content_median_usage(text) TO authenticated,service_role;
COMMENT ON FUNCTION public.hub_content_usage(text) IS 'DEPRECATED: Admin lists use hub_content_median_usage for median active time; retained for previously deployed clients.';