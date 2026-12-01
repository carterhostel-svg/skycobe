import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarCheck } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { PageHeader } from '../components/layout/PageHeader';
import { ReservationCard } from '../components/ReservationCard';
import { ReservationModal } from '../components/ReservationModal';
import type { HostelBooking } from '../types';
import { isRealUser } from '../lib/auth';
import { cancelBookingOnServer, fetchMyBookings } from '../lib/bookingsApi';
import { GlassButton } from '../components/GlassButton';

const FILTERS: Array<'All' | HostelBooking['status']> = ['All', 'Confirmed', 'Pending Review', 'Checked In', 'Cancelled'];

export const Bookings: React.FC = () => {
  const navigate = useNavigate();
  const { bookings: localBookings, cancelBooking, showToast, user, properties } = useAppContext();
  const real = isRealUser(user);
  const [remote, setRemote] = useState<HostelBooking[]>([]);
  const [loading, setLoading] = useState(real);
  const [loadError, setLoadError] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');

  const load = useCallback(async () => {
    if (!real) { setLoading(false); return; }
    try { setRemote(await fetchMyBookings(user.id, properties)); setLoadError(false); }
    catch { setLoadError(true); }
    finally { setLoading(false); }
  }, [real, user?.id, properties]);
  useEffect(() => { load(); }, [load]);

  const bookings = real ? remote : localBookings;
  const active = bookings.find((x) => x.id === activeId) ?? null;
  const list = filter === 'All' ? bookings : bookings.filter((b) => b.status === filter);

  const handleCancel = async (b: HostelBooking) => {
    try {
      if (real) { await cancelBookingOnServer(b.id); await load(); } else { cancelBooking(b.id); }
      setActiveId(null);
      showToast(`Reservation at ${b.propertyName} cancelled`);
    } catch (e: any) {
      showToast(e?.message || 'Could not cancel. Please try again.');
    }
  };

  return (
    <div className="w-full min-h-screen bg-[var(--color-bg)] text-[var(--color-text-primary)] animate-fadeIn">
      <PageHeader title="My bookings" showBackButton onBack={() => navigate(-1)} />
      <div className="max-w-2xl mx-auto px-[var(--page-gutter)] pt-2 pb-32 flex flex-col gap-5">
        <div className="flex gap-2 overflow-x-auto hide-scrollbar" role="tablist" aria-label="Filter bookings">
          {FILTERS.map((f) => (
            <button key={f} type="button" className="sk-chip" data-active={filter === f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="sk-card py-10 px-6 text-center text-[14px] text-[var(--color-text-secondary)]">Loading your bookings…</div>
        ) : loadError ? (
          <div className="sk-card py-10 px-6 text-center flex flex-col items-center gap-3">
            <p className="text-[14px] text-[var(--color-text-secondary)]">We couldn’t load your bookings.</p>
            <GlassButton type="button" className="sk-btn" onClick={load}>Try again</GlassButton>
          </div>
        ) : list.length === 0 ? (
          <div className="sk-card py-10 px-6 text-center flex flex-col items-center gap-2">
            <CalendarCheck size={44} strokeWidth={1.5} className="text-[var(--color-accent)]" />
            <h2 className="text-[17px] font-semibold">{bookings.length === 0 ? 'No bookings yet' : 'Nothing here'}</h2>
            <p className="text-[14px] text-[var(--color-text-secondary)] max-w-sm leading-relaxed">
              {bookings.length === 0 ? 'Reserve a verified hostel room and it will show up here.' : 'No bookings match this filter.'}
            </p>
            {bookings.length === 0 && (
              <GlassButton type="button" className="sk-btn mt-3" onClick={() => navigate('/explore')}>Find a hostel</GlassButton>
            )}
          </div>
        ) : (
          list.map((b) => (
            <ReservationCard key={b.id} booking={b} onOpen={() => setActiveId(b.id)} />
          ))
        )}
      </div>
      {active && (
        <ReservationModal
          booking={active}
          onClose={() => setActiveId(null)}
          onCancel={() => handleCancel(active)}
          onCopyRef={(ref) => showToast(`Booking ref ${ref} copied`)}
        />
      )}
    </div>
  );
};
