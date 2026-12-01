import { admin, adminConfigured, getUser } from './supabaseAdmin.js';
import { notifyUser } from './notify.js';
import { esc } from './email.js';

/** POST /api/bookings/cancel { bookingId } — a student cancels their own paid reservation. */
export async function cancelBookingRoute(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!adminConfigured) return res.status(500).json({ error: 'Server not configured' });
  const user = await getUser(req);
  if (!user) return res.status(401).json({ error: 'Please sign in.' });
  const { bookingId } = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  if (!bookingId) return res.status(400).json({ error: 'Missing booking.' });

  const { data: b } = await admin.from('bookings').select('*').eq('id', bookingId).eq('user_id', user.id).maybeSingle();
  if (!b) return res.status(404).json({ error: 'Booking not found.' });
  if (b.status === 'Cancelled') return res.status(200).json({ ok: true, status: 'Cancelled' });
  if (!['Confirmed', 'Pending Review'].includes(b.status)) return res.status(400).json({ error: 'This booking can no longer be cancelled.' });

  const { data: changed } = await admin.from('bookings').update({ status: 'Cancelled' }).eq('id', b.id).eq('status', b.status).select('id');
  if (!changed?.length) return res.status(409).json({ error: 'This booking was just updated. Please refresh.' });

  await notifyUser({
    userId: user.id, email: user.email, type: 'booking', title: 'Reservation cancelled',
    message: `Your reservation at ${b.property_name} (ref ${b.booking_ref}) was cancelled.`,
    bodyHtml: `<p>Your reservation at <strong>${esc(b.property_name)}</strong> (${esc(b.room_type)}) has been cancelled.</p>
      <p>Reference: <strong>${esc(b.booking_ref)}</strong></p>
      <p>If you have a question about a refund, contact Support and quote this reference.</p>`,
    cta: { label: 'Contact support', path: '/support' },
  });

  try {
    if (b.hostel_id) {
      const { data: h } = await admin.from('hostels').select('manager_id,name').eq('id', b.hostel_id).maybeSingle();
      if (h?.manager_id) {
        const { data: mu } = await admin.auth.admin.getUserById(h.manager_id);
        await notifyUser({
          userId: h.manager_id, email: mu?.user?.email, type: 'booking', title: 'Reservation cancelled',
          message: `${b.student_name} cancelled ${b.room_type} at ${h.name}. Ref ${b.booking_ref}.`,
          bodyHtml: `<p><strong>${esc(b.student_name)}</strong> cancelled their reservation for ${esc(b.room_type)} at <strong>${esc(h.name)}</strong>.</p><p>Reference: ${esc(b.booking_ref)}</p>`,
          cta: { label: 'View reservations', path: '/host/reservations' },
        });
      }
    }
  } catch (e) { console.error('host cancel notify failed:', e); }

  return res.status(200).json({ ok: true, status: 'Cancelled' });
}
