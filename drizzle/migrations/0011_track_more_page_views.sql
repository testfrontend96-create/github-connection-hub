ALTER TABLE public.page_views DROP CONSTRAINT page_views_kind;
ALTER TABLE public.page_views ADD CONSTRAINT page_views_kind CHECK (kind = ANY (ARRAY['article','episode','kb','biohacker','faq','entity','topic','problem','page']));
DROP POLICY "Anyone records a view" ON public.page_views;
CREATE POLICY "Anyone records a view" ON public.page_views FOR INSERT TO anon, authenticated
  WITH CHECK (kind = ANY (ARRAY['article','episode','entity','biohacker','topic','problem','page']) AND length(slug) BETWEEN 1 AND 200 AND slug ~ '^[a-z0-9-]+$');
CREATE OR REPLACE FUNCTION public.popular_items(_kind text, _limit integer DEFAULT 10)
 RETURNS TABLE(slug text, views bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT slug, count(*) FROM public.page_views
  WHERE kind = _kind AND viewed_at > now() - interval '30 days'
  GROUP BY slug ORDER BY 2 DESC, 1 LIMIT least(_limit, 5000)
$function$;