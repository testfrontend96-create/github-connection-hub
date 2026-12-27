REVOKE ALL ON public.basic_page_durations FROM anon;
REVOKE INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER ON public.basic_page_durations FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.hub_traffic_stats(integer,text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.hub_content_usage(text) FROM anon;