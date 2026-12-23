ALTER TABLE public.page_views DROP CONSTRAINT page_views_source_check;
ALTER TABLE public.page_views ADD CONSTRAINT page_views_source_check CHECK (source IN ('unknown','direct','search','internal','social','referral','campaign','bot'));

UPDATE public.page_views
SET source = 'bot'
WHERE kind = 'episode'
  AND source = 'unknown'
  AND referrer = ''
  AND viewed_at >= '2026-12-23 10:30:00+00'
  AND viewed_at < '2026-12-23 11:34:00+00';

COMMENT ON COLUMN public.page_views.source IS 'Page-arrival source; bot identifies automated visits, which intentionally have no active-time records.';