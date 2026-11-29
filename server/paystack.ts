import crypto from 'crypto';
import { admin, adminConfigured, getUser } from './supabaseAdmin.js';
import { priceBooking } from './pricing.js';
import { notifyUser } from './notify.js';
import { receiptBody } from './email.js';

const PAYSTACK = 'https://api.paystack.co';
const SITE = process.env.SITE_URL || 'https://skycobe-chi.vercel.app';
const secret = () => process.env.PAYSTACK_SECRET_KEY || '';

async function paystack(path: string, init?: RequestInit) {
  const res = await fetch(`${PAYSTACK}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${secret()}`, 'Content-Type': 'application/json', ...(init?.headers || {}) },
  });
  return res.json() as Promise<any>;
}

async function readRaw(req: any): Promise<Buffer> {
  if (Buffer.isBuffer(req.body)) return req.body;
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
  return Buffer.concat(chunks);
}

const makeRef = () => `SKY-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

/** POST /api/paystack/initialize  (signed-in user) */
export async function initialize(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!secret() || !adminConfigured) return res.status(500).json({ error: 'Payments are not configured on the server.' });

  const user = await getUser(req);
  if (!user?.email) return res.status(401).json({ error: 'Please sign in to pay.' });

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
  const { propertyId, tierType, semester, studentName, studentId, studentPhone } = body;
  const priced = priceBooking(propertyId, tierType);
  if (!priced) return res.status(400).json({ error: 'Invalid property or room type.' });
  if (!studentName || !semester) return res.status(400).json({ error: 'Missing booking details.' });

  const reference = makeRef();
  const amountPesewas = priced.total * 100;

  const { data: booking, error: bErr } = await admin.from('bookings').insert({
    user_id: user.id, property_id: priced.property.id, property_name: priced.property.name,
    property_loc: priced.property.loc, property_img: null, room_type: priced.tierLabel, semester,
    student_name: studentName, student_id: studentId || null, student_phone: studentPhone || null,
    total_amount: priced.total, status: 'Pending Payment', booking_ref: reference,
  }).select('id').single();
  if (bErr) { console.error(bErr); return res.status(500).json({ error: 'Could not create booking.' }); }

  const { error: pErr } = await admin.from('payments').insert({
    user_id: user.id, booking_id: booking.id, reference, amount: priced.total, currency: 'GHS', status: 'pending',
  });
  if (pErr) { console.error(pErr); return res.status(500).json({ error: 'Could not create payment record.' }); }

  const init = await paystack('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify({
      email: user.email, amount: amountPesewas, currency: 'GHS', reference,
      callback_url: `${SITE}/payment/callback`,
      channels: ['card', 'mobile_money', 'bank_transfer'],
      metadata: { booking_id: booking.id, user_id: user.id, property: priced.property.name },
    }),
  });
  if (!init.status) {
    await admin.from('payments').update({ status: 'failed' }).eq('reference', reference);
    return res.status(502).json({ error: init.message || 'Paystack rejected the request.' });
  }
  return res.status(200).json({ authorization_url: init.data.authorization_url, reference });
}

/** Idempotent: safe to call from both verify and webhook. */
export async function finalizePayment(reference: string) {
  const { data: pay } = await admin.from('payments').select('*').eq('reference', reference).single();
  if (!pay) return { ok: false, status: 'unknown' as const };
  if (pay.status === 'success') return { ok: true, status: 'success' as const, alreadyDone: true };

  const tx = await paystack(`/transaction/verify/${encodeURIComponent(reference)}`);
  const paid = tx.status && tx.data?.status === 'success';
  const amountOk = paid && tx.data.amount === Math.round(Number(pay.amount) * 100) && tx.data.currency === 'GHS';

  if (!paid) {
    const failed = tx.data?.status === 'failed' || tx.data?.status === 'abandoned';
    if (failed) {
      const { data: changed } = await admin.from('payments').update({ status: 'failed' }).eq('reference', reference).eq('status', 'pending').select('id');
      if (changed?.length) {
        await admin.from('bookings').update({ status: 'Payment Failed' }).eq('id', pay.booking_id);
        await notifyUser({
          userId: pay.user_id, email: tx.data?.customer?.email, type: 'payment',
          title: 'Payment not completed',
          message: `Your payment (ref ${reference}) did not go through. You have not been charged.`,
          bodyHtml: `<p>Your payment for reference <strong>${reference}</strong> was not completed, so your room has not been reserved.</p><p>You have not been charged. You can try again any time.</p>`,
          cta: { label: 'Try again', path: '/explore' },
        });
      }
    }
    return { ok: false, status: failed ? ('failed' as const) : ('pending' as const) };
  }
  if (!amountOk) {
    await admin.from('payments').update({ status: 'mismatch' }).eq('reference', reference);
    return { ok: false, status: 'mismatch' as const };
  }

  // Atomic claim so webhook + verify can't both send emails.
  const { data: claimed } = await admin.from('payments')
    .update({ status: 'success', paid_at: tx.data.paid_at, channel: tx.data.channel })
    .eq('reference', reference).neq('status', 'success').select('id');
  if (!claimed?.length) return { ok: true, status: 'success' as const, alreadyDone: true };

  const { data: booking } = await admin.from('bookings')
    .update({ status: 'Confirmed' }).eq('id', pay.booking_id).select('*').single();

  const email = tx.data.customer?.email as string | undefined;
  const amount = `GH₵${Number(pay.amount).toLocaleString('en-GH')}`;
  await notifyUser({
    userId: pay.user_id, email, type: 'payment',
    title: 'Payment received — room reserved',
    message: `We received ${amount} for ${booking?.property_name}. Ref ${reference}.`,
    bodyHtml: receiptBody({
      name: booking?.student_name, amount, property: booking?.property_name, room: booking?.room_type,
      semester: booking?.semester, reference, channel: tx.data.channel,
      date: new Date(tx.data.paid_at || Date.now()).toLocaleString('en-GH', { dateStyle: 'medium', timeStyle: 'short' }),
    }),
    cta: { label: 'View my bookings', path: '/bookings' },
  });
  return { ok: true, status: 'success' as const, booking };
}

/** GET /api/paystack/verify?reference=... (called by /payment/callback page) */
export async function verify(req: any, res: any) {
  const user = await getUser(req);
  if (!user) return res.status(401).json({ error: 'Please sign in.' });
  const reference = String(req.query?.reference || '');
  if (!reference) return res.status(400).json({ error: 'Missing reference' });
  const { data: pay } = await admin.from('payments').select('user_id').eq('reference', reference).single();
  if (!pay || pay.user_id !== user.id) return res.status(404).json({ error: 'Payment not found' });
  const result = await finalizePayment(reference);
  const { data: booking } = await admin.from('bookings').select('*').eq('booking_ref', reference).single();
  return res.status(200).json({ status: result.status, booking });
}

/** POST /api/paystack/webhook — configure this URL in the Paystack dashboard. */
export async function webhook(req: any, res: any) {
  const raw = await readRaw(req);
  const sig = String(req.headers['x-paystack-signature'] || '');
  const expected = crypto.createHmac('sha512', secret()).update(raw).digest('hex');
  const ok = sig.length === expected.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  if (!ok) return res.status(401).send('invalid signature');

  const event = JSON.parse(raw.toString('utf8'));
  if (event.event === 'charge.success' && event.data?.reference) {
    await finalizePayment(event.data.reference);
  }
  return res.status(200).send('ok');
}
