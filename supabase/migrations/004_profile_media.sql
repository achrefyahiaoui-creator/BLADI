-- BLADI migration 004 — profile media (avatar + identity doc photo).

-- 1. Avatar on profiles.
alter table public.profiles
  add column if not exists avatar_path text;

-- 2. Identity document photo on private_identities.
alter table public.private_identities
  add column if not exists identity_document_photo_path text;

-- 3. Recompute profile_completed: now requires identity photo path too.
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
      and i.identity_document_photo_path is not null
    )
  where id = p_user;
end $$;

-- 4. Trigger to recompute when identity photo path changes.
create or replace function public.trg_identities_refresh_completed()
returns trigger language plpgsql as $$
begin
  perform public.refresh_profile_completed(new.user_id);
  return new;
end $$;

drop trigger if exists trg_identities_completed on public.private_identities;
create trigger trg_identities_completed
  after insert or update of
    identity_document_type,
    identity_document_number,
    identity_document_photo_path
  on public.private_identities
  for each row execute function public.trg_identities_refresh_completed();

-- 5. Storage policies — avatars bucket (private, owner only paths).
drop policy if exists "avatars: authenticated read" on storage.objects;
create policy "avatars: authenticated read" on storage.objects
  for select using (
    bucket_id = 'avatars' and auth.uid() is not null
  );

drop policy if exists "avatars: owner insert" on storage.objects;
create policy "avatars: owner insert" on storage.objects
  for insert with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars: owner update" on storage.objects;
create policy "avatars: owner update" on storage.objects
  for update using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  ) with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars: owner delete" on storage.objects;
create policy "avatars: owner delete" on storage.objects
  for delete using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 6. Storage policies — identity-docs bucket (private, owner only paths).
drop policy if exists "identity: owner read" on storage.objects;
create policy "identity: owner read" on storage.objects
  for select using (
    bucket_id = 'identity-docs'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_municipal()
    )
  );

drop policy if exists "identity: owner insert" on storage.objects;
create policy "identity: owner insert" on storage.objects
  for insert with check (
    bucket_id = 'identity-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "identity: owner update" on storage.objects;
create policy "identity: owner update" on storage.objects
  for update using (
    bucket_id = 'identity-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  ) with check (
    bucket_id = 'identity-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "identity: owner delete" on storage.objects;
create policy "identity: owner delete" on storage.objects
  for delete using (
    bucket_id = 'identity-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );