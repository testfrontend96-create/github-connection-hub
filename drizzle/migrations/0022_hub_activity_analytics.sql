CREATE TABLE public.social_openings (
  platform text NOT NULL CHECK (platform ~ '^[a-z0-9-]{1,100}$'),
  visit uuid NOT NULL,
  opened_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (platform, visit)
);
CREATE INDEX social_openings_date_idx ON public.social_openings (opened_at, platform);
GRANT ALL ON public.social_openings TO service_role;
ALTER TABLE public.social_openings ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.record_social_open(_platform text, _visit uuid, _agent text, _automated boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _platform IS NULL OR _platform !~ '^[a-z0-9-]{1,100}$' OR _visit IS NULL OR _automated IS DISTINCT FROM false OR coalesce(_agent,'') = '' OR _agent ~* 'bot|crawl|spider|slurp|headless|playwright|puppeteer|selenium|phantomjs|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|scanner|bingpreview|facebookexternalhit|whatsapp|embedly|python|curl|wget|httpclient|axios|go-http|java/|okhttp|node-fetch|scrapy' THEN RETURN; END IF;
  INSERT INTO public.social_openings (platform,visit) VALUES (_platform,_visit) ON CONFLICT DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.record_social_open(text,uuid,text,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_social_open(text,uuid,text,boolean) TO anon, authenticated;

CREATE FUNCTION public.hub_activity_analytics(_days integer DEFAULT 30) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
WITH period AS (
  SELECT least(greatest(coalesce(_days,30),1),365) AS days,
         (now() AT TIME ZONE 'America/Los_Angeles')::date AS today
), lim AS (
  SELECT days,today,((today-(days-1))::timestamp AT TIME ZONE 'America/Los_Angeles') AS since FROM period
), activity AS (
  SELECT 'instagram'::text AS kind,post_id AS slug,count(*) AS opens,max(opened_at) AS last_open
  FROM public.instagram_openings,lim
  WHERE opened_at>=lim.since AND opened_at<=now()
  GROUP BY post_id
  UNION ALL
  SELECT 'social'::text AS kind,platform AS slug,count(*) AS opens,max(opened_at) AS last_open
  FROM public.social_openings,lim
  WHERE opened_at>=lim.since AND opened_at<=now()
  GROUP BY platform
)
SELECT CASE WHEN public.is_team_admin() THEN jsonb_build_object(
  'days',(SELECT days FROM lim),
  'activity',coalesce((SELECT jsonb_agg(to_jsonb(activity) ORDER BY opens DESC,kind,slug) FROM activity),'[]'::jsonb)
) END
$$;
REVOKE ALL ON FUNCTION public.hub_activity_analytics(integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.hub_activity_analytics(integer) TO authenticated;
