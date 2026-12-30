CREATE TABLE public.traffic_detail_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  active_until timestamptz,
  started_at timestamptz,
  started_by text
);
GRANT SELECT ON public.traffic_detail_settings TO authenticated;
GRANT ALL ON public.traffic_detail_settings TO service_role;
ALTER TABLE public.traffic_detail_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read traffic log switch" ON public.traffic_detail_settings FOR SELECT TO authenticated USING (public.is_team_admin());
INSERT INTO public.traffic_detail_settings (id) VALUES (true);

CREATE TABLE public.traffic_detail_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  view_id uuid UNIQUE,
  tab_id uuid,
  kind text, slug text, path text, host text,
  claimed_source text, source text, bot_reason text, referrer text,
  ip text, country text, region text, city text, asn text, network text,
  user_agent text, accept_language text, languages text, timezone text,
  screen text, viewport text, dpr numeric, touch integer, cores integer, memory numeric,
  platform text, navigation text, webdriver boolean, seconds integer,
  headers jsonb, cf jsonb
);
CREATE INDEX traffic_detail_log_created_idx ON public.traffic_detail_log (created_at DESC);
GRANT SELECT ON public.traffic_detail_log TO authenticated;
GRANT ALL ON public.traffic_detail_log TO service_role;
ALTER TABLE public.traffic_detail_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read traffic log" ON public.traffic_detail_log FOR SELECT TO authenticated USING (public.is_team_admin());

CREATE FUNCTION public.set_traffic_detail(_hours integer) RETURNS timestamptz
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE until timestamptz;
BEGIN
  IF NOT public.is_team_admin() THEN RAISE EXCEPTION 'Only admins can change the traffic log'; END IF;
  IF coalesce(_hours, 0) <= 0 THEN
    UPDATE public.traffic_detail_settings SET active_until = now() WHERE id;
    RETURN NULL;
  END IF;
  until := now() + make_interval(hours => least(_hours, 48));
  UPDATE public.traffic_detail_settings SET active_until = until, started_at = now(),
    started_by = (SELECT email FROM auth.users WHERE id = auth.uid()) WHERE id;
  RETURN until;
END $$;
REVOKE ALL ON FUNCTION public.set_traffic_detail(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_traffic_detail(integer) TO authenticated;

CREATE FUNCTION public.clear_traffic_detail() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.is_team_admin() THEN RAISE EXCEPTION 'Only admins can delete the traffic log'; END IF;
  DELETE FROM public.traffic_detail_log WHERE id > 0;
END $$;
REVOKE ALL ON FUNCTION public.clear_traffic_detail() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.clear_traffic_detail() TO authenticated;

CREATE FUNCTION public.log_traffic_detail(_row jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r public.traffic_detail_log;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.traffic_detail_settings WHERE id AND active_until > now()) THEN RETURN; END IF;
  IF (SELECT count(*) FROM public.traffic_detail_log) >= 50000 THEN RETURN; END IF;
  r := jsonb_populate_record(NULL::public.traffic_detail_log, _row);
  INSERT INTO public.traffic_detail_log (view_id, tab_id, kind, slug, path, host, claimed_source, source, bot_reason, referrer,
    ip, country, region, city, asn, network, user_agent, accept_language, languages, timezone, screen, viewport, dpr, touch, cores,
    memory, platform, navigation, webdriver, seconds, headers, cf)
  VALUES (r.view_id, r.tab_id, r.kind, r.slug, r.path, r.host, r.claimed_source, r.source, r.bot_reason, r.referrer,
    r.ip, r.country, r.region, r.city, r.asn, r.network, r.user_agent, r.accept_language, r.languages, r.timezone, r.screen, r.viewport, r.dpr, r.touch, r.cores,
    r.memory, r.platform, r.navigation, r.webdriver, r.seconds, r.headers, r.cf)
  ON CONFLICT (view_id) DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.log_traffic_detail(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.log_traffic_detail(jsonb) TO service_role;

CREATE FUNCTION public.log_traffic_detail_time(_view uuid, _seconds integer) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path TO 'public' AS $$
  UPDATE public.traffic_detail_log SET seconds = least(greatest(_seconds, 0), 1800) WHERE view_id = _view;
$$;
REVOKE ALL ON FUNCTION public.log_traffic_detail_time(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.log_traffic_detail_time(uuid, integer) TO service_role;