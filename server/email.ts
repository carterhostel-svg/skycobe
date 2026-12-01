
import { SITE } from './siteUrl.js';

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export function layout(title: string, bodyHtml: string, cta?: { label: string; path: string }) {
  const button = cta
    ? `<p style="margin:28px 0 8px"><a href="${cta.path.startsWith('http') ? cta.path : SITE + cta.path}" style="background:#0b5fff;color:#ffffff;padding:13px 26px;border-radius:12px;text-decoration:none;font-weight:600;display:inline-block">${esc(cta.label)}</a></p>`
    : '';
  return `<!doctype html><html><body style="margin:0;background:#f4f6fa">
  <div style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px">
    <div style="padding:0 4px 16px;font-size:22px;font-weight:800;letter-spacing:1px;color:#0b1f3a">CASTIGE</div>
    <div style="background:#ffffff;border-radius:16px;padding:28px;color:#1b2430;line-height:1.55;font-size:15px">
      <h2 style="margin:0 0 14px;font-size:22px;color:#0b1f3a">${esc(title)}</h2>
      ${bodyHtml}${button}
    </div>
    <p style="font-size:12px;color:#8a94a6;text-align:center;margin:18px 8px 0">CASTIGE · Student housing in Ghana<br/>You're receiving this because of activity on your CASTIGE account.</p>
  </div></body></html>`;
}

export function welcomeBody(name: string) {
  return `<p>Hi <strong>${esc(name || 'there')}</strong>,</p>
  <p>Welcome to CASTIGE — we're glad to have you! Here's what you can do:</p>
  <ul style="padding-left:18px;margin:12px 0">
    <li>Browse verified student hostels near your campus</li>
    <li>Take 360° virtual tours before you visit</li>
    <li>Reserve and pay for your room securely with card or mobile money</li>
    <li>Get a receipt and an alert for every payment and important update</li>
  </ul>
  <p>Ready to find your room?</p>`;
}

export function receiptBody(r: { name?: string; amount: string; property?: string; room?: string; semester?: string; reference: string; channel?: string; date: string }) {
  const row = (k: string, v?: string) => v ? `<tr><td style="padding:7px 14px 7px 0;color:#6b7686">${k}</td><td style="padding:7px 0;font-weight:600">${esc(v)}</td></tr>` : '';
  return `<p>Hi <strong>${esc(r.name || 'there')}</strong>,</p>
  <p>Thank you — your payment was successful and your room is reserved.</p>
  <div style="background:#f4f6fa;border-radius:12px;padding:14px 18px;margin:16px 0">
    <div style="font-size:13px;color:#6b7686">Amount paid</div>
    <div style="font-size:26px;font-weight:800;color:#0b1f3a">${esc(r.amount)}</div>
  </div>
  <table style="border-collapse:collapse;font-size:14px;width:100%">
    ${row('Property', r.property)}${row('Room', r.room)}${row('Semester', r.semester)}
    ${row('Reference', r.reference)}${row('Paid via', r.channel)}${row('Date', r.date)}
  </table>
  <p style="font-size:13px;color:#6b7686;margin-top:16px">Keep this email as your receipt. Quote the reference if you contact support.</p>`;
}

function parseFrom(from: string) {
  const m = from.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  return m ? { name: m[1].trim() || 'CASTIGE', email: m[2].trim() } : { name: 'CASTIGE', email: from.trim() };
}

/** Free-mail addresses can't be authenticated by Brevo (SPF/DKIM/DMARC belong to Google, Yahoo, …), so mail "from" them is rejected or flagged. */
export const FREE_MAIL_SENDER = /@(gmail|googlemail|yahoo|ymail|outlook|hotmail|live|msn|icloud|me|aol|proton|protonmail)\./i;

async function sendViaBrevo(to: string, subject: string, html: string) {
  const sender = parseFrom((process.env.EMAIL_FROM || '').trim());
  if (!sender.email.includes('@')) return { ok: false as const, error: 'EMAIL_FROM must be your verified Brevo sender' };
  if (FREE_MAIL_SENDER.test(sender.email)) {
    console.warn('EMAIL_FROM is a free-mail address (' + sender.email + '); not sending via Brevo. Use an address on your own domain.');
    return { ok: false as const, error: 'EMAIL_FROM is a free-mail address. Use an address on your own domain.' };
  }
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY!.trim(), 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender, to: [{ email: to }], subject, htmlContent: html }),
  });
  if (!res.ok) {
    const t = await res.text();
    console.error('Brevo error:', res.status, t);
    return { ok: false as const, error: `Brevo ${res.status}` };
  }
  const j: any = await res.json().catch(() => ({}));
  console.log('Brevo accepted email', subject, j?.messageId || '');
  return { ok: true as const, id: j?.messageId };
}

/** Sends through Brevo. Never throws. */
export async function sendEmail(to: string, subject: string, html: string) {
  if (!process.env.BREVO_API_KEY) {
    console.error('BREVO_API_KEY missing; email not sent:', subject);
    return { ok: false as const, error: 'Email provider not configured' };
  }
  try {
    return await sendViaBrevo(to, subject, html);
  } catch (e: any) {
    console.error('Brevo failed:', e);
    return { ok: false as const, error: e?.message || 'send failed' };
  }
}
