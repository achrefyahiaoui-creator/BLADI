const URL_CACHE = new Map();
const URL_TTL_MS = 240 * 1000; // 4 minutes, under the 5-minute signed URL lifetime

export async function getCachedSignedUrl(supabase, bucket, path, expiresIn = 300) {
  const key = bucket + '/' + path;
  const now = Date.now();
  const hit = URL_CACHE.get(key);
  if (hit && hit.expiresAt > now) return hit.url;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresIn);
  if (error || !data) return null;
  const raw = data.signedUrl ?? data.signedURL;
  if (!raw) return null;
  const url = raw.startsWith('http') ? raw : 'https://zoyktfpvuqhkjruaelac.supabase.co/storage/v1' + raw;
  URL_CACHE.set(key, { url, expiresAt: now + URL_TTL_MS });
  return url;
}