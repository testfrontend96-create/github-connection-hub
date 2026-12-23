ALTER TABLE public.page_views
  ADD COLUMN visit uuid,
  ADD COLUMN visitor text,
  ADD COLUMN bot_reason text,
  ADD COLUMN original_source text,
  ADD COLUMN agent text;
ALTER TABLE public.page_views
  ADD CONSTRAINT page_views_bot_reason_check CHECK (bot_reason IS NULL OR bot_reason IN ('known_bot','automation','rate_burst','crawl_burst','no_engagement','unengaged_burst')),
  ADD CONSTRAINT page_views_visitor_check CHECK (visitor IS NULL OR length(visitor) <= 64),
  ADD CONSTRAINT page_views_agent_check CHECK (agent IS NULL OR length(agent) <= 300);

ALTER TABLE public.page_time
  ADD COLUMN interacted boolean NOT NULL DEFAULT false,
  ADD COLUMN original_source text;
ALTER TABLE public.page_time DROP CONSTRAINT page_time_source_check;
ALTER TABLE public.page_time ADD CONSTRAINT page_time_source_check CHECK (source IN ('unknown','direct','search','internal','social','referral','campaign','bot'));

CREATE INDEX page_views_visit_idx ON public.page_views (visit) WHERE visit IS NOT NULL;
CREATE INDEX page_views_visitor_idx ON public.page_views (visitor, viewed_at) WHERE visitor IS NOT NULL;
CREATE INDEX page_time_visit_idx ON public.page_time (visit);

COMMENT ON COLUMN public.page_views.visit IS 'Same id as page_time.visit for this page load; links a view to its active time.';
COMMENT ON COLUMN public.page_views.visitor IS 'Anonymous token that rotates daily; used only to spot bursts. Never an IP address.';
COMMENT ON COLUMN public.page_views.bot_reason IS 'Why source is bot. original_source holds the source before reclassification.';
COMMENT ON COLUMN public.page_time.interacted IS 'True once the visitor scrolled, clicked, typed or touched during this visit.';

-- Visitors may only supply the fields the browser legitimately knows.
REVOKE INSERT ON public.page_views FROM anon, authenticated;
GRANT INSERT (kind, slug, source, referrer) ON public.page_views TO anon, authenticated;
REVOKE INSERT ON public.page_time FROM anon, authenticated;
GRANT INSERT (visit, kind, slug, seconds, source, referrer, interacted) ON public.page_time TO anon, authenticated;

-- Existing bot rows get a reason.
UPDATE public.page_views SET bot_reason = 'crawl_burst', original_source = 'unknown'
WHERE source = 'bot' AND kind = 'episode' AND viewed_at >= '2026-12-23 10:30:00+00' AND viewed_at < '2026-12-23 11:34:00+00';
UPDATE public.page_views SET bot_reason = 'automation' WHERE source = 'bot' AND bot_reason IS NULL;

-- Historical crawl bursts: 15+ arrivals without a referrer, nearly all different pages, at most 15 seconds apart on average.
WITH v AS (SELECT id, kind, slug, source, viewed_at FROM public.page_views WHERE referrer = '' AND source IN ('unknown','direct')),
g AS (SELECT *, CASE WHEN viewed_at - lag(viewed_at) OVER (PARTITION BY source ORDER BY viewed_at) <= interval '5 minutes' THEN 0 ELSE 1 END AS brk FROM v),
r AS (SELECT *, sum(brk) OVER (PARTITION BY source ORDER BY viewed_at) AS run FROM g),
rs AS (SELECT source, run FROM r GROUP BY source, run
       HAVING count(*) >= 15 AND count(DISTINCT kind || ':' || slug) >= 0.9 * count(*)
          AND extract(epoch FROM max(viewed_at) - min(viewed_at)) / greatest(count(*) - 1, 1) <= 15)
UPDATE public.page_views p SET original_source = p.source, source = 'bot', bot_reason = 'crawl_burst'
FROM r JOIN rs USING (source, run) WHERE p.id = r.id;

UPDATE public.page_time t SET original_source = t.source, source = 'bot'
WHERE t.source <> 'bot' AND EXISTS (
  SELECT 1 FROM public.page_views v
  WHERE v.bot_reason = 'crawl_burst' AND v.kind = t.kind AND v.slug = t.slug AND v.original_source = t.source
    AND t.recorded_at BETWEEN v.viewed_at - interval '5 seconds' AND v.viewed_at + interval '3 minutes');

-- Reading time follows its view into Bots; late reading time restores a view flagged only for having none.
CREATE FUNCTION public.page_time_follow_bot() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public AS $$
DECLARE r record;
BEGIN
  IF NEW.source = 'bot' THEN RETURN NEW; END IF;
  SELECT id, bot_reason, original_source INTO r FROM public.page_views WHERE visit = NEW.visit AND source = 'bot' ORDER BY id LIMIT 1;
  IF NOT FOUND THEN RETURN NEW; END IF;
  IF r.bot_reason = 'no_engagement' AND r.original_source IS NOT NULL THEN
    UPDATE public.page_views SET source = original_source, bot_reason = NULL, original_source = NULL WHERE id = r.id;
  ELSE
    NEW.original_source := NEW.source;
    NEW.source := 'bot';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.page_time_follow_bot() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER page_time_follow_bot BEFORE INSERT ON public.page_time FOR EACH ROW EXECUTE FUNCTION public.page_time_follow_bot();

