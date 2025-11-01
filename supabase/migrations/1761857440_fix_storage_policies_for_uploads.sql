-- Migration: fix_storage_policies_for_uploads
-- Created at: 1761857440


-- Allow anyone to SELECT (read) objects from photobook-images bucket
CREATE POLICY "Public read access for photobook-images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'photobook-images');

-- Allow anyone to INSERT (upload) objects to photobook-images bucket
CREATE POLICY "Public upload access for photobook-images"
ON storage.objects FOR INSERT
TO public
WITH CHECK (bucket_id = 'photobook-images');

-- Allow anyone to UPDATE objects in photobook-images bucket
CREATE POLICY "Public update access for photobook-images"
ON storage.objects FOR UPDATE
TO public
USING (bucket_id = 'photobook-images')
WITH CHECK (bucket_id = 'photobook-images');

-- Allow anyone to DELETE objects from photobook-images bucket
CREATE POLICY "Public delete access for photobook-images"
ON storage.objects FOR DELETE
TO public
USING (bucket_id = 'photobook-images');
;