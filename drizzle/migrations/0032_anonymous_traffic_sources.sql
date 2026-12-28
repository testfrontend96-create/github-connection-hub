ALTER TABLE public.basic_page_totals ADD COLUMN source text NOT NULL DEFAULT 'unknown';
ALTER TABLE public.basic_page_totals DROP CONSTRAINT basic_page_totals_pkey, ADD PRIMARY KEY (day,kind,slug,source);
ALTER TABLE public.basic_page_durations ADD COLUMN source text NOT NULL DEFAULT 'unknown';
ALTER TABLE public.basic_page_durations DROP CONSTRAINT basic_page_durations_pkey, ADD PRIMARY KEY (day,kind,slug,source,seconds);

CREATE TABLE public.basic_page_referrers (
  day date NOT NULL,
  source text NOT NULL,
  referrer text NOT NULL,
  views bigint NOT NULL DEFAULT 1 CHECK (views >= 0),
  PRIMARY KEY (day,source,referrer)
);
GRANT SELECT ON public.basic_page_referrers TO authenticated;
GRANT ALL ON public.basic_page_referrers TO service_role;
ALTER TABLE public.basic_page_referrers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read anonymous referrers" ON public.basic_page_referrers FOR SELECT TO authenticated USING ((SELECT public.is_team_admin()));

