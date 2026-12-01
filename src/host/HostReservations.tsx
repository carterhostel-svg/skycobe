import React, { useState } from 'react';
import { CalendarCheck, Phone } from 'lucide-react';
import { HostPage, Empty, money } from './ui';
import { useHostBookings, useHostListings } from './useHost';

const FILTERS = ['All', 'Confirmed', 'Pending Payment'] as const;

const tone = (status: string) =>
  status === 'Confirmed'
    ? { bg: 'var(--color-accent-muted)', fg: 'var(--color-accent-ink)' }
    : status === 'Payment Failed'
    ? { bg: 'var(--color-error-muted)', fg: 'var(--color-error)' }
    : { bg: 'color-mix(in srgb, var(--color-warning) 14%, var(--color-surface))', fg: 'var(--color-warning)' };

export const HostReservations: React.FC = () => {
  const listings = useHostListings();
  const { bookings, loading, unavailable } = useHostBookings();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');

  const nameOf = (id: string) => listings.find((l) => String(l.dbId || l.id) === id)?.name || 'Listing';
  const visible = bookings.filter((b) => b.status !== 'Payment Failed');
  const list = filter === 'All' ? visible : visible.filter((b) => b.status === filter);

  return (
    <HostPage title="Reservations" subtitle="Students who have booked your rooms.">
      <div className="flex gap-2 overflow-x-auto hide-scrollbar">
        {FILTERS.map((f) => (
          <button key={f} type="button" className="sk-chip" data-active={filter === f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>
        ))}
      </div>

      {unavailable ? (
        <Empty icon={<CalendarCheck size={44} strokeWidth={1.5} />} title="Reservations aren't available yet"
          text="Run supabase/migrations/20261129000200_host_bookings_link.sql in your Supabase project to let hosts see bookings for their hostels." />
      ) : loading ? (
        <div className="sk-card h-40 animate-pulse" />
      ) : list.length === 0 ? (
        <Empty icon={<CalendarCheck size={44} strokeWidth={1.5} />} title={visible.length ? 'Nothing here' : 'No reservations yet'}
          text={visible.length ? 'No reservations match this filter.' : 'When a student pays for one of your rooms, it will show up here.'} />
      ) : (
        <div className="flex flex-col gap-3">
          {list.map((b) => {
            const t = tone(b.status);
            return (
              <article key={b.id} className="sk-card p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-[17px] font-bold truncate">{b.studentName}</h3>
                    <p className="text-[14px] text-[var(--color-text-secondary)] truncate">{nameOf(b.hostelId)} · {b.roomType}</p>
                  </div>
                  <span className="shrink-0 h-7 px-3 rounded-full text-[12px] font-semibold inline-flex items-center" style={{ background: t.bg, color: t.fg }}>{b.status}</span>
                </div>
                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[14px]">
                  {[['Reference', b.bookingRef], ['Term', b.semester], ['Gender', b.gender ? b.gender[0].toUpperCase() + b.gender.slice(1) : '—'], ['You receive', b.hostAmount != null ? money(b.hostAmount) : '—']].map(([k, v]) => (
                    <div key={k} className="min-w-0"><dt className="text-[12px] text-[var(--color-text-secondary)]">{k}</dt><dd className="font-semibold truncate tabular-nums">{v}</dd></div>
                  ))}
                </dl>
                {b.studentPhone && (
                  <a href={`tel:${b.studentPhone}`} className="flex items-center gap-1.5 text-[14px] font-semibold text-[var(--color-accent-ink)]"><Phone size={15} /> {b.studentPhone}</a>
                )}
              </article>
            );
          })}
        </div>
      )}
    </HostPage>
  );
};
