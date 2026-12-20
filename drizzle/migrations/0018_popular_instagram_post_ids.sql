CREATE FUNCTION public.popular_instagram_posts() RETURNS TABLE(post_id text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT o.post_id FROM public.instagram_openings o
 WHERE o.opened_at > now() - interval '30 days'
 GROUP BY o.post_id ORDER BY count(*) DESC, o.post_id LIMIT 100
$$;
REVOKE ALL ON FUNCTION public.popular_instagram_posts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.popular_instagram_posts() TO anon, authenticated;
COMMENT ON FUNCTION public.popular_instagram_posts() IS 'Public post ranking only; private opening counts remain in instagram_open_stats.';