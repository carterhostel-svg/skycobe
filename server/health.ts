import { admin, adminConfigured } from './supabaseAdmin.js';

export const BUILD_ID = 'auth-brevo-v1';
const mask = (e: string) => e.replace(/^(.{2}).*(@.*)$/, '$1***$2');
const parseFrom = (from: string) => (from.match(/<([^>]+)>/)?.[1] || from).trim().toLowerCase();

/** GET /api/health — shows which settings are missing/wrong. Returns no secrets. */
export async function health(_req: any, res: any) {
  const e = process.env;
  const hints: string[] = [];
  const env = {
    BREVO_API_KEY: !!e.BREVO_API_KEY, EMAIL_FROM: !!e.EMAIL_FROM, SITE_URL: !!e.SITE_URL,
    SUPABASE_URL: !!(e.SUPABASE_URL || e.VITE_SUPABASE_URL), SUPABASE_SERVICE_ROLE_KEY: !!e.SUPABASE_SERVICE_ROLE_KEY,
    PAYSTACK_SECRET_KEY: !!e.PAYSTACK_SECRET_KEY,
  };
  for (const [k, v] of Object.entries(env)) if (!v) hints.push(`Missing in Vercel: ${k}`);

  const brevo: any = { keyValid: null, senderVerified: null };
  if (e.BREVO_API_KEY) {
    try {
      const r = await fetch('https://api.brevo.com/v3/account', { headers: { 'api-key': e.BREVO_API_KEY, accept: 'application/json' } });
      brevo.keyValid = r.ok; brevo.status = r.status;
      if (!r.ok) hints.push(`Brevo rejected BREVO_API_KEY (HTTP ${r.status}). Use an API key (starts xkeysib-), not an SMTP key or MCP token.`);
      else if (e.EMAIL_FROM) {
        const s = await fetch('https://api.brevo.com/v3/senders', { headers: { 'api-key': e.BREVO_API_KEY, accept: 'application/json' } });
        if (s.ok) {
          const j: any = await s.json();
          const want = parseFrom(e.EMAIL_FROM);
          const match = (j.senders || []).find((x: any) => String(x.email).toLowerCase() === want);
          brevo.senderConfigured = mask(want);
          brevo.senderVerified = Boolean(match?.active);
          if (!match) hints.push(`EMAIL_FROM (${mask(want)}) is not a sender in Brevo. Add it under Senders and verify it.`);
          else if (!match.active) hints.push(`Sender ${mask(want)} exists in Brevo but is NOT verified yet. Open the confirmation email Brevo sent and tap the link.`);
        }
      }
    } catch (err: any) { brevo.error = err?.message; hints.push('Could not reach Brevo from the server.'); }
  }

  const supabase: any = { adminKeyValid: null };
  if (adminConfigured) {
    const { error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
    supabase.adminKeyValid = !error;
    if (error) hints.push(`Supabase rejected the server key: ${error.message}. Check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (service_role, not anon).`);
  }
  if (!hints.length) hints.push('All settings look correct. If email still does not arrive, check Brevo → Transactional → Logs and your spam folder.');
  res.status(200).json({ build: BUILD_ID, env, brevo, supabase, hints });
}
