// BLADI configuration constants.
// These are intentionally configurable — the brief leaves final durations open.
// Change them here; do NOT hardcode these values elsewhere.

// News feed
export const NEWS_LIFETIME_DAYS = 5;

// Job offers
export const JOB_LIFETIME_DAYS = 4;
export const JOB_POST_CAPACITY_VISIBILITY_HOURS = 24;

// Reports
export const MIN_REPORT_PHOTOS = 2;
export const MAX_REPORT_PHOTOS = 6;
export const REPORT_PHOTO_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
export const REPORT_PHOTO_MIME = ['image/jpeg', 'image/png', 'image/webp'];

// Algerian mobile phone format (documented assumption — adjust if needed)
// Matches: +213[5-7]xxxxxxxx  OR  0[5-7]xxxxxxxx
export const ALGERIAN_PHONE_REGEX = /^(\+213|0)[5-7][0-9]{8}$/;

// Storage bucket names (keep in sync with Supabase setup)
export const BUCKET_REPORT_PHOTOS = 'report-photos';
export const BUCKET_IDENTITY_DOCS = 'identity-docs';

// App metadata
export const APP_NAME = 'BLADI';
export const APP_SUBTITLE = 'Béjaïa Municipality';
// Béjaïa wilaya — 52 communes

export const BEJAIA_COMMUNES = [
  'Adekar', 'Aït Djellil', 'Aït R\'zine', 'Aït Smaïl', 'Akbou', 'Akfadou',
  'Amalou', 'Amizour', 'Aokas', 'Barbacha', 'Béjaïa', 'Beni Djellil',
  'Beni K\'sila', 'Beni Maouche', 'Bouhamza', 'Boukhelifa', 'Chelata',
  'Chemini', 'Darguina', 'Draâ El-Kaïd', 'El Kseur', 'Fenaïa Ilmaten',
  'Ferraoun', 'Ighil Ali', 'Ighram', 'Kendira', 'Kherrata', 'Leflaye',
  'M\'cisna', 'Melbou', 'Oued Ghir', 'Ouzellaguen', 'Seddouk', 'Semaoun',
  'Sidi Aïch', 'Sidi Ayad', 'Sidi Djellil', 'Smaoun', 'Souk El Tenine',
  'Souk Oufella', 'Taourirt Ighil', 'Taskriout', 'Tazmalt', 'Tala Hamza',
  'Tamokra', 'Tamridjet', 'Taourga', 'Tichy', 'Tifra', 'Timezrit',
  'Tizi N\'berber', 'Toudja'
];
