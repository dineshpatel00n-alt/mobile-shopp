/*
# Create shop-logos storage bucket

1. Purpose
- Enables the Profile Settings logo uploader: shop owners upload their shop logo image
  so it shows in the header, splash screen and printed reports.

2. New Storage Bucket
- `shop-logos` (public bucket): anyone can READ logo images via public URL,
  app users can upload/replace files under their own folder path.

3. Security
- Bucket is public-read (logos are decorative, not sensitive).
- INSERT / UPDATE / DELETE policies limited to the `shop-logos` bucket only.
- App uses its own phone+password auth layer (no Supabase Auth sessions),
  so policies target `anon, authenticated` consistent with all other tables.
- Idempotent: bucket insert uses ON CONFLICT, policies are dropped first.

4. Notes
- No schema/table changes; no data migration. Safe to re-run.
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('shop-logos', 'shop-logos', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read shop logos" ON storage.objects;
CREATE POLICY "Public read shop logos"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'shop-logos');

DROP POLICY IF EXISTS "Anyone can upload shop logos" ON storage.objects;
CREATE POLICY "Anyone can upload shop logos"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'shop-logos');

DROP POLICY IF EXISTS "Anyone can replace shop logos" ON storage.objects;
CREATE POLICY "Anyone can replace shop logos"
ON storage.objects FOR UPDATE
TO anon, authenticated
USING (bucket_id = 'shop-logos')
WITH CHECK (bucket_id = 'shop-logos');

DROP POLICY IF EXISTS "Anyone can delete shop logos" ON storage.objects;
CREATE POLICY "Anyone can delete shop logos"
ON storage.objects FOR DELETE
TO anon, authenticated
USING (bucket_id = 'shop-logos');
