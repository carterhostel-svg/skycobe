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

export async function sendEmail(to: string, subject: string, html: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey.startsWith('re_xxx')) {
    console.error('RESEND_API_KEY missing; email not sent:', subject);
    return { ok: false as const, error: 'Email provider not configured' };
  }
  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({ from: FROM, to, subject, html });
    if (error) {
      console.error('Resend error:', error);
      return { ok: false as const, error: error.message };
    }
    return { ok: true as const, id: data?.id };
  } catch (e: any) {
    console.error('Email send failed:', e);
    return { ok: false as const, error: e?.message || 'send failed' };
  }
}
