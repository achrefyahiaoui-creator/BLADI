-- BLADI migration 003 — multi-photo news posts.
-- Supersedes migration 002's single cover_photo_path column with a proper
-- news_post_photos table supporting a cover photo + carousel.

-- 1. Remove the unused single-cover column from migration 002 (if present).
alter table public.news_posts
  drop column if exists cover_photo_path;

-- 2. Photos table.
create table if not exists public.news_post_photos (
  id uuid primary key default gen_random_uuid(),
  news_post_id uuid not null references public.news_posts(id) on delete cascade,
  storage_path text not null,
  position int not null check (position >= 0),
  created_at timestamptz not null default now(),
  unique (news_post_id, position)
);
create index if not exists news_post_photos_post_idx
  on public.news_post_photos (news_post_id, position);

-- 3. RLS.
alter table public.news_post_photos enable row level security;

drop policy if exists "news photos read active" on public.news_post_photos;
create policy "news photos read active" on public.news_post_photos
  for select using (
    exists (
      select 1 from public.news_posts p
      where p.id = news_post_id
        and (p.expires_at > now() or public.is_municipal())
    )
  );

drop policy if exists "news photos municipal write" on public.news_post_photos;
create policy "news photos municipal write" on public.news_post_photos
  for all using (public.is_municipal())
  with check (public.is_municipal());

-- 4. Convenience view: one row per post with its cover path.
create or replace view public.news_posts_with_cover as
select
  p.*,
  (
    select ph.storage_path
    from public.news_post_photos ph
    where ph.news_post_id = p.id
    order by ph.position asc
    limit 1
  ) as cover_photo_path,
  (
    select count(*)::int
    from public.news_post_photos ph
    where ph.news_post_id = p.id
  ) as photo_count
from public.news_posts p;