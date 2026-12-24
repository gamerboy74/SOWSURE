-- The admin slider page now uses the signed-in user's session instead of the
-- service role key, so admins need explicit access. Everyone can still read slides.
ALTER TABLE slides ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view slides" ON slides;
CREATE POLICY "Public can view slides" ON slides
  FOR SELECT TO public USING (true);

DROP POLICY IF EXISTS "Admins can manage slides" ON slides;
CREATE POLICY "Admins can manage slides" ON slides
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can manage slider images" ON storage.objects;
CREATE POLICY "Admins can manage slider images" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'slider-images' AND EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid()))
  WITH CHECK (bucket_id = 'slider-images' AND EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid()));
