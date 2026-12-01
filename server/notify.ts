import { admin, adminConfigured } from './supabaseAdmin.js';
import { sendEmail, layout } from './email.js';

export type NotificationType = 'booking' | 'payment' | 'message' | 'system' | 'promo';

/** Create an in-app notification and (optionally) email the user. Never throws. */
export async function notifyUser(opts: {
  userId: string;
  email?: string | null;
  type: NotificationType;
  title: string;
  message: string;
  bodyHtml?: string;
  cta?: { label: string; path: string };
  sendMail?: boolean;
}) {
  if (adminConfigured) {
    const { error } = await admin.from('notifications').insert({
      user_id: opts.userId, type: opts.type, title: opts.title, message: opts.message,
    });
    if (error) console.error('notification insert failed:', error.message);
  }
  if (opts.sendMail !== false && opts.email) {
    await sendEmail(opts.email, opts.title, layout(opts.title, opts.bodyHtml || `<p>${opts.message}</p>`, opts.cta));
  }
}
