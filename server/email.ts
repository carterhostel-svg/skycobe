import { Resend } from 'resend';

const FROM = process.env.EMAIL_FROM || 'SKYCOBE <onboarding@resend.dev>';
const SITE = process.env.SITE_URL || 'https://uninest-lyart.vercel.app';

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export function layout(title: string, bodyHtml: string, cta?: { label: string; path: string }) {
  const button = cta
    ? `<p style="margin:24px 0"><a href="${SITE}${cta.path}" style="background:#0b5fff;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600">${esc(cta.label)}</a></p>`
    : '';
  return `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:520px;margin:auto;padding:24px;color:#111">
  <h2 style="margin:0 0 16px">${esc(title)}</h2>${bodyHtml}${button}
  <hr style="border:none;border-top:1px solid #eee;margin:28px 0 12px"/>
  <p style="font-size:12px;color:#777">SKYCOBE · Student housing in Ghana. You're receiving this because of activity on your account.</p></div>`;
}

function parseFrom(from: string) {
  const m = from.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  return m ? { name: m[1].trim() || 'SKYCOBE', email: m[2].trim() } : { name: 'SKYCOBE', email: from.trim() };
}

async function sendViaBrevo(to: string, subject: string, html: string) {
  const sender = parseFrom(process.env.EMAIL_FROM || '');
  if (!sender.email.includes('@')) return { ok: false as const, error: 'EMAIL_FROM must be your verified Brevo sender' };
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY!, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender, to: [{ email: to }], subject, htmlContent: html }),
  });
  if (!res.ok) {
    const t = await res.text();
    console.error('Brevo error:', res.status, t);
    return { ok: false as const, error: `Brevo ${res.status}` };
  }
  return { ok: true as const };
}

async function sendViaResend(to: string, subject: string, html: string) {
  try {
    const resend = new Resend(process.env.RESEND_API_KEY!);
    const { data, error } = await resend.emails.send({ from: FROM, to, subject, html });
    if (error) { console.error('Resend error:', error); return { ok: false as const, error: error.message }; }
    return { ok: true as const, id: data?.id };
  } catch (e: any) {
    console.error('Resend failed:', e);
    return { ok: false as const, error: e?.message || 'send failed' };
  }
}

/** Brevo first (works without a domain), Resend as fallback. Never throws. */
export async function sendEmail(to: string, subject: string, html: string) {
  const hasBrevo = Boolean(process.env.BREVO_API_KEY);
  const hasResend = Boolean(process.env.RESEND_API_KEY) && !process.env.RESEND_API_KEY!.startsWith('re_xxx');
  if (!hasBrevo && !hasResend) {
    console.error('No email provider configured; email not sent:', subject);
    return { ok: false as const, error: 'Email provider not configured' };
  }
  if (hasBrevo) {
    try {
      const r = await sendViaBrevo(to, subject, html);
      if (r.ok || !hasResend) return r;
    } catch (e: any) {
      console.error('Brevo failed:', e);
      if (!hasResend) return { ok: false as const, error: e?.message || 'send failed' };
    }
  }
  return sendViaResend(to, subject, html);
}
