-- Add section-filtered view series to the existing Admin-only Analytics read.
CREATE OR REPLACE FUNCTION public.hub_traffic_stats(_days integer DEFAULT 30, _source text DEFAULT NULL::text)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
WITH lim AS (SELECT least(greatest(coalesce(_days,30),1),365) days,(now() AT TIME ZONE 'America/Los_Angeles')::date today),
base AS (SELECT public.hub_analytics_sources(_days,_source) j),
bva AS (SELECT b.* FROM public.basic_page_totals b,lim WHERE b.day>=lim.today-(lim.days-1) AND b.day<=lim.today),
bv AS (SELECT * FROM bva WHERE _source IS NULL OR bva.source=_source OR (_source='people' AND bva.source<>'bot')),
v AS (SELECT p->>'kind' kind,p->>'slug' slug,(p->>'views')::bigint views,(p->>'last_view')::timestamptz last_view FROM base CROSS JOIN LATERAL jsonb_array_elements(j->'pages') p UNION ALL SELECT kind,slug,views,NULL::timestamptz FROM bv),
tv AS (SELECT kind,slug,least(sum(seconds),1800)::integer seconds,1::bigint samples FROM public.page_time,lim WHERE recorded_at>=((lim.today-(lim.days-1))::timestamp AT TIME ZONE 'America/Los_Angeles') AND recorded_at<=now() AND (_source IS NULL OR source=_source OR (_source='people' AND source<>'bot')) GROUP BY kind,slug,visit HAVING sum(seconds)>=5 UNION ALL SELECT d.kind,d.slug,d.seconds,d.samples FROM public.basic_page_durations d,lim WHERE (_source IS NULL OR d.source=_source OR (_source='people' AND d.source<>'bot')) AND d.day>=lim.today-(lim.days-1) AND d.day<=lim.today),
hist AS (SELECT kind,slug,seconds,sum(samples) samples FROM tv GROUP BY kind,slug,seconds),
ranked AS (SELECT *,sum(samples) OVER(PARTITION BY kind,slug ORDER BY seconds) c,sum(samples) OVER(PARTITION BY kind,slug) n FROM hist),
t AS (SELECT kind,slug,sum(samples)::bigint visits,sum(seconds*samples)::bigint total_seconds,round((min(seconds) FILTER(WHERE c>=floor((n+1)/2))+min(seconds) FILTER(WHERE c>=floor((n+2)/2)))::numeric/2)::integer median_seconds FROM ranked GROUP BY kind,slug),
vg AS (SELECT kind,slug,sum(views)::bigint views,max(last_view) last_view FROM v GROUP BY kind,slug),
pages AS (SELECT kind,slug,coalesce(views,0) views,coalesce(visits,0) visits,coalesce(total_seconds,0) total_seconds,median_seconds,last_view FROM vg FULL JOIN t USING(kind,slug)),
sectioned_pages AS (SELECT p.*,CASE WHEN p.kind='topic' THEN 'entity' WHEN p.kind='problem' OR (p.kind='page' AND p.slug IN ('home','social','search')) THEN 'hub' ELSE p.kind END section FROM pages p),
sectioned_hist AS (SELECT h.seconds,h.samples,CASE WHEN h.kind='topic' THEN 'entity' WHEN h.kind='problem' OR (h.kind='page' AND h.slug IN ('home','social','search')) THEN 'hub' ELSE h.kind END section FROM hist h),
section_hist AS (SELECT section,seconds,sum(samples) samples FROM sectioned_hist GROUP BY section,seconds),
section_ranked AS (SELECT *,sum(samples) OVER(PARTITION BY section ORDER BY seconds) c,sum(samples) OVER(PARTITION BY section) n FROM section_hist),
section_medians AS (SELECT section,round((min(seconds) FILTER(WHERE c>=floor((n+1)/2))+min(seconds) FILTER(WHERE c>=floor((n+2)/2)))::numeric/2)::integer median_seconds FROM section_ranked GROUP BY section),
section_aggregates AS (SELECT section,sum(views)::bigint views,count(*) FILTER(WHERE views>0)::bigint pages,sum(visits)::bigint visits,sum(total_seconds)::bigint total_seconds FROM sectioned_pages GROUP BY section),
allhist AS (SELECT seconds,sum(samples) samples FROM hist GROUP BY seconds),
allrank AS (SELECT *,sum(samples) OVER(ORDER BY seconds) c,sum(samples) OVER() n FROM allhist),
daily AS (SELECT d->>'day' AS day,(d->>'views')::bigint views,(d->>'seconds')::bigint seconds FROM base CROSS JOIN LATERAL jsonb_array_elements(j->'daily') d UNION ALL SELECT day::text,views,0 FROM bv),
hourly AS (SELECT (h->>'hour')::timestamptz AS hour,(h->>'views')::bigint views,(h->>'seconds')::bigint seconds FROM base CROSS JOIN LATERAL jsonb_array_elements(j->'hourly') h UNION ALL SELECT e.key::timestamptz,e.value::text::bigint,0 FROM bv CROSS JOIN LATERAL jsonb_each(bv.hourly) e,lim WHERE lim.days=1),
chart_views AS (
 SELECT p.kind,p.slug,(p.viewed_at AT TIME ZONE 'America/Los_Angeles')::date AS day,date_trunc('hour',p.viewed_at) AS hour,1::bigint views
 FROM public.page_views p,lim
 WHERE p.viewed_at>=((lim.today-(lim.days-1))::timestamp AT TIME ZONE 'America/Los_Angeles') AND p.viewed_at<=now()
 AND (_source IS NULL OR p.source=_source OR (_source='people' AND p.source<>'bot'))
),
section_daily_raw AS (
 SELECT kind,slug,day,views FROM chart_views UNION ALL SELECT kind,slug,day,views FROM bv
),
section_hourly_raw AS (
 SELECT kind,slug,hour,views FROM chart_views,lim WHERE lim.days=1
 UNION ALL SELECT b.kind,b.slug,e.key::timestamptz,e.value::text::bigint FROM bv b CROSS JOIN LATERAL jsonb_each(b.hourly) e,lim WHERE lim.days=1
),
section_daily AS (
 SELECT CASE WHEN kind='topic' THEN 'entity' WHEN kind='problem' OR (kind='page' AND slug IN ('home','social','search')) THEN 'hub' ELSE kind END section,day,sum(views)::bigint views FROM section_daily_raw GROUP BY 1,day
),
section_hourly AS (
 SELECT CASE WHEN kind='topic' THEN 'entity' WHEN kind='problem' OR (kind='page' AND slug IN ('home','social','search')) THEN 'hub' ELSE kind END section,hour,sum(views)::bigint views FROM section_hourly_raw GROUP BY 1,hour
),
section_charts AS (
 SELECT sa.section,
 coalesce((SELECT jsonb_agg(jsonb_build_object('day',d.day,'views',d.views,'seconds',0) ORDER BY d.day) FROM section_daily d WHERE d.section=sa.section),'[]'::jsonb) daily,
 coalesce((SELECT jsonb_agg(jsonb_build_object('hour',h.hour,'views',h.views,'seconds',0) ORDER BY h.hour) FROM section_hourly h WHERE h.section=sa.section),'[]'::jsonb) hourly
 FROM section_aggregates sa
),
sources AS (SELECT s->>'source' AS source,(s->>'views')::bigint views FROM base CROSS JOIN LATERAL jsonb_array_elements(j->'sources') s UNION ALL SELECT bva.source,sum(bva.views)::bigint FROM bva GROUP BY bva.source),
refs AS (SELECT r->>'source' AS source,r->>'referrer' AS referrer,(r->>'views')::bigint views FROM base CROSS JOIN LATERAL jsonb_array_elements(j->'referrers') r UNION ALL SELECT b.source,b.referrer,b.views FROM public.basic_page_referrers b,lim WHERE b.day>=lim.today-(lim.days-1) AND b.day<=lim.today AND (_source IS NULL OR b.source=_source OR (_source='people' AND b.source<>'bot')))
SELECT CASE WHEN public.is_team_admin() THEN (SELECT j FROM base)||jsonb_build_object(
'anonymous_views',(SELECT coalesce(sum(views),0) FROM bva WHERE source='unknown'),
'pages',coalesce((SELECT jsonb_agg(to_jsonb(p) ORDER BY views DESC,kind,slug) FROM pages p),'[]'::jsonb),
'sources',(SELECT jsonb_agg(to_jsonb(s)) FROM (SELECT source,sum(views)::bigint views FROM sources GROUP BY source) s),
'referrers',coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY views DESC,referrer) FROM (SELECT source,referrer,sum(views)::bigint views FROM refs GROUP BY source,referrer) r),'[]'::jsonb),
'daily',(SELECT jsonb_agg(to_jsonb(d) ORDER BY day) FROM (SELECT day,sum(views)::bigint views,sum(seconds)::bigint seconds FROM daily GROUP BY day) d),
'hourly',coalesce((SELECT jsonb_agg(to_jsonb(h) ORDER BY hour) FROM (SELECT hour,sum(views)::bigint views,sum(seconds)::bigint seconds FROM hourly GROUP BY hour) h),'[]'::jsonb),
'section_charts',coalesce((SELECT jsonb_object_agg(sc.section,jsonb_build_object('daily',sc.daily,'hourly',sc.hourly)) FROM section_charts sc),'{}'::jsonb),
'section_totals',coalesce((SELECT jsonb_object_agg(sa.section,jsonb_build_object('views',sa.views,'pages',sa.pages,'visits',sa.visits,'total_seconds',sa.total_seconds,'median_seconds',sm.median_seconds)) FROM section_aggregates sa LEFT JOIN section_medians sm USING(section)),'{}'::jsonb),
'totals',jsonb_build_object('views',(SELECT coalesce(sum(views),0) FROM pages),'pages',(SELECT count(*) FROM pages WHERE views>0),'visits',(SELECT coalesce(sum(visits),0) FROM pages),'total_seconds',(SELECT coalesce(sum(total_seconds),0) FROM pages),'median_seconds',(SELECT round((min(seconds) FILTER(WHERE c>=floor((n+1)/2))+min(seconds) FILTER(WHERE c>=floor((n+2)/2)))::numeric/2)::integer FROM allrank))) ELSE NULL END $function$;