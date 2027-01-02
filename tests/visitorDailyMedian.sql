-- Daily counts deduplicate across sections and sources, exclude unrecorded days, and obey filters.
WITH membership(day,token,section,source) AS (VALUES
 ('2027-01-01'::date,'a','hub','direct'),('2027-01-01'::date,'a','article','internal'),
 ('2027-01-01'::date,'b','article','direct'),
 ('2027-01-02'::date,'a','article','direct'),('2027-01-02'::date,'b','article','direct'),
 ('2027-01-02'::date,'c','episode','search'),('2027-01-02'::date,'bot','article','bot'),
 ('2026-12-01'::date,'old','article','direct')),
filtered AS (SELECT * FROM membership WHERE day BETWEEN '2027-01-01' AND '2027-01-02' AND source<>'bot'),
daily AS (SELECT day,count(DISTINCT token) visitors FROM filtered GROUP BY day),
article_daily AS (SELECT day,count(DISTINCT token) visitors FROM filtered WHERE section='article' GROUP BY day),
internal_daily AS (SELECT day,count(DISTINCT token) visitors FROM filtered WHERE source='internal' GROUP BY day)
SELECT (SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY visitors) FROM daily)=2.5 AS median_daily,
 (SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY visitors) FROM article_daily)=2 AS section_median,
 (SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY visitors) FROM internal_daily)=1 AS source_median,
 (SELECT count(DISTINCT token) FROM filtered)=3 AS unique_period;
