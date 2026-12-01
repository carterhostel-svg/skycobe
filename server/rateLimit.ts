// Small in-memory limiter for public endpoints that send email.
// Per serverless instance, so it is a first line of defence (pair it with Vercel Firewall rate limits).
const hits = new Map<string, number[]>();

export function clientIp(req: any): string {
  const xf = String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  return xf || req.socket?.remoteAddress || 'unknown';
}

/** Returns true if this call is allowed, false if the key has used up `max` hits in `windowMs`. */
export function allow(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= max) { hits.set(key, recent); return false; }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return true;
}

/** Auth emails: max 8 per IP per 10 min, and 1 per address per 60 s for each kind of email. */
export function allowAuthEmail(req: any, email: string, kind: 'signup' | 'resend' | 'forgot'): boolean {
  const ip = allow(`ip:${clientIp(req)}`, 8, 10 * 60_000);
  const addr = allow(`${kind}:${email.trim().toLowerCase()}`, 1, 60_000);
  return ip && addr;
}
