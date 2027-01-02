-- Explicit source for the Analytics readers opened to Admins and Operators (can_view_analytics()).
CREATE OR REPLACE FUNCTION public.classify_bot_views()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.can_view_analytics() THEN RAISE EXCEPTION 'Not allowed'; END IF;
  RETURN public.classify_bot_views_internal();
END $function$
;

CREATE OR REPLACE FUNCTION public.hub_activity_analytics(_days integer DEFAULT 30)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
WITH period AS (SELECT least(greatest(coalesce(_days,30),1),365) AS days,(now() AT TIME ZONE 'America/Los_Angeles')::date AS today), lim AS (SELECT days,((today-(days-1))::timestamp AT TIME ZONE 'America/Los_Angeles') AS since FROM period), activity AS (
 SELECT 'instagram'::text kind,post_id slug,NULL::text path,NULL::text title,count(*) opens,max(opened_at) last_open FROM public.instagram_openings,lim WHERE opened_at>=lim.since AND opened_at<=now() GROUP BY post_id
 UNION ALL SELECT 'social',platform,NULL::text,NULL::text,count(*),max(opened_at) FROM public.social_openings,lim WHERE opened_at>=lim.since AND opened_at<=now() GROUP BY platform
 UNION ALL SELECT 'faq',question,page,NULL::text,count(*),max(opened_at) FROM public.faq_openings,lim WHERE opened_at>=lim.since AND opened_at<=now() GROUP BY question,page
 UNION ALL SELECT 'link',destination,destination,(array_agg(title ORDER BY last_open DESC))[1],sum(opens),max(last_open) FROM public.hub_link_openings,lim WHERE day>=(lim.since AT TIME ZONE 'America/Los_Angeles')::date AND last_open<=now() GROUP BY destination
) SELECT CASE WHEN public.can_view_analytics() THEN jsonb_build_object('days',(SELECT days FROM lim),'activity',coalesce((SELECT jsonb_agg(to_jsonb(activity) ORDER BY opens DESC,kind,slug,path) FROM activity),'[]'::jsonb)) END $function$
;

CREATE OR REPLACE FUNCTION public.hub_analytics(_days integer DEFAULT 30)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
WITH lim AS (
  SELECT least(greatest(coalesce(_days, 30), 1), 365) AS days,
         now() - make_interval(days => least(greatest(coalesce(_days, 30), 1), 365)) AS since
), v AS (
  SELECT p.kind, p.slug, count(*) AS views, max(p.viewed_at) AS last_view
  FROM public.page_views p, lim WHERE p.viewed_at > lim.since GROUP BY p.kind, p.slug
), tv AS (
  SELECT p.kind, p.slug, p.visit, least(sum(p.seconds), 1800) AS total, min(p.recorded_at) AS at
  FROM public.page_time p, lim WHERE p.recorded_at > lim.since GROUP BY p.kind, p.slug, p.visit
  HAVING sum(p.seconds) >= 5
), t AS (
  SELECT kind, slug, count(*) AS visits, round(avg(total))::integer AS avg_seconds,
         round((percentile_cont(0.5) WITHIN GROUP (ORDER BY total))::numeric)::integer AS median_seconds,
         sum(total)::bigint AS total_seconds
  FROM tv GROUP BY kind, slug
), pages AS (
  SELECT kind, slug, coalesce(v.views, 0) AS views, coalesce(t.visits, 0) AS visits,
         t.avg_seconds, t.median_seconds, coalesce(t.total_seconds, 0) AS total_seconds, v.last_view
  FROM v FULL JOIN t USING (kind, slug)
), days AS (
  SELECT d::date AS day FROM lim, generate_series(((now() AT TIME ZONE 'UTC')::date - (lim.days - 1)), (now() AT TIME ZONE 'UTC')::date, interval '1 day') d
), dv AS (
  SELECT (p.viewed_at AT TIME ZONE 'UTC')::date AS day, count(*) AS views FROM public.page_views p, lim WHERE p.viewed_at > lim.since GROUP BY 1
), dt AS (
  SELECT (at AT TIME ZONE 'UTC')::date AS day, sum(total)::bigint AS seconds FROM tv GROUP BY 1
)
SELECT CASE WHEN public.can_view_analytics() THEN jsonb_build_object(
  'days', (SELECT days FROM lim),
  'totals', jsonb_build_object(
    'views', (SELECT coalesce(sum(views), 0) FROM pages),
    'pages', (SELECT count(*) FROM pages WHERE views > 0),
    'visits', (SELECT count(*) FROM tv),
    'total_seconds', (SELECT coalesce(sum(total), 0) FROM tv),
    'avg_seconds', (SELECT coalesce(round(avg(total)), 0) FROM tv),
    'median_seconds', (SELECT round((percentile_cont(0.5) WITHIN GROUP (ORDER BY total))::numeric)::integer FROM tv)),
  'pages', coalesce((SELECT jsonb_agg(to_jsonb(pages) ORDER BY views DESC, total_seconds DESC, kind, slug) FROM pages), '[]'::jsonb),
  'daily', coalesce((SELECT jsonb_agg(jsonb_build_object('day', days.day, 'views', coalesce(dv.views, 0), 'seconds', coalesce(dt.seconds, 0)) ORDER BY days.day)
            FROM days LEFT JOIN dv USING (day) LEFT JOIN dt USING (day)), '[]'::jsonb)
) END
$function$
;

