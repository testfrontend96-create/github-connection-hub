CREATE TABLE public.basic_page_totals (
 day date NOT NULL, kind text NOT NULL, slug text NOT NULL,
 views bigint NOT NULL DEFAULT 0 CHECK (views >= 0),
 PRIMARY KEY (day,kind,slug)
);
REVOKE ALL ON public.basic_page_totals FROM anon, authenticated;
GRANT SELECT ON public.basic_page_totals TO authenticated;
GRANT ALL ON public.basic_page_totals TO service_role;
ALTER TABLE public.basic_page_totals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read basic totals" ON public.basic_page_totals FOR SELECT TO authenticated USING ((select public.is_team_admin()));
CREATE FUNCTION public.count_basic_page_view(_kind text, _slug text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF _kind IS NULL OR _kind NOT IN ('page','article','episode','entity','biohacker','topic','problem') OR _slug IS NULL OR _slug !~ '^[a-z0-9-]{1,200}$' THEN RAISE EXCEPTION 'Invalid page'; END IF;
 IF _kind='page' AND _slug NOT IN ('home','blog','podcast','knowledge-base','biohackers','reports','social','about','search') THEN RAISE EXCEPTION 'Invalid page'; END IF;
 INSERT INTO public.basic_page_totals(day,kind,slug,views) VALUES ((now() AT TIME ZONE 'America/Los_Angeles')::date,_kind,_slug,1)
 ON CONFLICT (day,kind,slug) DO UPDATE SET views=basic_page_totals.views+1;
END;
$$;
REVOKE ALL ON FUNCTION public.count_basic_page_view(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.count_basic_page_view(text,text) TO anon, authenticated, service_role;
CREATE FUNCTION public.hub_basic_analytics(_days integer DEFAULT 30) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
WITH totals AS (
 SELECT kind,slug,sum(views)::bigint AS views FROM public.basic_page_totals
 WHERE day >= (now() AT TIME ZONE 'America/Los_Angeles')::date - (least(greatest(coalesce(_days,30),1),365)-1)
 GROUP BY kind,slug
)
SELECT CASE WHEN public.is_team_admin() THEN jsonb_build_object('views',coalesce((SELECT sum(views) FROM totals),0),'pages',coalesce((SELECT jsonb_agg(to_jsonb(t) ORDER BY views DESC,kind,slug) FROM totals t),'[]'::jsonb)) ELSE NULL END;
$$;
REVOKE ALL ON FUNCTION public.hub_basic_analytics(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hub_basic_analytics(integer) TO authenticated, service_role;