DROP FUNCTION public.count_basic_page_view(text,text);
CREATE FUNCTION public.count_basic_page_view(_kind text, _slug text, _source text DEFAULT 'unknown', _referrer text DEFAULT '')
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE h text := to_char(date_trunc('hour',now()) AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"');
 d date := (now() AT TIME ZONE 'America/Los_Angeles')::date;
 s text := coalesce(_source,'unknown');
 r text := coalesce(_referrer,'');
BEGIN
IF _kind IS NULL OR _kind NOT IN ('page','article','episode','entity','biohacker','topic','problem') OR _slug IS NULL OR _slug !~ '^[a-z0-9-]{1,200}$' THEN RAISE EXCEPTION 'Invalid page'; END IF;
IF _kind='page' AND _slug NOT IN ('home','blog','podcast','knowledge-base','biohackers','reports','social','about','search') THEN RAISE EXCEPTION 'Invalid page'; END IF;
IF s NOT IN ('direct','search','internal','social','referral','campaign','unknown','bot') THEN s := 'unknown'; END IF;
INSERT INTO public.basic_page_totals(day,kind,slug,source,views,hourly) VALUES(d,_kind,_slug,s,1,jsonb_build_object(h,1)) ON CONFLICT(day,kind,slug,source) DO UPDATE SET views=basic_page_totals.views+1,hourly=jsonb_set(basic_page_totals.hourly,ARRAY[h],to_jsonb(coalesce((basic_page_totals.hourly->>h)::bigint,0)+1));
IF s IN ('search','internal','social','referral','campaign') AND r ~ '^[A-Za-z0-9._/-]{1,200}$' THEN
 INSERT INTO public.basic_page_referrers(day,source,referrer,views) VALUES(d,s,r,1) ON CONFLICT(day,source,referrer) DO UPDATE SET views=basic_page_referrers.views+1;
END IF;
END $function$;
REVOKE ALL ON FUNCTION public.count_basic_page_view(text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.count_basic_page_view(text,text,text,text) TO anon, authenticated, service_role;

DROP FUNCTION public.count_basic_page_time(text,text,integer);
CREATE FUNCTION public.count_basic_page_time(_kind text, _slug text, _seconds integer, _source text DEFAULT 'unknown')
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE s text := coalesce(_source,'unknown');
BEGIN
IF _kind IS NULL OR _kind NOT IN ('page','article','episode','entity','biohacker','topic','problem') OR _slug IS NULL OR _slug !~ '^[a-z0-9-]{1,200}$' OR _seconds IS NULL OR _seconds NOT BETWEEN 5 AND 1800 THEN RAISE EXCEPTION 'Invalid page duration'; END IF;
IF _kind='page' AND _slug NOT IN ('home','blog','podcast','knowledge-base','biohackers','reports','social','about','search') THEN RAISE EXCEPTION 'Invalid page'; END IF;
IF s NOT IN ('direct','search','internal','social','referral','campaign','unknown','bot') THEN s := 'unknown'; END IF;
INSERT INTO public.basic_page_durations(day,kind,slug,source,seconds) VALUES((now() AT TIME ZONE 'America/Los_Angeles')::date,_kind,_slug,s,_seconds) ON CONFLICT(day,kind,slug,source,seconds) DO UPDATE SET samples=basic_page_durations.samples+1;
END $function$;
REVOKE ALL ON FUNCTION public.count_basic_page_time(text,text,integer,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.count_basic_page_time(text,text,integer,text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.hub_content_usage(_kind text)
 RETURNS TABLE(slug text, views bigint, avg_seconds integer)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
WITH bv AS (SELECT slug,sum(views)::bigint views FROM public.basic_page_totals WHERE kind=_kind AND source<>'bot' AND day>=(now() AT TIME ZONE 'America/Los_Angeles')::date-29 GROUP BY slug),
v AS (SELECT slug,views FROM public.popular_items(_kind,5000) UNION ALL SELECT slug,views FROM bv),
t AS (SELECT slug,avg_seconds::numeric*visits seconds,visits FROM public.page_time_stats(_kind) UNION ALL SELECT slug,sum(seconds::bigint*samples)::numeric,sum(samples)::bigint FROM public.basic_page_durations WHERE kind=_kind AND source<>'bot' AND day>=(now() AT TIME ZONE 'America/Los_Angeles')::date-29 GROUP BY slug),
vg AS (SELECT slug,sum(views)::bigint views FROM v GROUP BY slug),tg AS (SELECT slug,round(sum(seconds)/nullif(sum(visits),0))::integer avg_seconds FROM t GROUP BY slug)
SELECT slug,coalesce(views,0),avg_seconds FROM vg FULL JOIN tg USING(slug) WHERE public.is_team_admin() ORDER BY views DESC NULLS LAST,slug $function$;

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
allhist AS (SELECT seconds,sum(samples) samples FROM hist GROUP BY seconds),
allrank AS (SELECT *,sum(samples) OVER(ORDER BY seconds) c,sum(samples) OVER() n FROM allhist),
daily AS (SELECT d->>'day' AS day,(d->>'views')::bigint views,(d->>'seconds')::bigint seconds FROM base CROSS JOIN LATERAL jsonb_array_elements(j->'daily') d UNION ALL SELECT day::text,views,0 FROM bv),
hourly AS (SELECT (h->>'hour')::timestamptz AS hour,(h->>'views')::bigint views,(h->>'seconds')::bigint seconds FROM base CROSS JOIN LATERAL jsonb_array_elements(j->'hourly') h UNION ALL SELECT e.key::timestamptz,e.value::text::bigint,0 FROM bv CROSS JOIN LATERAL jsonb_each(bv.hourly) e,lim WHERE lim.days=1),
sources AS (SELECT s->>'source' AS source,(s->>'views')::bigint views FROM base CROSS JOIN LATERAL jsonb_array_elements(j->'sources') s UNION ALL SELECT bva.source,sum(bva.views)::bigint FROM bva GROUP BY bva.source),
refs AS (SELECT r->>'source' AS source,r->>'referrer' AS referrer,(r->>'views')::bigint views FROM base CROSS JOIN LATERAL jsonb_array_elements(j->'referrers') r UNION ALL SELECT b.source,b.referrer,b.views FROM public.basic_page_referrers b,lim WHERE b.day>=lim.today-(lim.days-1) AND b.day<=lim.today AND (_source IS NULL OR b.source=_source OR (_source='people' AND b.source<>'bot')))
SELECT CASE WHEN public.is_team_admin() THEN (SELECT j FROM base)||jsonb_build_object(
'anonymous_views',(SELECT coalesce(sum(views),0) FROM bva WHERE source='unknown'),
'pages',coalesce((SELECT jsonb_agg(to_jsonb(p) ORDER BY views DESC,kind,slug) FROM pages p),'[]'::jsonb),
'sources',(SELECT jsonb_agg(to_jsonb(s)) FROM (SELECT source,sum(views)::bigint views FROM sources GROUP BY source) s),
'referrers',coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY views DESC,referrer) FROM (SELECT source,referrer,sum(views)::bigint views FROM refs GROUP BY source,referrer) r),'[]'::jsonb),
'daily',(SELECT jsonb_agg(to_jsonb(d) ORDER BY day) FROM (SELECT day,sum(views)::bigint views,sum(seconds)::bigint seconds FROM daily GROUP BY day) d),
'hourly',coalesce((SELECT jsonb_agg(to_jsonb(h) ORDER BY hour) FROM (SELECT hour,sum(views)::bigint views,sum(seconds)::bigint seconds FROM hourly GROUP BY hour) h),'[]'::jsonb),
'totals',jsonb_build_object('views',(SELECT coalesce(sum(views),0) FROM pages),'pages',(SELECT count(*) FROM pages WHERE views>0),'visits',(SELECT coalesce(sum(visits),0) FROM pages),'total_seconds',(SELECT coalesce(sum(total_seconds),0) FROM pages),'median_seconds',(SELECT round((min(seconds) FILTER(WHERE c>=floor((n+1)/2))+min(seconds) FILTER(WHERE c>=floor((n+2)/2)))::numeric/2)::integer FROM allrank))) ELSE NULL END $function$;