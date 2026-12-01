import { admin, adminConfigured } from './supabaseAdmin.js';
import { sendEmail, layout, esc } from './email.js';

import { SITE } from './siteUrl.js';
import { allowAuthEmail } from './rateLimit.js';
const body = (req: any) => (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {});
const validEmail = (e: any) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());


/**
 * Fallback when Brevo cannot send (account paused, key missing, …): use Supabase's own auth emails.
 * Works out of the box for your project team's addresses (Supabase's default sender is limited and rate-limited).
 */
async function viaSupabase(kind: 'signup' | 'login' | 'recovery', email: string): Promise<boolean> {
  try {
    if (kind === 'signup') {
      const { error } = await admin.auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${SITE}/auth/callback` } });
      return !error;
    }
    if (kind === 'login') {
      const { error } = await admin.auth.signInWithOtp({ email, options: { emailRedirectTo: `${SITE}/auth/callback`, shouldCreateUser: false } });
      return !error;
    }
    const { error } = await admin.auth.resetPasswordForEmail(email, { redirectTo: `${SITE}/reset-password` });
    return !error;
  } catch (e) {
    console.error('Supabase email fallback failed:', e);
    return false;
  }
}

async function sendVerification(email: string, link: string, name: string) {
  return sendEmail(email, 'Confirm your CASTIGE account', layout('Confirm your email',
    `<p>Hi <strong>${esc(name || 'there')}</strong>,</p>
     <p>Thanks for signing up to CASTIGE. Tap the button below to confirm your email and activate your account.</p>
     <p style="font-size:13px;color:#6b7686">If you didn't create this account, you can ignore this email.</p>`,
    { label: 'Confirm my email', path: link }));
}

/** POST /api/auth/signup — creates an UNCONFIRMED user and emails the verification link through Brevo. */
export async function authSignup(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!adminConfigured) return res.status(500).json({ error: 'Server not configured' });
  const { email, password, fullName, role, referralCode } = body(req);
  if (!validEmail(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (typeof password !== 'string' || password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  if (!allowAuthEmail(req, email, 'signup')) return res.status(429).json({ error: 'Too many attempts. Please wait a minute and try again.' });
  const accountRole = role === 'manager' ? 'manager' : 'student';
  const name = String(fullName || '').trim();

  const { data, error } = await admin.auth.admin.generateLink({
    type: 'signup',
    email: email.trim(),
    password,
    options: {
      redirectTo: `${SITE}/auth/callback`,
      data: {
        first_name: name.split(' ')[0] || '', last_name: name.split(' ').slice(1).join(' ') || '',
        full_name: name, account_type: accountRole, role: accountRole, referred_by: referralCode || null,
      },
    },
  });
  if (error || !data?.properties?.action_link) {
    const msg = (error?.message || '').toLowerCase();
    if (msg.includes('already') || msg.includes('registered') || msg.includes('exists'))
      return res.status(409).json({ error: 'That email already has an account. Try signing in.' });
    console.error('signup generateLink failed:', error?.message);
    return res.status(500).json({ error: 'Could not create the account. Please try again.' });
  }
  const sent = await sendVerification(email.trim(), data.properties.action_link, name);
  if (!sent.ok && !(await viaSupabase('signup', email.trim()))) return res.status(502).json({ error: 'Account created, but we could not send the confirmation email. Tap "Resend" on the sign-in page.' });
  return res.status(200).json({ ok: true, userId: data.user?.id });
}

/** POST /api/auth/resend — re-sends a confirmation / sign-in link. Same response whether or not the email exists. */
export async function authResend(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!adminConfigured) return res.status(500).json({ error: 'Server not configured' });
  const { email } = body(req);
  if (!validEmail(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (!allowAuthEmail(req, email, 'resend')) return res.status(200).json({ ok: true });
  try {
    const { data } = await admin.auth.admin.generateLink({ type: 'magiclink', email: email.trim(), options: { redirectTo: `${SITE}/auth/callback` } });
    if (data?.properties?.action_link) {
      const sent = await sendVerification(email.trim(), data.properties.action_link, '');
      if (!sent.ok) await viaSupabase('login', email.trim());
    }
  } catch (e) { console.error('resend failed:', e); }
  return res.status(200).json({ ok: true });
}

/** POST /api/auth/forgot — password reset email through Brevo. Same response whether or not the email exists. */
export async function authForgot(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!adminConfigured) return res.status(500).json({ error: 'Server not configured' });
  const { email } = body(req);
  if (!validEmail(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (!allowAuthEmail(req, email, 'forgot')) return res.status(200).json({ ok: true });
  try {
    const { data } = await admin.auth.admin.generateLink({ type: 'recovery', email: email.trim(), options: { redirectTo: `${SITE}/reset-password` } });
    const link = data?.properties?.action_link;
    if (link) {
      const sent = await sendEmail(email.trim(), 'Reset your CASTIGE password', layout('Reset your password',
        `<p>We got a request to reset your CASTIGE password. Tap the button below to choose a new one.</p>
         <p style="font-size:13px;color:#6b7686">If you didn't ask for this, you can ignore this email — your password won't change.</p>`,
        { label: 'Choose a new password', path: link }));
      if (!sent.ok) await viaSupabase('recovery', email.trim());
    }
  } catch (e) { console.error('forgot failed:', e); }
  return res.status(200).json({ ok: true });
}
