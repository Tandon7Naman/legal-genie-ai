DROP POLICY IF EXISTS "Anyone can submit contact form" ON public.contact_submissions;
CREATE POLICY "Anyone can submit contact form"
  ON public.contact_submissions
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    btrim(name) <> ''
    AND char_length(name) <= 120
    AND char_length(email) <= 254
    AND email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    AND (phone IS NULL OR char_length(phone) <= 40)
    AND (case_type IS NULL OR char_length(case_type) <= 64)
    AND (message IS NULL OR char_length(message) <= 5000)
  );