CREATE OR REPLACE FUNCTION public.hub_analytics_sources(_days integer DEFAULT 30, _source text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
SELECT CASE WHEN public.can_view_analytics() THEN jsonb_build_object(
'days',(SELECT days FROM lim),
'sources',coalesce((SELECT jsonb_agg(to_jsonb(sources) ORDER BY views DESC,source) FROM sources),'[]'::jsonb),
'referrers',coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY views DESC,referrer) FROM referrers r),'[]'::jsonb),
'totals',jsonb_build_object('views',(SELECT coalesce(sum(views),0) FROM pages),'pages',(SELECT count(*) FROM pages WHERE views>0),'visits',(SELECT count(*) FROM tv),'total_seconds',(SELECT coalesce(sum(total),0) FROM tv),'median_seconds',(SELECT round((percentile_cont(0.5) WITHIN GROUP (ORDER BY total))::numeric)::integer FROM tv)),
'pages',coalesce((SELECT jsonb_agg(to_jsonb(pages) ORDER BY views DESC,total_seconds DESC,kind,slug) FROM pages),'[]'::jsonb),
'daily',coalesce((SELECT jsonb_agg(jsonb_build_object('day',days.day,'views',coalesce(dv.views,0),'seconds',coalesce(dt.seconds,0)) ORDER BY days.day) FROM days LEFT JOIN dv USING(day) LEFT JOIN dt USING(day)),'[]'::jsonb),
'hourly',coalesce((SELECT jsonb_agg(jsonb_build_object('hour',hours.hour,'views',coalesce(hv.views,0),'seconds',coalesce(ht.seconds,0)) ORDER BY hours.hour) FROM hours LEFT JOIN hv USING(hour) LEFT JOIN ht USING(hour)),'[]'::jsonb)) END
$function$
;

CREATE OR REPLACE FUNCTION public.hub_basic_analytics(_days integer DEFAULT 30)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
WITH totals AS (
 SELECT kind,slug,sum(views)::bigint AS views FROM public.basic_page_totals
 WHERE day >= (now() AT TIME ZONE 'America/Los_Angeles')::date - (least(greatest(coalesce(_days,30),1),365)-1)
 GROUP BY kind,slug
)
SELECT CASE WHEN public.can_view_analytics() THEN jsonb_build_object('views',coalesce((SELECT sum(views) FROM totals),0),'pages',coalesce((SELECT jsonb_agg(to_jsonb(t) ORDER BY views DESC,kind,slug) FROM totals t),'[]'::jsonb)) ELSE NULL END;
$function$
;

