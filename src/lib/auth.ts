import { supabase } from './supabase';

/** A real Supabase account (not the offline demo persona). Only real users can pay. */
export const isRealUser = (user: any): boolean =>
  Boolean(user?.id) && !String(user.id).startsWith('demo-');

/** Leave demo mode (if any) and open the sign-in page with a clean state. */
export function goToLogin(path: '/login' | '/signup' = '/login') {
  try { localStorage.removeItem('skycobe_demo_user'); } catch {}
  window.location.href = path;
}

export async function signOutAll() {
  try { await supabase.auth.signOut(); } catch {}
  try { localStorage.removeItem('skycobe_demo_user'); } catch {}
  window.location.href = '/';
}
