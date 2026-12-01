const CANONICAL = 'https://skycobe-chi.vercel.app';

/** Public site address. Ignores a missing/stale SITE_URL (e.g. the old uninest-lyart address) and trailing slashes. */
export function getSiteUrl(): string {
  const raw = (process.env.SITE_URL || '').trim().replace(/^['"]|['"]$/g, '').replace(/\/+$/, '');
  if (!raw || !/^https?:\/\//.test(raw) || raw.includes('uninest-lyart')) return CANONICAL;
  return raw;
}
export const SITE = getSiteUrl();
