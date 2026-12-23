-- Read-only regression for the bot re-evaluation and the upgraded tracking rules.
SELECT
  (SELECT count(*) = 0 FROM public.page_views WHERE source = 'bot' AND bot_reason IS NULL) AS every_bot_has_a_reason,
  (SELECT count(*) = 0 FROM public.page_views WHERE source <> 'bot' AND bot_reason IS NOT NULL) AS no_reason_on_people,
  (SELECT count(*) = 0 FROM public.page_views WHERE bot_reason IN ('crawl_burst','no_engagement','rate_burst','unengaged_burst') AND original_source IS NULL) AS reclassified_views_keep_their_source,
  (SELECT count(*) = 126 FROM public.page_views WHERE bot_reason = 'crawl_burst' AND kind = 'episode'
     AND viewed_at >= '2026-12-21 07:40:00+00' AND viewed_at < '2026-12-21 08:00:00+00') AS dec_20_night_crawl_is_bots,
  (SELECT count(*) = 18 FROM public.page_views WHERE bot_reason = 'crawl_burst'
     AND viewed_at >= '2026-12-20 16:54:00+00' AND viewed_at < '2026-12-20 16:54:11+00') AS dec_20_ten_second_burst_is_bots,
  (SELECT count(*) = 0 FROM public.page_views WHERE source IN ('internal','referral','search','social','campaign') AND original_source IS NOT NULL) AS referred_visits_untouched,
  (SELECT count(*) > 0 FROM public.page_views WHERE source = 'unknown') AS unknown_with_reading_time_stays_unknown,
  NOT has_function_privilege('anon', 'public.classify_bot_views()', 'EXECUTE')
    AND NOT has_function_privilege('anon', 'public.record_page_view(text,text,text,text,uuid,text,text,text)', 'EXECUTE')
    AND NOT has_function_privilege('authenticated', 'public.record_page_view(text,text,text,text,uuid,text,text,text)', 'EXECUTE')
    AND NOT has_function_privilege('authenticated', 'public.classify_bot_views_internal()', 'EXECUTE') AS checks_are_not_public,
  NOT has_column_privilege('anon', 'public.page_views', 'bot_reason', 'INSERT')
    AND NOT has_column_privilege('anon', 'public.page_views', 'visitor', 'INSERT')
    AND has_column_privilege('anon', 'public.page_views', 'slug', 'INSERT')
    AND has_column_privilege('anon', 'public.page_time', 'interacted', 'INSERT')
    AND NOT has_column_privilege('anon', 'public.page_time', 'original_source', 'INSERT') AS visitors_cannot_set_bot_fields;
