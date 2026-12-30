DROP POLICY IF EXISTS "Anyone submits" ON public.submissions;
CREATE POLICY "Anyone submits" ON public.submissions
FOR INSERT TO anon, authenticated
WITH CHECK (
  done = false
  AND (
    kind <> 'newsletter'
    OR (
      length(data->>'email') <= 255
      AND (data->>'email') ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
      AND lower(split_part(data->>'email', '@', 2)) !~ '(^|\.)(example\.(com|org|net)|example|test|invalid|localhost)$'
    )
  )
);