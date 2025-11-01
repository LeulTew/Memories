-- Migration: enable_rls_and_policies
-- Created at: 1761837111

-- Enable RLS on albums table
ALTER TABLE albums ENABLE ROW LEVEL SECURITY;

-- Public read access for albums
CREATE POLICY "Allow public read access" ON albums
  FOR SELECT USING (true);

-- Allow insert via edge function
CREATE POLICY "Allow insert via edge function" ON albums
  FOR INSERT
  WITH CHECK (
    auth.role() = 'anon'
    OR auth.role() = 'service_role'
  );

-- Enable RLS on images table
ALTER TABLE images ENABLE ROW LEVEL SECURITY;

-- Public read access for images
CREATE POLICY "Allow public read access" ON images
  FOR SELECT USING (true);

-- Allow insert via edge function
CREATE POLICY "Allow insert via edge function" ON images
  FOR INSERT
  WITH CHECK (
    auth.role() = 'anon'
    OR auth.role() = 'service_role'
  );;