CREATE OR REPLACE FUNCTION public.hub_content_median_usage(_kind text)
 RETURNS TABLE(slug text, views bigint, median_seconds integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
WITH lim AS (SELECT (now() AT TIME ZONE 'America/Los_Angeles')::date today),
bv AS (SELECT b.slug,sum(b.views)::bigint views FROM public.basic_page_totals b,lim WHERE b.kind=_kind AND b.source<>'bot' AND b.day BETWEEN lim.today-29 AND lim.today GROUP BY b.slug),
v AS (SELECT slug,views FROM public.popular_items(_kind,5000) UNION ALL SELECT slug,views FROM bv),
tv AS (SELECT t.slug,least(sum(t.seconds),1800)::integer seconds,1::bigint samples FROM public.page_time t,lim WHERE t.kind=_kind AND t.source<>'bot' AND t.recorded_at>=((lim.today-29)::timestamp AT TIME ZONE 'America/Los_Angeles') AND t.recorded_at<=now() GROUP BY t.slug,t.visit HAVING sum(t.seconds)>=5 UNION ALL SELECT d.slug,d.seconds,d.samples FROM public.basic_page_durations d,lim WHERE d.kind=_kind AND d.source<>'bot' AND d.day BETWEEN lim.today-29 AND lim.today),
hist AS (SELECT slug,seconds,sum(samples) samples FROM tv GROUP BY slug,seconds),
ranked AS (SELECT *,sum(samples) OVER(PARTITION BY slug ORDER BY seconds) c,sum(samples) OVER(PARTITION BY slug) n FROM hist),
tg AS (SELECT slug,round((min(seconds) FILTER(WHERE c>=floor((n+1)/2))+min(seconds) FILTER(WHERE c>=floor((n+2)/2)))::numeric/2)::integer median_seconds FROM ranked GROUP BY slug),
vg AS (SELECT slug,sum(views)::bigint views FROM v GROUP BY slug)
SELECT slug,coalesce(views,0),median_seconds FROM vg FULL JOIN tg USING(slug) WHERE public.can_view_analytics() ORDER BY views DESC NULLS LAST,slug
$function$
;

CREATE OR REPLACE FUNCTION public.hub_content_usage(_kind text)
 RETURNS TABLE(slug text, views bigint, avg_seconds integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
WITH bv AS (SELECT slug,sum(views)::bigint views FROM public.basic_page_totals WHERE kind=_kind AND source<>'bot' AND day>=(now() AT TIME ZONE 'America/Los_Angeles')::date-29 GROUP BY slug),
v AS (SELECT slug,views FROM public.popular_items(_kind,5000) UNION ALL SELECT slug,views FROM bv),
t AS (SELECT slug,avg_seconds::numeric*visits seconds,visits FROM public.page_time_stats(_kind) UNION ALL SELECT slug,sum(seconds::bigint*samples)::numeric,sum(samples)::bigint FROM public.basic_page_durations WHERE kind=_kind AND source<>'bot' AND day>=(now() AT TIME ZONE 'America/Los_Angeles')::date-29 GROUP BY slug),
vg AS (SELECT slug,sum(views)::bigint views FROM v GROUP BY slug),tg AS (SELECT slug,round(sum(seconds)/nullif(sum(visits),0))::integer avg_seconds FROM t GROUP BY slug)
SELECT slug,coalesce(views,0),avg_seconds FROM vg FULL JOIN tg USING(slug) WHERE public.can_view_analytics() ORDER BY views DESC NULLS LAST,slug $function$
;

CREATE OR REPLACE FUNCTION public.hub_traffic_stats(_days integer DEFAULT 30, _source text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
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
SELECT CASE WHEN public.can_view_analytics() THEN (SELECT j FROM base)||jsonb_build_object(
'anonymous_views',(SELECT coalesce(sum(views),0) FROM bva WHERE source='unknown'),
'pages',coalesce((SELECT jsonb_agg(to_jsonb(p) ORDER BY views DESC,kind,slug) FROM pages p),'[]'::jsonb),
'sources',(SELECT jsonb_agg(to_jsonb(s)) FROM (SELECT source,sum(views)::bigint views FROM sources GROUP BY source) s),
'referrers',coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY views DESC,referrer) FROM (SELECT source,referrer,sum(views)::bigint views FROM refs GROUP BY source,referrer) r),'[]'::jsonb),
'daily',(SELECT jsonb_agg(to_jsonb(d) ORDER BY day) FROM (SELECT day,sum(views)::bigint views,sum(seconds)::bigint seconds FROM daily GROUP BY day) d),
'hourly',coalesce((SELECT jsonb_agg(to_jsonb(h) ORDER BY hour) FROM (SELECT hour,sum(views)::bigint views,sum(seconds)::bigint seconds FROM hourly GROUP BY hour) h),'[]'::jsonb),
'section_charts',coalesce((SELECT jsonb_object_agg(sc.section,jsonb_build_object('daily',sc.daily,'hourly',sc.hourly)) FROM section_charts sc),'{}'::jsonb),
'section_totals',coalesce((SELECT jsonb_object_agg(sa.section,jsonb_build_object('views',sa.views,'pages',sa.pages,'visits',sa.visits,'total_seconds',sa.total_seconds,'median_seconds',sm.median_seconds)) FROM section_aggregates sa LEFT JOIN section_medians sm USING(section)),'{}'::jsonb),
'totals',jsonb_build_object('views',(SELECT coalesce(sum(views),0) FROM pages),'pages',(SELECT count(*) FROM pages WHERE views>0),'visits',(SELECT coalesce(sum(visits),0) FROM pages),'total_seconds',(SELECT coalesce(sum(total_seconds),0) FROM pages),'median_seconds',(SELECT round((min(seconds) FILTER(WHERE c>=floor((n+1)/2))+min(seconds) FILTER(WHERE c>=floor((n+2)/2)))::numeric/2)::integer FROM allrank))) ELSE NULL END $function$
;

CREATE OR REPLACE FUNCTION public.instagram_open_stats()
 RETURNS TABLE(post_id text, opens bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
 SELECT post_id, count(*) FROM public.instagram_openings WHERE public.can_view_analytics() AND opened_at > now() - interval '30 days' GROUP BY post_id
$function$
;

CREATE OR REPLACE FUNCTION public.page_time_stats(_kind text)
 RETURNS TABLE(slug text, avg_seconds integer, visits bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT v.slug, round(avg(v.total))::integer, count(*)
  FROM (
    SELECT t.slug, t.visit, least(sum(t.seconds), 1800) AS total
    FROM public.page_time t
    WHERE t.kind = _kind AND t.recorded_at > now() - interval '30 days'
    GROUP BY t.slug, t.visit
    HAVING sum(t.seconds) >= 5
  ) v
  WHERE public.can_view_analytics()
  GROUP BY v.slug
$function$
;
