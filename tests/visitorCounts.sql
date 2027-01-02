-- Read-only regression: one browser crossing pages, sections and days counts once overall.
WITH membership(day,token,section,source) AS (VALUES
 (CURRENT_DATE,'a','hub','direct'),(CURRENT_DATE,'a','article','internal'),
 (CURRENT_DATE-1,'a','article','direct'),(CURRENT_DATE,'b','article','search'),
 (CURRENT_DATE,'c','page','bot'),(CURRENT_DATE-10,'d','article','direct')),
filtered AS (SELECT * FROM membership WHERE day>=CURRENT_DATE-2 AND source<>'bot')
SELECT count(DISTINCT token)=2 AS distinct_period,
 count(DISTINCT token) FILTER(WHERE section='article')=2 AS section_count,
 count(DISTINCT token) FILTER(WHERE source='direct')=1 AS source_count,
 count(DISTINCT token) FILTER(WHERE section='hub')=1 AS hub_count FROM filtered;
