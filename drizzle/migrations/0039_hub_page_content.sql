CREATE OR REPLACE FUNCTION public.hub_page_content(_light boolean DEFAULT true)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'rows', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'kind', c.kind,
        'slug', c.slug,
        'data', CASE
          WHEN _light AND c.kind = 'article' AND jsonb_typeof(c.data -> 'detail') = 'object' THEN
            jsonb_set(c.data, '{detail}',
              coalesce((SELECT jsonb_object_agg(e.key, e.value) FROM jsonb_each(c.data -> 'detail') e WHERE e.key IN ('author', 'intro')), '{}'::jsonb)
              || jsonb_build_object('blocks', coalesce((
                SELECT jsonb_build_array(b.value)
                FROM jsonb_array_elements(CASE WHEN jsonb_typeof(c.data #> '{detail,blocks}') = 'array' THEN c.data #> '{detail,blocks}' ELSE '[]'::jsonb END) WITH ORDINALITY b(value, i)
                WHERE b.value ->> 't' = 'img' AND coalesce(b.value ->> 'src', '') <> ''
                ORDER BY b.i LIMIT 1), '[]'::jsonb)))
          WHEN _light AND c.kind = 'entity' AND jsonb_typeof(c.data) = 'object' THEN c.data - 'blocks' - 'sections' - 'keyFacts'
          ELSE c.data END,
        'visible', c.visible,
        'deleted', c.deleted,
        'sort', c.sort,
        'updated_at', c.updated_at))
      FROM public.content_items c), '[]'::jsonb),
    'features', coalesce((SELECT jsonb_agg(jsonb_build_object('slot', f.slot, 'mode', f.mode, 'item_kind', f.item_kind, 'item_slug', f.item_slug)) FROM public.home_features f), '[]'::jsonb),
    'settings', coalesce((SELECT jsonb_object_agg(s.key, s.value) FROM public.site_settings s), '{}'::jsonb),
    'popular', jsonb_build_object(
      'article', coalesce((SELECT jsonb_agg(p.slug ORDER BY p.views DESC, p.slug) FROM public.popular_items('article', 10) p), '[]'::jsonb),
      'episode', coalesce((SELECT jsonb_agg(p.slug ORDER BY p.views DESC, p.slug) FROM public.popular_items('episode', 10) p), '[]'::jsonb),
      'social', coalesce((SELECT jsonb_agg(p.post_id ORDER BY p.n) FROM public.popular_instagram_posts() WITH ORDINALITY p(post_id, n)), '[]'::jsonb)
    )
  )
$$;

GRANT EXECUTE ON FUNCTION public.hub_page_content(boolean) TO anon, authenticated, service_role;