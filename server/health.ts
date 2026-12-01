import { admin, adminConfigured } from './supabaseAdmin.js';
import { getSiteUrl } from './siteUrl.js';

export const BUILD_ID = 'auth-brevo-v2';
const mask = (e: string) => e.replace(/^(.{2}).*(@.*)$/, '$1***$2');
const parseFrom = (from: string) => {
  const m = from.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  return m ? { name: m[1].trim() || 'CASTIGE', email: m[2].trim() } : { name: 'CASTIGE', email: from.trim() };
};

/**
 * GET /api/health            → report of every setting (no secrets)
 * GET /api/health?test=1     → also sends a real test email TO your own EMAIL_FROM address
 * Copy the whole output and send it for debugging.
 */
export async function health(req: any, res: any) {
  const e: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(process.env)) e[k] = typeof v === 'string' ? v.trim().replace(/^['"]|['"]$/g, '') : v;
  const log: string[] = [];
  const checks: { name: string; ok: boolean | null; detail: string }[] = [];
  const add = (name: string, ok: boolean | null, detail: string) => { checks.push({ name, ok, detail }); log.push(`${ok === true ? 'OK  ' : ok === false ? 'FAIL' : 'SKIP'} ${name}: ${detail}`); };

  add('deployment', true, `build=${BUILD_ID} env=${e.VERCEL_ENV || 'local'} commit=${(e.VERCEL_GIT_COMMIT_SHA || 'n/a').slice(0, 7)}`);

  for (const k of ['BREVO_API_KEY', 'EMAIL_FROM', 'SITE_URL', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'PAYSTACK_SECRET_KEY'] as const) {
    const present = k === 'SUPABASE_URL' ? !!(e.SUPABASE_URL || e.VITE_SUPABASE_URL) : !!e[k];
    add(`env ${k}`, present, present ? 'set' : 'MISSING in Vercel');
  }
  { const raw = (e.SITE_URL || '').replace(/\/+$/, ''); const used = getSiteUrl();
    add('SITE_URL in use', raw === used, raw === used ? used : `Vercel has "${raw || 'nothing'}" — site is using ${used}. Update SITE_URL in Vercel to ${used}`); }
  if (e.BREVO_API_KEY) {
    const k = e.BREVO_API_KEY;
    const kind = k.startsWith('xkeysib-') ? 'API key (correct)' : k.startsWith('xsmtpsib-') ? 'SMTP key (WRONG type — need xkeysib- API key)' : k.startsWith('eyJ') ? 'MCP/other token (WRONG — need xkeysib- API key)' : 'unknown format';
    add('BREVO_API_KEY type', k.startsWith('xkeysib-'), kind);
  }

  // Brevo account + sender
  let senderEmail = '';
  if (e.EMAIL_FROM) senderEmail = parseFrom(e.EMAIL_FROM).email.toLowerCase();
  if (e.EMAIL_FROM) add('EMAIL_FROM format', senderEmail.includes('@') && !senderEmail.endsWith('smtp-brevo.com'), `sender=${mask(senderEmail)}${senderEmail.endsWith('smtp-brevo.com') ? ' (this is the SMTP login, not a sender!)' : ''}`);

  if (e.BREVO_API_KEY) {
    try {
      const a = await fetch('https://api.brevo.com/v3/account', { headers: { 'api-key': e.BREVO_API_KEY, accept: 'application/json' } });
      const ab = a.ok ? '' : ' — Brevo said: ' + (await a.text()).slice(0, 250);
      add('Brevo API key accepted', a.ok, `HTTP ${a.status}${ab}`);
      if (a.ok && senderEmail) {
        const s = await fetch('https://api.brevo.com/v3/senders', { headers: { 'api-key': e.BREVO_API_KEY, accept: 'application/json' } });
        const j: any = await s.json().catch(() => ({}));
        const list: any[] = j.senders || [];
        const m = list.find((x) => String(x.email).toLowerCase() === senderEmail);
        add('Sender exists in Brevo', !!m, m ? 'found' : `not found. Senders in account: ${list.map((x) => mask(String(x.email)) + (x.active ? '✓' : '✗')).join(', ') || 'none'}`);
        if (m) add('Sender verified', !!m.active, m.active ? 'verified' : 'NOT verified — tap the link in the email Brevo sent to this address');
      }
    } catch (err: any) { add('Brevo reachable', false, err?.message || 'network error'); }
  }

  if (senderEmail.includes('@')) {
    const free = /@(gmail|googlemail|yahoo|ymail|outlook|hotmail|live|msn|icloud|me|aol|proton|protonmail)\./i.test(senderEmail);
    add('EMAIL_FROM on your own domain', !free, free ? `${mask(senderEmail)} is a free-mail address. Brevo cannot authenticate it, so mail is flagged. Use noreply@yourdomain (Brevo mail is skipped until you do; auth emails use the Supabase fallback)` : 'ok');
  }

  // Real test email (only ever to your own sender address)
  if (req.query?.test && e.BREVO_API_KEY && senderEmail.includes('@') && !/@(gmail|googlemail|yahoo|ymail|outlook|hotmail|live|msn|icloud|me|aol|proton|protonmail)\./i.test(senderEmail)) {
    try {
      const from = parseFrom(e.EMAIL_FROM!);
      const r = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': e.BREVO_API_KEY, 'Content-Type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ sender: from, to: [{ email: from.email }], subject: 'CASTIGE test email', htmlContent: '<p>If you can read this, Brevo sending works. 🎉</p>' }),
      });
      const body = await r.text();
      add('Test email send', r.ok, `HTTP ${r.status} to ${mask(from.email)} — Brevo said: ${body.slice(0, 300)}`);
    } catch (err: any) { add('Test email send', false, err?.message || 'network error'); }
  } else if (!req.query?.test) {
    add('Test email send', null, 'not run — add ?test=1 to the address to send a real test email to your sender address');
  }

  // Supabase: server key + tables
  if (adminConfigured) {
    const { error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
    add('Supabase server key', !error, error ? error.message : 'works');
    for (const t of ['profiles', 'notifications', 'bookings', 'payments', 'property_reviews']) {
      const { error: te } = await admin.from(t).select('id', { head: true, count: 'exact' }).limit(1);
      add(`Supabase table ${t}`, !te, te ? `${te.message} (run COMPLETE_SETUP.sql)` : 'exists');
    }
  }

  // Paystack
  if (e.PAYSTACK_SECRET_KEY) {
    try {
      const p = await fetch('https://api.paystack.co/bank?country=ghana&perPage=1', { headers: { Authorization: `Bearer ${e.PAYSTACK_SECRET_KEY}` } });
      add('Paystack key accepted', p.ok, `HTTP ${p.status} (${e.PAYSTACK_SECRET_KEY.startsWith('sk_live') ? 'LIVE' : e.PAYSTACK_SECRET_KEY.startsWith('sk_test') ? 'test' : 'unknown'} mode)`);
    } catch (err: any) { add('Paystack reachable', false, err?.message || 'network error'); }
  }

  const failed = checks.filter((c) => c.ok === false).length;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.status(200).send(`CASTIGE HEALTH CHECK — ${new Date().toISOString()}\nResult: ${failed ? failed + ' problem(s)' : 'no problems found'}\n\n${log.join('\n')}\n`);
}
