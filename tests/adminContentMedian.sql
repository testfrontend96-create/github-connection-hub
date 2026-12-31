-- Read-only regression for sample-weighted medians across visit and anonymous timing data.
WITH tv(slug,seconds,samples) AS (
  VALUES ('odd',10,1::bigint),('odd',20,1),('odd',1800,1),
         ('even',10,1),('even',20,1),('even',30,1),('even',1800,1),
         ('anonymous',10,100),('anonymous',1800,1),
         ('mixed',10,2),('mixed',40,1),('mixed',1800,1)
), hist AS (SELECT slug,seconds,sum(samples) samples FROM tv GROUP BY slug,seconds),
ranked AS (SELECT *,sum(samples) OVER(PARTITION BY slug ORDER BY seconds) c,sum(samples) OVER(PARTITION BY slug) n FROM hist),
tg AS (SELECT slug,round((min(seconds) FILTER(WHERE c>=floor((n+1)/2))+min(seconds) FILTER(WHERE c>=floor((n+2)/2)))::numeric/2)::integer median_seconds FROM ranked GROUP BY slug),
definition AS (SELECT pg_get_functiondef('public.hub_content_median_usage(text)'::regprocedure) sql)
SELECT
  (SELECT median_seconds=20 FROM tg WHERE slug='odd') long_visit_does_not_skew_median,
  (SELECT median_seconds=25 FROM tg WHERE slug='even') even_visits_use_middle_pair,
  (SELECT median_seconds=10 FROM tg WHERE slug='anonymous') anonymous_counts_are_weighted,
  (SELECT median_seconds=25 FROM tg WHERE slug='mixed') mixed_samples_share_one_median,
  (SELECT sql LIKE '%sum(samples) OVER%' AND sql LIKE '%floor((n+1)/2)%' AND sql LIKE '%floor((n+2)/2)%' AND sql NOT LIKE '%avg(%' FROM definition) installed_function_uses_weighted_median,
  (SELECT sql LIKE '%HAVING sum(t.seconds)>=5%' AND sql LIKE '%least(sum(t.seconds),1800)%' AND sql LIKE '%t.source<>''bot''%' AND sql LIKE '%d.source<>''bot''%' AND sql LIKE '%lim.today-29%' AND sql LIKE '%public.is_team_admin()%' FROM definition) eligibility_and_admin_access_preserved,
  NOT has_function_privilege('anon','public.hub_content_median_usage(text)','EXECUTE') anonymous_access_denied;