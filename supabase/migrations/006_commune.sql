-- Migration 006 — add commune to news_posts and reports.

alter table public.news_posts
  add column if not exists commune text;

alter table public.reports
  add column if not exists commune text;

-- Backfill the seeded posts with their real commune (Béjaïa for all three).
update public.news_posts
set commune = 'Béjaïa'
where commune is null
  and title like '[SEED]%';

-- Create a check constraint that limits commune to a value or null.
-- We do not restrict to an enum here; the app validates the list.