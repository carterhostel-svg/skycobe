import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CalendarCheck, CheckCheck, CreditCard, Info, MessageSquare, ShieldCheck, Tag, Trash2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { PageHeader } from '../components/layout/PageHeader';
import { GlassButton } from '../components/GlassButton';
import { SignInBanner } from '../components/SignInBanner';
import { useNotifications, type AppNotification } from '../lib/useNotifications';
import { isOwner } from '../types/roles';

const TYPE_STYLE: Record<string, { icon: React.ReactNode; tint: string }> = {
  booking: { icon: <CalendarCheck size={20} />, tint: 'var(--color-accent)' },
  payment: { icon: <CreditCard size={20} />, tint: 'var(--color-accent)' },
  message: { icon: <MessageSquare size={20} />, tint: 'var(--color-info)' },
  system: { icon: <ShieldCheck size={20} />, tint: 'var(--color-info)' },
  promo: { icon: <Tag size={20} />, tint: 'var(--color-warning)' },
};

function timeAgo(iso: string): string {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days} ${days === 1 ? 'day' : 'days'} ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

const dayKey = (iso: string) => {
  const d = new Date(iso), t = new Date();
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const y = new Date(); y.setDate(t.getDate() - 1);
  return same(d, t) ? 'Today' : same(d, y) ? 'Yesterday' : 'Earlier';
};

export const Notifications: React.FC = () => {
  const navigate = useNavigate();
  const { showToast, profile } = useAppContext();
  const { signedIn, items, loading, error, unread, reload, setRead, markAllRead, remove } = useNotifications();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const list = filter === 'unread' ? items.filter((n) => !n.isRead) : items;
  const groups = useMemo(() => {
    const order = ['Today', 'Yesterday', 'Earlier'];
    const map = new Map<string, AppNotification[]>();
    list.forEach((n) => { const k = dayKey(n.createdAt); map.set(k, [...(map.get(k) || []), n]); });
    return order.filter((k) => map.has(k)).map((k) => ({ label: k, rows: map.get(k)! }));
  }, [list]);

  const target = (n: AppNotification): string | null => {
    if (n.type === 'booking' || n.type === 'payment') return isOwner(profile?.role) ? '/host/reservations' : '/bookings';
    return null;
  };

  const open = async (n: AppNotification) => {
    if (!n.isRead) setRead(n.id, true);
    const to = target(n);
    if (to) navigate(to);
  };

  const onMarkAll = async () => {
    const ok = await markAllRead();
    showToast(ok ? 'All notifications marked as read' : 'Could not update. Please try again.');
  };

  const onDelete = async (id: string) => {
    const ok = await remove(id);
    showToast(ok ? 'Notification removed' : 'Could not remove it. Please try again.');
  };

  return (
    <div className="w-full min-h-screen bg-[var(--color-bg)] text-[var(--color-text-primary)] animate-fadeIn">
      <PageHeader title="Notifications" showBackButton onBack={() => navigate(-1)} />
      <div className="max-w-2xl mx-auto px-[var(--page-gutter)] pt-2 pb-32 flex flex-col gap-5">
        {!signedIn ? (
          <SignInBanner />
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <div className="flex gap-2" role="tablist" aria-label="Filter notifications">
                <button type="button" className="sk-chip" data-active={filter === 'all'} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>All</button>
                <button type="button" className="sk-chip" data-active={filter === 'unread'} aria-pressed={filter === 'unread'} onClick={() => setFilter('unread')}>
                  Unread{unread > 0 ? ` (${unread})` : ''}
                </button>
              </div>
              {unread > 0 && (
                <GlassButton type="button" className="sk-btn sk-btn-sm sk-btn-soft" onClick={onMarkAll}>
                  <CheckCheck size={16} /> Mark all read
                </GlassButton>
              )}
            </div>

            {loading ? (
              <div className="sk-card py-10 px-6 text-center text-[14px] text-[var(--color-text-secondary)]">Loading your notifications…</div>
            ) : error ? (
              <div className="sk-card py-10 px-6 text-center flex flex-col items-center gap-3">
                <p className="text-[14px] text-[var(--color-text-secondary)]">We couldn’t load your notifications.</p>
                <GlassButton type="button" className="sk-btn" onClick={reload}>Try again</GlassButton>
              </div>
            ) : list.length === 0 ? (
              <div className="sk-card py-10 px-6 text-center flex flex-col items-center gap-2">
                <Bell size={44} strokeWidth={1.5} className="text-[var(--color-accent)]" />
                <h2 className="text-[17px] font-semibold">{items.length === 0 ? 'No notifications yet' : 'You’re all caught up'}</h2>
                <p className="text-[14px] text-[var(--color-text-secondary)] max-w-sm leading-relaxed">
                  {items.length === 0 ? 'Payment receipts, booking updates and important messages will show up here.' : 'You have no unread notifications.'}
                </p>
              </div>
            ) : (
              groups.map((g) => (
                <section key={g.label} aria-label={g.label} className="flex flex-col gap-2">
                  <h2 className="px-1 text-[13px] font-semibold text-[var(--color-text-secondary)]">{g.label}</h2>
                  <div className="sk-list">
                    {g.rows.map((n) => {
                      const st = TYPE_STYLE[n.type] || { icon: <Info size={20} />, tint: 'var(--color-text-secondary)' };
                      return (
                        <div key={n.id} className="flex items-start gap-3 p-4 bg-[var(--color-card-bg)]">
                          <button type="button" onClick={() => open(n)} className="flex flex-1 min-w-0 items-start gap-3 text-left cursor-pointer" aria-label={`${n.title}. ${n.isRead ? 'Read' : 'Unread'}`}>
                            <span className="w-11 h-11 shrink-0 flex items-center justify-center rounded-[var(--radius-tile)]"
                              style={{ background: `color-mix(in srgb, ${st.tint} 14%, var(--color-card-bg))`, color: st.tint }}>
                              {st.icon}
                            </span>
                            <span className="flex-1 min-w-0">
                              <span className="flex items-center gap-2">
                                <span className={`text-[15px] truncate ${n.isRead ? 'font-medium' : 'font-bold'}`}>{n.title}</span>
                                {!n.isRead && <span className="w-2 h-2 rounded-full shrink-0 bg-[var(--color-accent)]" aria-hidden />}
                              </span>
                              <span className="block text-[14px] leading-snug text-[var(--color-text-secondary)] mt-0.5">{n.message}</span>
                              <span className="block text-[12px] text-[var(--color-text-secondary)] mt-1.5" title={new Date(n.createdAt).toLocaleString()}>{timeAgo(n.createdAt)}</span>
                            </span>
                          </button>
                          <button type="button" onClick={() => onDelete(n.id)} className="sk-iconbtn shrink-0 text-[var(--color-text-secondary)]" aria-label="Remove notification">
                            <Trash2 size={17} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
};
