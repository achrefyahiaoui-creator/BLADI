# BLADI — Béjaïa Municipality Citizen Services (Prototype)

A student prototype connecting citizens of Béjaïa with their municipality.
Built with React + Vite, backed by Supabase (PostgreSQL, Auth, Storage).

## What works

- News — municipal announcements with multi-photo carousel. Publicly readable.
- Jobs — municipal job offers. Publicly readable; enrollment requires an account and a phone number saved in the profile.
- Reports — citizens submit reports with description, GPS, and at least 2 photos. Requires sign-in and a completed profile. Reports are private per user.
- Profile — name, surname, date of birth, phone, avatar, identity document (type, number, photo). Identity is stored privately.
- Municipal shell — protected admin shell. Management modules intentionally empty in this phase.
- Public browsing — anyone can read News and Jobs. Reports tab is visible but locked behind a sign-in gate.

## Setup

1. Install dependencies:
   npm install
2. Create .env.local with:
   VITE_SUPABASE_URL=https://<project>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon JWT or publishable key>
   Do not commit .env.local. Never put the service-role key in a VITE_ variable.
3. Run migrations in the Supabase SQL Editor, in order:
   - supabase/migrations/001_init.sql
   - supabase/migrations/002_news_photos.sql
   - supabase/migrations/003_news_post_photos.sql
   - supabase/migrations/004_profile_media.sql
   - supabase/migrations/005_phone_and_enrollment.sql
4. Create four private Storage buckets in the dashboard (all Private):
   - report-photos (5 MB, image/jpeg,image/png,image/webp)
   - news-photos   (5 MB, image/jpeg,image/png,image/webp)
   - avatars       (5 MB, image/jpeg,image/png,image/webp)
   - identity-docs (5 MB, image/jpeg,image/png)
5. Seed data:
   - Run supabase/seed.sql for sample news posts and job offers.
   - Optional: upload a photo to the news-photos bucket and attach it with:
     insert into public.news_post_photos (news_post_id, storage_path, position)
     select id, '<path-in-bucket>', 0 from public.news_posts where title like '[SEED]%' limit 1;
6. Promote a municipal account (run in SQL Editor):
   insert into public.user_roles (user_id, role)
   select id, 'municipal' from auth.users where email = '<email>'
   on conflict (user_id) do update set role = 'municipal';
7. Run the app:
   npm run dev

## Documented deviations from the original brief

- Profile is not in the bottom navigation. It is reached via the top-right avatar → Profile. The bottom nav has three destinations (News, Jobs, Reports) instead of four.
- Anonymous browsing. Anyone can read News and Jobs without signing in. Reports and Profile still require a session.
- Enrollment phone comes from profiles.phone_number (set once in the profile), not a per-enrollment double-entry form.
- Account deletion is anonymization, not hard delete. Reports, enrollments and reactions are retained for municipal records. Full purge of auth.users is out of scope for this milestone.
- Identity document upload is image-only (JPEG/PNG). The UI warns against uploading real identity documents — use fictional test data.

## Security

- RLS enabled on all application tables.
- Private data (reports, private_identities, job_enrollments, identity-docs) readable only by the owner or a municipal role.
- Storage buckets are private. Avatars, ID photos and report photos are served via short-lived signed URLs.
- Enrollment capacity is enforced atomically by the enroll_in_job RPC (SELECT ... FOR UPDATE).
- Report creation is atomic via create_report_with_photos, which enforces profile completion and a minimum of two photos.
- Municipal role changes only via SQL; no client-side path can grant the role.

## Test plan

- Unauthenticated: app opens on News. Read a post → dialog opens. React → redirected to sign-in. Jobs readable; enroll → sign-in. Reports → blurred gate + sign-in card.
- Authenticated: sign up → complete profile (name, DOB, phone, identity doc + photo) → submit a report with 2 photos and GPS → enroll in a job offer using the phone saved in the profile.
- RLS checks with two accounts:
  - Citizen A cannot see Citizen B reports.
  - Citizen A cannot read private_identities of B.
  - Citizens cannot read job_enrollments of others.
  - Citizens cannot insert into user_roles.
- Expiration: create a news post with expires_at in the past → does not appear in the feed.

## Remaining (out of scope for this milestone)

- Municipal management modules (publish news, review reports, create job offers, view enrollments).
- Full purge of auth.users after account deletion.
- Push/email notifications.

## License

Student project. Not an official municipal service.