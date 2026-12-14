-- BLADI initial schema
-- Migration 001
-- Assumes a fresh Supabase project with public schema available.

create extension if not exists "pgcrypto";

-- =========================================================
-- profiles
-- =========================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text,
  last_name text,
  date_of_birth date,
  profile_completed boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================================
-- private_identities
-- =========================================================
create table if not exists public.private_identities (
  user_id uuid primary key references auth.users(id) on delete cascade,
  identity_document_type text check (identity_document_type in ('national_id','passport','drivers_license')),
  identity_document_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================================
-- user_roles
-- =========================================================
create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('citizen','municipal')),
  created_at timestamptz not null default now()
);

-- =========================================================
-- news_posts
-- =========================================================
create table if not exists public.news_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text,
  description text not null,
  affected_area text,
  starts_at timestamptz,
  ends_at timestamptz,
  published_at timestamptz not null default now(),
  expires_at timestamptz not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists news_posts_feed_idx
  on public.news_posts (published_at desc, expires_at);

-- =========================================================
-- news_reactions
-- =========================================================
create table if not exists public.news_reactions (
  id uuid primary key default gen_random_uuid(),
  news_post_id uuid not null references public.news_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reaction_type text not null check (reaction_type in ('like','dislike')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (news_post_id, user_id)
);

-- =========================================================
-- reports
-- =========================================================
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  description text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  status text not null default 'pending' check (status in ('pending','resolved','rejected')),
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists reports_user_idx on public.reports (user_id, submitted_at desc);

-- =========================================================
-- report_photos
-- =========================================================
create table if not exists public.report_photos (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  storage_path text not null,
  created_at timestamptz not null default now()
);
create index if not exists report_photos_report_idx on public.report_photos (report_id);

-- =========================================================
-- job_offers
-- =========================================================
create table if not exists public.job_offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  workplace text,
  description text not null,
  responsibilities text,
  qualifications text,
  required_documents text,
  application_instructions text,
  deadline timestamptz,
  max_enrollments int not null check (max_enrollments > 0),
  published_at timestamptz not null default now(),
  expires_at timestamptz not null,
  capacity_reached_at timestamptz,
  status text not null default 'open' check (status in ('draft','open','closed','expired')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists job_offers_feed_idx
  on public.job_offers (published_at desc, expires_at);

-- =========================================================
-- job_enrollments
-- =========================================================
create table if not exists public.job_enrollments (
  id uuid primary key default gen_random_uuid(),
  job_offer_id uuid not null references public.job_offers(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  phone_number text not null,
  status text not null default 'enrolled' check (status in ('enrolled','withdrawn')),
  enrolled_at timestamptz not null default now(),
  unique (job_offer_id, user_id)
);
create index if not exists job_enrollments_offer_idx on public.job_enrollments (job_offer_id);

-- =========================================================
-- updated_at triggers
-- =========================================================
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

do $$
declare
  t text;
begin
  for t in
    select unnest(array[
      'profiles','private_identities','news_posts','news_reactions','reports','job_offers'
    ])
  loop
    execute format(
      'drop trigger if exists trg_%1$s_touch on public.%1$s;
       create trigger trg_%1$s_touch before update on public.%1$s
       for each row execute function public.touch_updated_at();', t
    );
  end loop;
end $$;

-- =========================================================
-- auto-create profile on signup
-- =========================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id)
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'citizen')
  on conflict (user_id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================================
-- recompute profile_completed (trigger)
-- =========================================================
create or replace function public.refresh_profile_completed(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  p public.profiles;
  i public.private_identities;
begin
  select * into p from public.profiles where id = p_user;
  select * into i from public.private_identities where user_id = p_user;
  update public.profiles
    set profile_completed = (
      p.first_name is not null and length(trim(p.first_name)) > 0
      and p.last_name is not null and length(trim(p.last_name)) > 0
      and p.date_of_birth is not null
      and i.identity_document_type is not null
      and i.identity_document_number is not null
      and length(trim(i.identity_document_number)) > 0
    )
  where id = p_user;
end $$;

create or replace function public.trg_profiles_refresh_completed()
returns trigger language plpgsql as $$
begin
  perform public.refresh_profile_completed(new.id);
  return new;
end $$;

drop trigger if exists trg_profiles_completed on public.profiles;
create trigger trg_profiles_completed
  after insert or update of first_name, last_name, date_of_birth
  on public.profiles
  for each row execute function public.trg_profiles_refresh_completed();

create or replace function public.trg_identities_refresh_completed()
returns trigger language plpgsql as $$
begin
  perform public.refresh_profile_completed(new.user_id);
  return new;
end $$;

drop trigger if exists trg_identities_completed on public.private_identities;
create trigger trg_identities_completed
  after insert or update of identity_document_type, identity_document_number
  on public.private_identities
  for each row execute function public.trg_identities_refresh_completed();

-- RPC wrapper used by client after saving.
create or replace function public.recompute_profile_completed()
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.refresh_profile_completed(auth.uid());
end $$;

-- =========================================================
-- create_report_with_photos RPC
-- =========================================================
create or replace function public.create_report_with_photos(
  p_description text,
  p_latitude double precision,
  p_longitude double precision,
  p_storage_paths text[]
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_report_id uuid;
  v_path text;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  -- Enforce profile completion at the DB level.
  if not exists (
    select 1 from public.profiles where id = v_uid and profile_completed = true
  ) then
    raise exception 'Profile incomplete — complete your profile before submitting a report.';
  end if;

  -- Enforce minimum 2 photos.
  if p_storage_paths is null or array_length(p_storage_paths, 1) is null or array_length(p_storage_paths, 1) < 2 then
    raise exception 'At least 2 photos are required';
  end if;

  -- Reject description shorter than 10 chars.
  if p_description is null or length(trim(p_description)) < 10 then
    raise exception 'Description too short';
  end if;

  insert into public.reports (user_id, description, latitude, longitude)
  values (v_uid, trim(p_description), p_latitude, p_longitude)
  returning id into v_report_id;

  foreach v_path in array p_storage_paths loop
    insert into public.report_photos (report_id, storage_path) values (v_report_id, v_path);
  end loop;

  return v_report_id;
end $$;

-- =========================================================
-- enroll_in_job RPC (atomic capacity enforcement)
-- =========================================================
create or replace function public.enroll_in_job(
  p_job_id uuid,
  p_phone text
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_offer public.job_offers;
  v_count int;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'reason', 'unauthenticated');
  end if;

  -- Lock the offer row to serialize concurrent enrollment attempts.
  select * into v_offer from public.job_offers where id = p_job_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'expired');
  end if;

  if v_offer.published_at > now() then
    return jsonb_build_object('ok', false, 'reason', 'closed');
  end if;
  if v_offer.expires_at < now() then
    return jsonb_build_object('ok', false, 'reason', 'expired');
  end if;
  if v_offer.deadline is not null and v_offer.deadline < now() then
    return jsonb_build_object('ok', false, 'reason', 'closed');
  end if;
  if v_offer.capacity_reached_at is not null then
    return jsonb_build_object('ok', false, 'reason', 'capacity');
  end if;

  -- Duplicate check.
  if exists (
    select 1 from public.job_enrollments
    where job_offer_id = p_job_id and user_id = v_uid
  ) then
    return jsonb_build_object('ok', false, 'reason', 'duplicate');
  end if;

  select count(*) into v_count from public.job_enrollments where job_offer_id = p_job_id;
  if v_count >= v_offer.max_enrollments then
    update public.job_offers set capacity_reached_at = now() where id = p_job_id;
    return jsonb_build_object('ok', false, 'reason', 'capacity');
  end if;

  insert into public.job_enrollments (job_offer_id, user_id, phone_number)
  values (p_job_id, v_uid, p_phone);

  if v_count + 1 >= v_offer.max_enrollments then
    update public.job_offers set capacity_reached_at = now() where id = p_job_id;
  end if;

  return jsonb_build_object('ok', true);
end $$;

-- =========================================================
-- request_account_deletion RPC
-- =========================================================
create or replace function public.request_account_deletion()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'reason', 'unauthenticated');
  end if;

  update public.profiles
    set first_name = 'Deleted',
        last_name = 'User',
        date_of_birth = null,
        profile_completed = false,
        deleted_at = now()
    where id = v_uid;

  update public.private_identities
    set identity_document_type = null,
        identity_document_number = null
    where user_id = v_uid;

  return jsonb_build_object('ok', true);
end $$;

-- =========================================================
-- RLS
-- =========================================================
alter table public.profiles          enable row level security;
alter table public.private_identities enable row level security;
alter table public.user_roles        enable row level security;
alter table public.news_posts        enable row level security;
alter table public.news_reactions    enable row level security;
alter table public.reports           enable row level security;
alter table public.report_photos     enable row level security;
alter table public.job_offers        enable row level security;
alter table public.job_enrollments   enable row level security;

-- helper: is caller municipal?
create or replace function public.is_municipal()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = 'municipal'
  );
$$;

-- ---- profiles ----
drop policy if exists profiles_read_own on public.profiles;
create policy profiles_read_own on public.profiles
  for select using (auth.uid() = id or public.is_municipal());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert with check (auth.uid() = id);

-- ---- private_identities ----
drop policy if exists identities_read_own on public.private_identities;
create policy identities_read_own on public.private_identities
  for select using (auth.uid() = user_id or public.is_municipal());

drop policy if exists identities_write_own on public.private_identities;
create policy identities_write_own on public.private_identities
  for insert with check (auth.uid() = user_id);

drop policy if exists identities_update_own on public.private_identities;
create policy identities_update_own on public.private_identities
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---- user_roles ----
drop policy if exists roles_read_own on public.user_roles;
create policy roles_read_own on public.user_roles
  for select using (auth.uid() = user_id or public.is_municipal());
-- No insert/update/delete policy: role changes only via trusted admin (SQL editor).

-- ---- news_posts ----
drop policy if exists news_read_active on public.news_posts;
create policy news_read_active on public.news_posts
  for select using (expires_at > now() or public.is_municipal());
-- No insert/update/delete policy yet — municipal module will add.

-- ---- news_reactions ----
drop policy if exists reactions_read_all on public.news_reactions;
create policy reactions_read_all on public.news_reactions
  for select using (true);

drop policy if exists reactions_write_own on public.news_reactions;
create policy reactions_write_own on public.news_reactions
  for insert with check (auth.uid() = user_id);

drop policy if exists reactions_update_own on public.news_reactions;
create policy reactions_update_own on public.news_reactions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists reactions_delete_own on public.news_reactions;
create policy reactions_delete_own on public.news_reactions
  for delete using (auth.uid() = user_id);

-- ---- reports ----
drop policy if exists reports_read_own on public.reports;
create policy reports_read_own on public.reports
  for select using (auth.uid() = user_id or public.is_municipal());

-- ---- report_photos ----
drop policy if exists photos_read_own on public.report_photos;
create policy photos_read_own on public.report_photos
  for select using (
    exists (
      select 1 from public.reports r
      where r.id = report_id and (r.user_id = auth.uid() or public.is_municipal())
    )
  );

-- ---- job_offers ----
drop policy if exists jobs_read_active on public.job_offers;
create policy jobs_read_active on public.job_offers
  for select using (
    public.is_municipal()
    or (
      published_at <= now()
      and expires_at > now()
      and (capacity_reached_at is null or capacity_reached_at + interval '24 hours' > now())
    )
  );

-- ---- job_enrollments ----
drop policy if exists enrollments_read_own on public.job_enrollments;
create policy enrollments_read_own on public.job_enrollments
  for select using (auth.uid() = user_id or public.is_municipal());

-- =========================================================
-- Storage bucket: report-photos (private)
-- Note: buckets are created via the Supabase dashboard or an admin call.
-- The storage policies below assume the bucket already exists.
-- =========================================================
-- RLS policies for storage.objects:
drop policy if exists "report photos: owner read" on storage.objects;
create policy "report photos: owner read" on storage.objects
  for select using (
    bucket_id = 'report-photos'
    and (split_part(name, '/', 1) = auth.uid()::text or public.is_municipal())
  );

drop policy if exists "report photos: owner insert" on storage.objects;
create policy "report photos: owner insert" on storage.objects
  for insert with check (
    bucket_id = 'report-photos'
    and split_part(name, '/', 1) = auth.uid()::text
  );

drop policy if exists "report photos: owner delete" on storage.objects;
create policy "report photos: owner delete" on storage.objects
  for delete using (
    bucket_id = 'report-photos'
    and split_part(name, '/', 1) = auth.uid()::text
  );
