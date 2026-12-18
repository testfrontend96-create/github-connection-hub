CREATE TABLE public.page_time (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  visit uuid NOT NULL,
  kind text NOT NULL,
  slug text NOT NULL,
  seconds integer NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT page_time_seconds CHECK (seconds BETWEEN 1 AND 1800)
);
CREATE INDEX page_time_kind_recorded_idx ON public.page_time (kind, recorded_at);
GRANT INSERT ON public.page_time TO anon, authenticated;
GRANT ALL ON public.page_time TO service_role;
ALTER TABLE public.page_time ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone records page time" ON public.page_time FOR INSERT TO anon, authenticated
  WITH CHECK (kind = ANY (ARRAY['article','episode','entity','biohacker','topic','problem','page'])
    AND length(slug) BETWEEN 1 AND 200 AND slug ~ '^[a-z0-9-]+$' AND seconds BETWEEN 1 AND 1800);

CREATE FUNCTION public.page_time_stats(_kind text)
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
  WHERE public.is_team_admin()
  GROUP BY v.slug
$function$;
REVOKE EXECUTE ON FUNCTION public.page_time_stats(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.page_time_stats(text) TO authenticated, service_role;