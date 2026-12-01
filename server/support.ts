import { randomInt } from 'node:crypto';
import { admin, adminConfigured, getUser } from './supabaseAdmin.js';
import { sendEmail, layout, esc } from './email.js';

const TOPICS = ['Booking', 'Payment', 'Account', 'Hostel or listing', 'Something else'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PER_HOUR = 5;
const clip = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n);

/** POST /api/support: saves a support request and emails it to the team (and a confirmation to the sender). */
export async function support(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!adminConfigured) return res.status(500).json({ error: 'Support is not available right now.' });

  let body: any = req.body;
  try { if (typeof body === 'string') body = JSON.parse(body); } catch { body = {}; }
  body = body || {};

  // Hidden field only bots fill in: pretend it worked.
  if (clip(body.website, 100)) return res.status(200).json({ ref: 'SUP-000000' });

  const user = await getUser(req);
  const email = (user?.email || clip(body.email, 160)).toLowerCase();
  const name = clip(body.name, 100);
  const topic = clip(body.topic, 40);
  const bookingRef = clip(body.bookingRef, 40);
  const message = clip(body.message, 2000);

  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
  if (!name) return res.status(400).json({ error: 'Please tell us your name.' });
  if (!TOPICS.includes(topic)) return res.status(400).json({ error: 'Please choose a topic.' });
  if (message.length < 10) return res.status(400).json({ error: 'Please describe what you need in a few words.' });

  // Light abuse guard: a handful of requests per hour per person.
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await admin
    .from('support_tickets')
    .select('id', { count: 'exact', head: true })
    .or(user ? `user_id.eq.${user.id},email.eq.${email}` : `email.eq.${email}`)
    .gte('created_at', since);
  if ((count ?? 0) >= MAX_PER_HOUR) return res.status(429).json({ error: 'You have sent several requests already. We will get back to you soon.' });

  let ref = '';
  for (let attempt = 0; attempt < 3; attempt++) {
    ref = `SUP-${randomInt(100000, 1000000)}`;
    const { error } = await admin.from('support_tickets').insert({
      ref, user_id: user?.id ?? null, name, email, topic, booking_ref: bookingRef || null, message,
    });
    if (!error) break;
    if (error.code !== '23505' || attempt === 2) {
      console.error('support insert failed', error.message);
      return res.status(500).json({ error: 'Could not send your message. Please try again.' });
    }
  }

  const row = (k: string, v: string) =>
    `<tr><td style="padding:6px 14px 6px 0;color:#6b7686;vertical-align:top">${k}</td><td style="padding:6px 0;font-weight:600">${v}</td></tr>`;

  // 1) to the support inbox
  const inbox = (process.env.SUPPORT_EMAIL || '').trim();
  if (inbox) {
    await sendEmail(
      inbox,
      `[${ref}] ${topic} · ${name}`,
      layout(
        'New support request',
        `<table style="border-collapse:collapse;margin:0 0 14px">${row('Reference', esc(ref))}${row('From', `${esc(name)} (${esc(email)})`)}${row('Topic', esc(topic))}${bookingRef ? row('Booking', esc(bookingRef)) : ''}${row('Account', user ? 'Signed in' : 'Guest')}</table>
         <p style="white-space:pre-wrap;background:#f4f6fa;border-radius:10px;padding:14px;margin:0">${esc(message)}</p>
         <p style="color:#6b7686;margin:14px 0 0">Reply to ${esc(email)} to answer.</p>`,
      ),
    );
  } else {
    console.warn('SUPPORT_EMAIL is not set; ticket saved but no team email sent:', ref);
  }

  // 2) confirmation to the sender
  await sendEmail(
    email,
    `We got your message · ${ref}`,
    layout(
      'We got your message',
      `<p>Hi ${esc(name)},</p><p>Thanks for contacting SKYCOBE. Your request <strong>${esc(ref)}</strong> is with our team and we will reply to this email address.</p>
       <p style="white-space:pre-wrap;background:#f4f6fa;border-radius:10px;padding:14px;margin:14px 0">${esc(message)}</p>`,
    ),
  );

  return res.status(200).json({ ref });
}
