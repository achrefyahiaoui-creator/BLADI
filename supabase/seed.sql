-- BLADI seed data — fictional, for development/testing only.
-- Run AFTER 001_init.sql.
-- Requires at least one municipal account and one citizen account to exist.
-- Adjust the emails below to your actual test account emails, or run without
-- created_by (null) — inserts will still succeed.

-- Clean previous seeds to make the script idempotent on repeated runs.
delete from public.news_reactions where news_post_id in (
  select id from public.news_posts where title like '[SEED]%'
);
delete from public.news_posts where title like '[SEED]%';
delete from public.job_enrollments where job_offer_id in (
  select id from public.job_offers where title like '[SEED]%'
);
delete from public.job_offers where title like '[SEED]%';

-- =========================================================
-- News posts (active, published in the recent past)
-- =========================================================
insert into public.news_posts
  (title, category, description, affected_area, starts_at, ends_at, published_at, expires_at)
values
  (
    '[SEED] Maintenance on Route de Tichy',
    'Road maintenance',
    E'The section of Route de Tichy between the Sidi Ahmed roundabout and the Tichy junction will be resurfaced.\n\nExpected disruptions: partial lane closure, reduced speed limit to 30 km/h, occasional detours during working hours (08:00–17:00).\n\nPlease plan alternate routes where possible.',
    'Route de Tichy, Béjaïa',
    now() - interval '1 day',
    now() + interval '4 days',
    now() - interval '1 day',
    now() + interval '4 days'
  ),
  (
    '[SEED] Water service interruption — Iheddaden',
    'Water',
    E'Water supply will be temporarily interrupted due to scheduled maintenance on the primary distribution line.\n\nAffected areas: Iheddaden, Ihaddaden Ouest, and adjacent streets.\n\nResidents are encouraged to store water before the interruption begins.',
    'Iheddaden, Béjaïa',
    now() + interval '2 days',
    now() + interval '2 days 8 hours',
    now() - interval '12 hours',
    now() + interval '4 days'
  ),
  (
    '[SEED] Public lighting repairs — Sidi Ali Lebhar',
    'Infrastructure',
    E'The municipality will be repairing and replacing several public lighting fixtures along the main road in Sidi Ali Lebhar.\n\nNighttime illumination may be reduced during repairs. Please exercise caution while driving after sunset.',
    'Sidi Ali Lebhar, Béjaïa',
    now() - interval '2 hours',
    now() + interval '3 days',
    now() - interval '2 hours',
    now() + interval '3 days'
  );

-- =========================================================
-- Job offers (active, with capacity and a deadline)
-- =========================================================
insert into public.job_offers
  (title, workplace, description, responsibilities, qualifications, required_documents, application_instructions, deadline, max_enrollments, published_at, expires_at)
values
  (
    '[SEED] Municipal maintenance technician',
    'Béjaïa Municipality — Public Works',
    E'The municipality is recruiting maintenance technicians to support the upkeep of public facilities and urban furniture.',
    E'Inspect and maintain street furniture and public installations.\nCoordinate with the public works team on scheduled interventions.\nReport damages, safety hazards, and intervention needs.\nMaintain accurate intervention logs.',
    E'Relevant technical diploma or equivalent experience.\nAbility to perform physical field work.\nBasic proficiency in French or Arabic.\nNo prior municipal experience required.',
    E'Curriculum vitae.\nCopy of national identity card.\nCopy of the highest diploma obtained.',
    E'Enroll through the BLADI application before the deadline. The municipality will contact selected candidates by phone for an interview.',
    now() + interval '6 days',
    8,
    now() - interval '1 day',
    now() + interval '4 days'
  ),
  (
    '[SEED] Administrative assistant — Civil registry',
    'Béjaïa Municipality — Civil Registry Office',
    E'Recruitment of an administrative assistant to help manage civil registry documents and citizen requests at the municipal counter.',
    E'Welcome citizens and register requests.\nProcess administrative documents accurately.\nMaintain filing and confidentiality standards.\nCoordinate with the civil registry supervisor.',
    E'Baccalaureate or higher.\nStrong written and spoken Arabic and French.\nComfortable with office software.\nAttention to detail.',
    E'Curriculum vitae.\nCopy of national identity card.\nCover letter (optional).',
    E'Enroll through the BLADI application before the deadline. Interviews will be scheduled on-site at the municipality.',
    now() + interval '3 days',
    4,
    now() - interval '10 hours',
    now() + interval '4 days'
  );

-- =========================================================
-- Instructions to promote a test account to municipal role
-- =========================================================
-- Run this manually after creating a test account through the app:
--
--   insert into public.user_roles (user_id, role)
--   select id, 'municipal' from auth.users where email = 'YOUR_MUNICIPAL_EMAIL'
--   on conflict (user_id) do update set role = 'municipal';
--
-- Then sign out and back in on that account to load the municipal role.
