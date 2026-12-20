CREATE OR REPLACE FUNCTION public.hub_analytics(_days integer DEFAULT 30)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO public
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
SELECT CASE WHEN public.is_team_admin() THEN jsonb_build_object(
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
$function$;