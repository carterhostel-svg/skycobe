import { getUser } from './supabaseAdmin.js';
import { sendEmail, layout, esc } from './email.js';

/** POST /api/send-email — signed-in users can only email THEMSELVES (no open relay). */
export async function sendEmailRoute(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const user = await getUser(req);
  if (!user?.email) return res.status(401).json({ error: 'Sign in required' });
  const { template, name } = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) || {};
  if (template !== 'welcome') return res.status(400).json({ error: 'Unknown template' });
  const r = await sendEmail(user.email, 'Welcome to SKYCOBE!',
    layout('Welcome to SKYCOBE!', `<p>Hi <strong>${esc(name || 'there')}</strong>,</p><p>We're glad you're here. Find or list your next perfect student space.</p>`, { label: 'Explore rooms', path: '/explore' }));
  return res.status(r.ok ? 200 : 500).json(r.ok ? { success: true } : { error: r.error });
}