CREATE FUNCTION public.page_views_bot_time() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public AS $$
BEGIN
  IF NEW.source = 'bot' AND NEW.visit IS NOT NULL THEN
    UPDATE public.page_time SET original_source = source, source = 'bot' WHERE visit = NEW.visit AND source <> 'bot';
  END IF;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.page_views_bot_time() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER page_views_bot_time AFTER INSERT OR UPDATE OF source ON public.page_views FOR EACH ROW EXECUTE FUNCTION public.page_views_bot_time();

-- Records one view after the server-side check; flags bursts from one anonymous visitor.
CREATE FUNCTION public.record_page_view(_kind text, _slug text, _source text, _referrer text, _visit uuid, _visitor text, _reason text, _agent text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public AS $$
DECLARE why text := _reason; minute_n integer; pages_n integer;
BEGIN
  IF why IS NULL AND _visitor IS NOT NULL THEN
    SELECT count(*) FILTER (WHERE viewed_at > now() - interval '60 seconds'), count(DISTINCT kind || ':' || slug)
      INTO minute_n, pages_n
    FROM public.page_views WHERE visitor = _visitor AND viewed_at > now() - interval '15 minutes';
    IF minute_n + 1 >= 15 OR pages_n + 1 >= 45
       OR EXISTS (SELECT 1 FROM public.page_views WHERE visitor = _visitor AND bot_reason = 'rate_burst' AND viewed_at > now() - interval '24 hours') THEN
      why := 'rate_burst';
      UPDATE public.page_views SET original_source = source, source = 'bot', bot_reason = 'rate_burst'
      WHERE visitor = _visitor AND source <> 'bot' AND viewed_at > now() - interval '24 hours';
    END IF;
  END IF;
  INSERT INTO public.page_views (kind, slug, source, referrer, visit, visitor, bot_reason, original_source, agent)
  VALUES (_kind, _slug, CASE WHEN why IS NULL THEN _source ELSE 'bot' END, coalesce(_referrer, ''), _visit, _visitor, why,
          CASE WHEN why IS NULL THEN NULL ELSE _source END, CASE WHEN why IS NULL THEN NULL ELSE left(_agent, 300) END);
  RETURN coalesce(why, '');
END $$;
REVOKE ALL ON FUNCTION public.record_page_view(text, text, text, text, uuid, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_page_view(text, text, text, text, uuid, text, text, text) TO service_role;

-- Re-checks settled views (30+ minutes old) that arrived without a referrer.
CREATE FUNCTION public.classify_bot_views_internal() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public AS $$
DECLARE changed integer := 0; n integer;
BEGIN
  -- Nobody looked: no reading time at all.
  WITH hit AS (
    UPDATE public.page_views v SET original_source = v.source, source = 'bot', bot_reason = 'no_engagement'
    WHERE v.source IN ('unknown','direct') AND v.referrer = ''
      AND v.viewed_at < now() - interval '30 minutes' AND v.viewed_at > now() - interval '45 days'
      AND CASE WHEN v.visit IS NOT NULL
            THEN NOT EXISTS (SELECT 1 FROM public.page_time t WHERE t.visit = v.visit)
            ELSE (v.source = 'unknown' OR v.kind <> 'page') AND NOT EXISTS (
              SELECT 1 FROM public.page_time t WHERE t.kind = v.kind AND t.slug = v.slug
                AND t.recorded_at BETWEEN v.viewed_at - interval '1 minute' AND v.viewed_at + interval '30 minutes')
          END
    RETURNING 1)
  SELECT count(*) INTO n FROM hit;
  changed := changed + n;
  -- Pages were on screen but never touched, eight or more within ten minutes either side.
  WITH cand AS (
    SELECT v.id, v.viewed_at FROM public.page_views v
    WHERE v.source IN ('unknown','direct') AND v.referrer = '' AND v.visit IS NOT NULL
      AND v.viewed_at < now() - interval '30 minutes' AND v.viewed_at > now() - interval '45 days'
      AND NOT EXISTS (SELECT 1 FROM public.page_time t WHERE t.visit = v.visit AND t.interacted)
  ), dense AS (
    SELECT id, count(*) OVER (ORDER BY viewed_at RANGE BETWEEN interval '10 minutes' PRECEDING AND interval '10 minutes' FOLLOWING) AS near FROM cand
  ), hit AS (
    UPDATE public.page_views v SET original_source = v.source, source = 'bot', bot_reason = 'unengaged_burst'
    WHERE v.id IN (SELECT id FROM dense WHERE near >= 8)
    RETURNING 1)
  SELECT count(*) INTO n FROM hit;
  RETURN changed + n;
END $$;
REVOKE ALL ON FUNCTION public.classify_bot_views_internal() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.classify_bot_views_internal() TO service_role;

CREATE FUNCTION public.classify_bot_views() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public AS $$
BEGIN
  IF NOT public.is_team_admin() THEN RAISE EXCEPTION 'Not allowed'; END IF;
  RETURN public.classify_bot_views_internal();
END $$;
REVOKE ALL ON FUNCTION public.classify_bot_views() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.classify_bot_views() TO authenticated;

-- Re-evaluate every saved view now.
SELECT public.classify_bot_views_internal();