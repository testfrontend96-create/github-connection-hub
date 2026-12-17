CREATE TABLE public.site_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  captured_at timestamptz NOT NULL DEFAULT now(),
  range_start date NOT NULL,
  range_end date NOT NULL,
  data jsonb NOT NULL
);
CREATE INDEX site_stats_captured_at_idx ON public.site_stats (captured_at DESC);
GRANT SELECT ON public.site_stats TO authenticated;
GRANT ALL ON public.site_stats TO service_role;
ALTER TABLE public.site_stats ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Team admins read site statistics" ON public.site_stats FOR SELECT TO authenticated USING (public.is_team_admin());

INSERT INTO public.site_stats (captured_at, range_start, range_end, data) VALUES (
  '2026-12-17T19:25:00Z', '2026-11-18', '2026-12-17',
  '{"totals":{"visits":1231,"pageviews":2209,"pagesPerVisit":1.79,"visitSeconds":58,"bounceRate":25},
    "days":[["2026-11-18",0,0],["2026-11-19",0,0],["2026-11-20",0,0],["2026-11-21",0,0],["2026-11-22",0,0],["2026-11-23",0,0],["2026-11-24",0,0],["2026-11-25",0,0],["2026-11-26",0,0],["2026-11-27",0,0],["2026-11-28",0,0],["2026-11-29",0,0],["2026-11-30",0,0],["2026-12-01",0,0],["2026-12-02",34,204],["2026-12-03",12,135],["2026-12-04",16,109],["2026-12-05",7,32],["2026-12-06",4,9],["2026-12-07",16,49],["2026-12-08",11,16],["2026-12-09",12,83],["2026-12-10",6,52],["2026-12-11",46,112],["2026-12-12",8,19],["2026-12-13",6,10],["2026-12-14",42,157],["2026-12-15",85,180],["2026-12-16",885,982],["2026-12-17",41,60]],
    "pages":[["/",137],["/blog",79],["/podcast",68],["/knowledge-base",66],["/hub",60],["/biohackers",39],["/admin",35],["/hub/blog",32],["/hub/podcast",32],["/hub/admin",28]],
    "sources":[["Direct",1176],["biohackers.world",36],["accounts.google.com",8],["edeb4055-bhw-hub-edge-worker.biohackers-world-inc.workers.dev",5]],
    "devices":[["desktop",1182],["mobile",43]],
    "countries":[["US",590],["SG",455],["DE",86],["FR",34],["UA",25],["GB",18],["GE",6],["IN",3],["ES",2],["BR",1]]}'::jsonb
);