-- BLADI migration 002 — news cover photos.
-- Adds cover_photo_path to news_posts, and creates a private news-photos
-- storage bucket with read-for-authenticated / write-for-municipal policies.

-- 1. Add column (idempotent)
alter table public.news_posts
  add column if not exists cover_photo_path text;

-- 2. Storage bucket must be created from the dashboard (Private, e.g. 5 MB,
--    allowed MIME types image/jpeg,image/png,image/webp).
--    The policies below assume a bucket named 'news-photos' exists.

-- 3. RLS policies on storage.objects for news photos.
drop policy if exists "news photos: authenticated read" on storage.objects;
create policy "news photos: authenticated read" on storage.objects
  for select using (
    bucket_id = 'news-photos'
    and auth.uid() is not null
  );

drop policy if exists "news photos: municipal insert" on storage.objects;
create policy "news photos: municipal insert" on storage.objects
  for insert with check (
    bucket_id = 'news-photos'
    and public.is_municipal()
  );

drop policy if exists "news photos: municipal update" on storage.objects;
create policy "news photos: municipal update" on storage.objects
  for update using (
    bucket_id = 'news-photos'
    and public.is_municipal()
  ) with check (
    bucket_id = 'news-photos'
    and public.is_municipal()
  );

drop policy if exists "news photos: municipal delete" on storage.objects;
create policy "news photos: municipal delete" on storage.objects
  for delete using (
    bucket_id = 'news-photos'
    and public.is_municipal()
  );

-- 4. Ensure the news_posts RLS still allows citizens to read active posts
--    (already exists from migration 001, no change needed).