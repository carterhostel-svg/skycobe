import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export const adminConfigured = Boolean(url && serviceKey);

export const admin = createClient(url || 'http://invalid.local', serviceKey || 'missing', {
  auth: { persistSession: false, autoRefreshToken: false },
});

/** Resolve the signed-in user from the "Authorization: Bearer <jwt>" header. */
export async function getUser(req: any): Promise<{ id: string; email: string | null } | null> {
  const header: string = req.headers?.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? null };
}
