ALTER TABLE public.basic_page_totals ADD COLUMN hourly jsonb NOT NULL DEFAULT '{}'::jsonb;
CREATE TABLE public.basic_page_durations(day date NOT NULL, kind text NOT NULL, slug text NOT NULL, seconds integer NOT NULL CHECK(seconds BETWEEN 5 AND 1800), samples bigint NOT NULL DEFAULT 1, PRIMARY KEY(day,kind,slug,seconds));
GRANT SELECT ON public.basic_page_durations TO authenticated;
GRANT ALL ON public.basic_page_durations TO service_role;
ALTER TABLE public.basic_page_durations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read anonymous durations" ON public.basic_page_durations FOR SELECT TO authenticated USING(public.is_team_admin());
CREATE OR REPLACE FUNCTION public.count_basic_page_view(_kind text,_slug text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE h text := to_char(date_trunc('hour',now()) AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"');
BEGIN
IF _kind IS NULL OR _kind NOT IN ('page','article','episode','entity','biohacker','topic','problem') OR _slug IS NULL OR _slug !~ '^[a-z0-9-]{1,200}$' THEN RAISE EXCEPTION 'Invalid page'; END IF;
IF _kind='page' AND _slug NOT IN ('home','blog','podcast','knowledge-base','biohackers','reports','social','about','search') THEN RAISE EXCEPTION 'Invalid page'; END IF;
INSERT INTO public.basic_page_totals(day,kind,slug,views,hourly) VALUES((now() AT TIME ZONE 'America/Los_Angeles')::date,_kind,_slug,1,jsonb_build_object(h,1)) ON CONFLICT(day,kind,slug) DO UPDATE SET views=basic_page_totals.views+1,hourly=jsonb_set(basic_page_totals.hourly,ARRAY[h],to_jsonb(coalesce((basic_page_totals.hourly->>h)::bigint,0)+1));
END $$;
CREATE FUNCTION public.count_basic_page_time(_kind text,_slug text,_seconds integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
IF _kind IS NULL OR _kind NOT IN ('page','article','episode','entity','biohacker','topic','problem') OR _slug IS NULL OR _slug !~ '^[a-z0-9-]{1,200}$' OR _seconds IS NULL OR _seconds NOT BETWEEN 5 AND 1800 THEN RAISE EXCEPTION 'Invalid page duration'; END IF;
IF _kind='page' AND _slug NOT IN ('home','blog','podcast','knowledge-base','biohackers','reports','social','about','search') THEN RAISE EXCEPTION 'Invalid page'; END IF;
INSERT INTO public.basic_page_durations(day,kind,slug,seconds) VALUES((now() AT TIME ZONE 'America/Los_Angeles')::date,_kind,_slug,_seconds) ON CONFLICT(day,kind,slug,seconds) DO UPDATE SET samples=basic_page_durations.samples+1;
END $$;
REVOKE ALL ON FUNCTION public.count_basic_page_time(text,text,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.count_basic_page_time(text,text,integer) TO anon,authenticated;
CREATE FUNCTION public.hub_traffic_stats(_days integer DEFAULT 30,_source text DEFAULT NULL) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
WITH lim AS (SELECT least(greatest(coalesce(_days,30),1),365) days,(now() AT TIME ZONE 'America/Los_Angeles')::date today),
base AS (SELECT public.hub_analytics_sources(_days,_source) j),
bv AS (SELECT b.* FROM public.basic_page_totals b,lim WHERE b.day>=lim.today-(lim.days-1) AND b.day<=lim.today),
allowed AS (SELECT _source IS NULL OR _source IN ('people','unknown') ok),
v AS (SELECT p->>'kind' kind,p->>'slug' slug,(p->>'views')::bigint views,(p->>'last_view')::timestamptz last_view FROM base CROSS JOIN LATERAL jsonb_array_elements(j->'pages') p UNION ALL SELECT kind,slug,views,NULL::timestamptz FROM bv,allowed WHERE ok),
tv AS (SELECT kind,slug,least(sum(seconds),1800)::integer seconds,1::bigint samples FROM public.page_time,lim WHERE recorded_at>=((lim.today-(lim.days-1))::timestamp AT TIME ZONE 'America/Los_Angeles') AND recorded_at<=now() AND (_source IS NULL OR source=_source OR (_source='people' AND source<>'bot')) GROUP BY kind,slug,visit HAVING sum(seconds)>=5 UNION ALL SELECT kind,slug,seconds,samples FROM public.basic_page_durations,lim,allowed WHERE ok AND day>=lim.today-(lim.days-1) AND day<=lim.today),
hist AS (SELECT kind,slug,seconds,sum(samples) samples FROM tv GROUP BY kind,slug,seconds),
ranked AS (SELECT *,sum(samples) OVER(PARTITION BY kind,slug ORDER BY seconds) c,sum(samples) OVER(PARTITION BY kind,slug) n FROM hist),
t AS (SELECT kind,slug,sum(samples)::bigint visits,sum(seconds*samples)::bigint total_seconds,round((min(seconds) FILTER(WHERE c>=floor((n+1)/2))+min(seconds) FILTER(WHERE c>=floor((n+2)/2)))::numeric/2)::integer median_seconds FROM ranked GROUP BY kind,slug),
vg AS (SELECT kind,slug,sum(views)::bigint views,max(last_view) last_view FROM v GROUP BY kind,slug),
pages AS (SELECT kind,slug,coalesce(views,0) views,coalesce(visits,0) visits,coalesce(total_seconds,0) total_seconds,median_seconds,last_view FROM vg FULL JOIN t USING(kind,slug)),
allhist AS (SELECT seconds,sum(samples) samples FROM hist GROUP BY seconds),
allrank AS (SELECT *,sum(samples) OVER(ORDER BY seconds) c,sum(samples) OVER() n FROM allhist),
daily AS (SELECT d->>'day' AS day,(d->>'views')::bigint views,(d->>'seconds')::bigint seconds FROM base CROSS JOIN LATERAL jsonb_array_elements(j->'daily') d UNION ALL SELECT day::text,views,0 FROM bv,allowed WHERE ok),
hourly AS (SELECT (h->>'hour')::timestamptz AS hour,(h->>'views')::bigint views,(h->>'seconds')::bigint seconds FROM base CROSS JOIN LATERAL jsonb_array_elements(j->'hourly') h UNION ALL SELECT key::timestamptz,value::text::bigint,0 FROM bv CROSS JOIN LATERAL jsonb_each(hourly),allowed,lim WHERE ok AND lim.days=1),
sources AS (SELECT s->>'source' AS source,(s->>'views')::bigint views FROM base CROSS JOIN LATERAL jsonb_array_elements(j->'sources') s UNION ALL SELECT 'unknown',coalesce(sum(views),0)::bigint FROM bv)
SELECT CASE WHEN public.is_team_admin() THEN (SELECT j FROM base)||jsonb_build_object(
'anonymous_views',(SELECT coalesce(sum(views),0) FROM bv),
'pages',coalesce((SELECT jsonb_agg(to_jsonb(p) ORDER BY views DESC,kind,slug) FROM pages p),'[]'::jsonb),
'sources',(SELECT jsonb_agg(to_jsonb(s)) FROM (SELECT source,sum(views)::bigint views FROM sources GROUP BY source) s),
'daily',(SELECT jsonb_agg(to_jsonb(d) ORDER BY day) FROM (SELECT day,sum(views)::bigint views,sum(seconds)::bigint seconds FROM daily GROUP BY day) d),
'hourly',coalesce((SELECT jsonb_agg(to_jsonb(h) ORDER BY hour) FROM (SELECT hour,sum(views)::bigint views,sum(seconds)::bigint seconds FROM hourly GROUP BY hour) h),'[]'::jsonb),
 'totals',jsonb_build_object('views',(SELECT coalesce(sum(views),0) FROM pages),'pages',(SELECT count(*) FROM pages WHERE views>0),'visits',(SELECT coalesce(sum(visits),0) FROM pages),'total_seconds',(SELECT coalesce(sum(total_seconds),0) FROM pages),'median_seconds',(SELECT round((min(seconds) FILTER(WHERE c>=floor((n+1)/2))+min(seconds) FILTER(WHERE c>=floor((n+2)/2)))::numeric/2)::integer FROM allrank))) ELSE NULL END $$;
REVOKE ALL ON FUNCTION public.hub_traffic_stats(integer,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.hub_traffic_stats(integer,text) TO authenticated;