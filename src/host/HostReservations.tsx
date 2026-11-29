import React, { useState } from 'react';
import { CalendarCheck, Phone } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { GlassButton } from '../components/GlassButton';
import { StatusBadge } from '../components/ReservationCard';
import { setBookingStatus, type HostBooking } from '../lib/hostApi';
import { HostPage, Empty, money } from './ui';
import { useHostBookings, useHostListings } from './useHost';

const FILTERS = ['All', 'Pending Review', 'Confirmed', 'Checked In'] as const;

export const HostReservations: React.FC = () => {
  const { showToast } = useAppContext();
  const listings = useHostListings();
  const { bookings, loading, unavailable, refresh } = useHostBookings();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');
  const [busyId, setBusyId] = useState<string | null>(null);

  const nameOf = (id: string) => listings.find((l) => String(l.dbId || l.id) === id)?.name || 'Listing';
  const list = filter === 'All' ? bookings : bookings.filter((b) => b.status === filter);

  const advance = async (b: HostBooking, to: HostBooking['status']) => {
    setBusyId(b.id);
    try {
      await setBookingStatus(b.id, to);
      showToast(to === 'Checked In' ? `${b.studentName} checked in` : `Reservation ${b.bookingRef} confirmed`);
      refresh();
    } catch (e: any) {
      showToast('Update failed: ' + (e?.message || 'unknown error'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <HostPage title="Reservations" subtitle="Review and manage student bookings.">
      <div className="flex gap-2 overflow-x-auto hide-scrollbar">
        {FILTERS.map((f) => (
          <button key={f} type="button" className="sk-chip" data-active={filter === f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>
        ))}
      </div>

      {unavailable ? (
        <Empty icon={<CalendarCheck size={44} strokeWidth={1.5} />} title="Reservations aren't set up yet"
          text="Run the migration supabase/migrations/20261129000000_create_bookings.sql in your Supabase project. New student bookings will then appear here." />
      ) : loading ? (
        <div className="sk-card h-40 animate-pulse" />
      ) : list.length === 0 ? (
        <Empty icon={<CalendarCheck size={44} strokeWidth={1.5} />} title={bookings.length ? 'Nothing here' : 'No reservations yet'}
          text={bookings.length ? 'No reservations match this filter.' : 'When a student reserves one of your rooms, it will show up here.'} />
      ) : (
        <div className="flex flex-col gap-3">
          {list.map((b) => {
            const balance = Math.max(b.totalPrice - b.depositPaid, 0);
            return (
              <article key={b.id} className="sk-card p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-[17px] font-bold truncate">{b.studentName}</h3>
                    <p className="text-[14px] text-[var(--color-text-secondary)] truncate">{nameOf(b.hostelId)} · {b.roomType}</p>
                  </div>
                  <StatusBadge status={b.status} className="shrink-0" />
                </div>
                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[14px]">
                  {[['Reference', b.bookingRef], ['Check-in', b.checkInDate], ['Paid', money(b.depositPaid)], ['Balance', money(balance)]].map(([k, v]) => (
                    <div key={k} className="min-w-0"><dt className="text-[12px] text-[var(--color-text-secondary)]">{k}</dt><dd className="font-semibold truncate tabular-nums">{v}</dd></div>
                  ))}
                </dl>
                <div className="flex items-center gap-3">
                  <a href={`tel:${b.studentPhone}`} className="flex items-center gap-1.5 text-[14px] font-semibold text-[var(--color-accent-ink)] mr-auto"><Phone size={15} /> {b.studentPhone || 'No phone'}</a>
                  {b.status === 'Pending Review' && <GlassButton className="sk-btn sk-btn-sm" disabled={busyId === b.id} onClick={() => advance(b, 'Confirmed')}>Confirm</GlassButton>}
                  {b.status === 'Confirmed' && <GlassButton className="sk-btn sk-btn-sm" disabled={busyId === b.id} onClick={() => advance(b, 'Checked In')}>Check in</GlassButton>}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </HostPage>
  );
};
