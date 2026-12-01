import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';
import { isRealUser } from './auth';
import { useAppContext } from '../context/AppContext';

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  createdAt: string;
  isRead: boolean;
}

const map = (r: any): AppNotification => ({
  id: r.id, type: r.type || 'system', title: r.title, message: r.message, createdAt: r.created_at, isRead: !!r.is_read,
});

let channelCounter = 0;

/** The signed-in user's real notifications from the database, kept live. Nobody ever sees fake ones. */
export function useNotifications() {
  const { user } = useAppContext();
  const uid: string | null = isRealUser(user) ? user.id : null;
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(Boolean(uid));
  const [error, setError] = useState(false);
  const alive = useRef(true);

  const load = useCallback(async () => {
    if (!uid) { setItems([]); setLoading(false); return; }
    setLoading(true);
    const { data, error: e } = await supabase.from('notifications').select('*')
      .eq('user_id', uid).order('created_at', { ascending: false }).limit(100);
    if (!alive.current) return;
    if (e) { setError(true); setLoading(false); return; }
    setError(false); setItems((data || []).map(map)); setLoading(false);
  }, [uid]);

  useEffect(() => {
    alive.current = true;
    load();
    if (!uid) return () => { alive.current = false; };
    const ch = supabase.channel(`notifs-${uid}-${++channelCounter}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${uid}` },
        (p: any) => setItems((prev) => (prev.some((n) => n.id === p.new.id) ? prev : [map(p.new), ...prev])))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'notifications', filter: `user_id=eq.${uid}` },
        (p: any) => setItems((prev) => prev.map((n) => (n.id === p.new.id ? map(p.new) : n))))
      .subscribe();
    return () => { alive.current = false; supabase.removeChannel(ch); };
  }, [uid, load]);

  const setRead = useCallback(async (id: string, isRead: boolean) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead } : n)));
    const { error: e } = await supabase.from('notifications').update({ is_read: isRead }).eq('id', id);
    if (e) setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: !isRead } : n)));
    return !e;
  }, []);

  const markAllRead = useCallback(async () => {
    if (!uid) return false;
    const before = items;
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    const { error: e } = await supabase.from('notifications').update({ is_read: true }).eq('user_id', uid).eq('is_read', false);
    if (e) { setItems(before); return false; }
    return true;
  }, [uid, items]);

  const remove = useCallback(async (id: string) => {
    const before = items;
    setItems((prev) => prev.filter((n) => n.id !== id));
    const { error: e } = await supabase.from('notifications').delete().eq('id', id);
    if (e) { setItems(before); return false; }
    return true;
  }, [items]);

  return { signedIn: Boolean(uid), items, loading, error, unread: items.filter((n) => !n.isRead).length, reload: load, setRead, markAllRead, remove };
}
