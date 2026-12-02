CREATE TABLE public.site_content (
  key text PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_content TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_content TO authenticated;
GRANT ALL ON public.site_content TO service_role;
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read site content" ON public.site_content FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins insert site content" ON public.site_content FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update site content" ON public.site_content FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete site content" ON public.site_content FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins read member photos" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'anh-thanh-vien' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins upload member photos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'anh-thanh-vien' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update member photos" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'anh-thanh-vien' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete member photos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'anh-thanh-vien' AND public.has_role(auth.uid(), 'admin'));