import { admin, adminConfigured, getUser } from './supabaseAdmin.js';
import { notifyUser } from './notify.js';
import { layout, welcomeBody } from './email.js';

const TITLE = 'Welcome to CASTIGE!';

/** POST /api/welcome — idempotent: sends the welcome email + in-app notification once per user. */
export async function welcome(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!adminConfigured) return res.status(500).json({ error: 'Server not configured' });
  const user = await getUser(req);
  if (!user?.email) return res.status(401).json({ error: 'Sign in required' });

  const { data: existing } = await admin.from('notifications').select('id').eq('user_id', user.id).eq('title', TITLE).limit(1);
  if (existing?.length) return res.status(200).json({ sent: false, reason: 'already welcomed' });

  const { data: prof } = await admin.from('profiles').select('full_name, first_name').eq('id', user.id).maybeSingle();
  const name = prof?.full_name || prof?.first_name || user.email.split('@')[0];

  await notifyUser({
    userId: user.id, email: user.email, type: 'system', title: TITLE,
    message: 'Your account is ready. Browse hostels, take virtual tours and reserve your room.',
    bodyHtml: welcomeBody(name), cta: { label: 'Explore rooms', path: '/explore' },
  });
  return res.status(200).json({ sent: true });
}
