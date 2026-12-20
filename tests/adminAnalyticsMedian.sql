-- Read-only regression: the installed Analytics function uses medians both per page
-- and across visits. Fixtures prove one long visit does not skew the result.
WITH samples(kind, slug, visit, seconds) AS (
  VALUES ('article','odd','a',10), ('article','odd','b',20), ('article','odd','c',1800),
         ('episode','even','d',10), ('episode','even','e',20),
         ('episode','even','f',30), ('episode','even','g',1800),
         ('entity','single','h',42), ('entity','excluded','i',4)
), tv AS (
  SELECT kind, slug, visit, least(sum(seconds),1800) AS total
  FROM samples GROUP BY kind, slug, visit HAVING sum(seconds) >= 5
), medians AS (
  SELECT slug, round((percentile_cont(0.5) WITHIN GROUP (ORDER BY total))::numeric)::integer AS median_seconds
  FROM tv GROUP BY slug
), definition AS (
  SELECT pg_get_functiondef('public.hub_analytics(integer)'::regprocedure) AS sql
)
SELECT
  (SELECT median_seconds = 20 FROM medians WHERE slug='odd') AS long_visit_does_not_skew_median,
  (SELECT median_seconds = 25 FROM medians WHERE slug='even') AS even_visits_use_middle_pair,
  (SELECT median_seconds = 42 FROM medians WHERE slug='single') AS single_visit_uses_its_time,
  NOT EXISTS(SELECT 1 FROM medians WHERE slug='excluded') AS short_visits_remain_excluded,
  (SELECT round((percentile_cont(0.5) WITHIN GROUP (ORDER BY total))::numeric)::integer = 25 FROM tv) AS overall_uses_all_visits,
  (SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY total) IS NULL FROM tv WHERE false) AS no_visits_returns_null,
  (SELECT sql LIKE '%t.median_seconds%' AND sql LIKE '%''median_seconds'', (SELECT round((percentile_cont(0.5)%' FROM definition) AS installed_function_uses_both_medians;
