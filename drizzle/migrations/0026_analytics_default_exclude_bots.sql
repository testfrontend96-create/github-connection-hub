CREATE OR REPLACE FUNCTION public.hub_analytics_sources(_days integer DEFAULT 30, _source text DEFAULT NULL) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO public AS $function$
WITH period AS (SELECT least(greatest(coalesce(_days,30),1),365) AS days, (now() AT TIME ZONE 'America/Los_Angeles')::date AS today),
lim AS (SELECT days,today,((today-(days-1))::timestamp AT TIME ZONE 'America/Los_Angeles') AS since FROM period),
raw_v AS (SELECT p.* FROM public.page_views p,lim WHERE p.viewed_at>=lim.since AND p.viewed_at<=now()),
raw_t AS (SELECT p.* FROM public.page_time p,lim WHERE p.recorded_at>=lim.since AND p.recorded_at<=now()),
fv AS (SELECT * FROM raw_v WHERE _source IS NULL OR source=_source OR (_source='people' AND source<>'bot')),
ft AS (SELECT * FROM raw_t WHERE _source IS NULL OR source=_source OR (_source='people' AND source<>'bot')),
v AS (SELECT kind,slug,count(*) AS views,max(viewed_at) AS last_view FROM fv GROUP BY kind,slug),
tv AS (SELECT kind,slug,visit,least(sum(seconds),1800) AS total,min(recorded_at) AS at FROM ft GROUP BY kind,slug,visit HAVING sum(seconds)>=5),
t AS (SELECT kind,slug,count(*) AS visits,round((percentile_cont(0.5) WITHIN GROUP (ORDER BY total))::numeric)::integer AS median_seconds,sum(total)::bigint AS total_seconds FROM tv GROUP BY kind,slug),
pages AS (SELECT kind,slug,coalesce(v.views,0) AS views,coalesce(t.visits,0) AS visits,t.median_seconds,coalesce(t.total_seconds,0) AS total_seconds,v.last_view FROM v FULL JOIN t USING(kind,slug)),
days AS (SELECT lim.today-i AS day FROM lim CROSS JOIN LATERAL generate_series(0,lim.days-1) i),
dv AS (SELECT (viewed_at AT TIME ZONE 'America/Los_Angeles')::date AS day,count(*) AS views FROM fv GROUP BY 1),
dt AS (SELECT (at AT TIME ZONE 'America/Los_Angeles')::date AS day,sum(total)::bigint AS seconds FROM tv GROUP BY 1),
hours AS (SELECT generate_series(lim.since,((lim.today+1)::timestamp AT TIME ZONE 'America/Los_Angeles')-interval '1 hour',interval '1 hour') AS hour FROM lim WHERE lim.days=1),
hv AS (SELECT date_trunc('hour',viewed_at) AS hour,count(*) AS views FROM fv GROUP BY 1),
ht AS (SELECT date_trunc('hour',at) AS hour,sum(total)::bigint AS seconds FROM tv GROUP BY 1),
sources AS (SELECT source,count(*) AS views FROM raw_v GROUP BY source),
referrers AS (SELECT source,referrer,count(*) AS views FROM raw_v WHERE referrer<>'' AND (_source IS NULL OR source=_source OR (_source='people' AND source<>'bot')) GROUP BY source,referrer)
SELECT CASE WHEN public.is_team_admin() THEN jsonb_build_object(
'days',(SELECT days FROM lim),
'sources',coalesce((SELECT jsonb_agg(to_jsonb(sources) ORDER BY views DESC,source) FROM sources),'[]'::jsonb),
'referrers',coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY views DESC,referrer) FROM referrers r),'[]'::jsonb),
'totals',jsonb_build_object('views',(SELECT coalesce(sum(views),0) FROM pages),'pages',(SELECT count(*) FROM pages WHERE views>0),'visits',(SELECT count(*) FROM tv),'total_seconds',(SELECT coalesce(sum(total),0) FROM tv),'median_seconds',(SELECT round((percentile_cont(0.5) WITHIN GROUP (ORDER BY total))::numeric)::integer FROM tv)),
'pages',coalesce((SELECT jsonb_agg(to_jsonb(pages) ORDER BY views DESC,total_seconds DESC,kind,slug) FROM pages),'[]'::jsonb),
'daily',coalesce((SELECT jsonb_agg(jsonb_build_object('day',days.day,'views',coalesce(dv.views,0),'seconds',coalesce(dt.seconds,0)) ORDER BY days.day) FROM days LEFT JOIN dv USING(day) LEFT JOIN dt USING(day)),'[]'::jsonb),
'hourly',coalesce((SELECT jsonb_agg(jsonb_build_object('hour',hours.hour,'views',coalesce(hv.views,0),'seconds',coalesce(ht.seconds,0)) ORDER BY hours.hour) FROM hours LEFT JOIN hv USING(hour) LEFT JOIN ht USING(hour)),'[]'::jsonb)) END
$function$;
REVOKE ALL ON FUNCTION public.hub_analytics_sources(integer,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.hub_analytics_sources(integer,text) TO authenticated;