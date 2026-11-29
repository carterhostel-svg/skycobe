import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAppContext } from '../context/AppContext';
import { isRealUser } from '../lib/auth';

/** Fires the (server-side, once-only) welcome email the first time a real user is signed in — any sign-in method. */
export const WelcomeNotifier = () => {
  const { user } = useAppContext();
  useEffect(() => {
    if (!isRealUser(user)) return;
    const key = `skycobe_welcome_checked_${user.id}`;
    try { if (localStorage.getItem(key)) return; } catch {}
    (async () => {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) return;
      try {
        const r = await fetch('/api/welcome', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
        if (r.ok) { try { localStorage.setItem(key, '1'); } catch {} }
      } catch {}
    })();
  }, [user?.id]);
  return null;
};
