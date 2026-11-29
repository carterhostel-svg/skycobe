import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarCheck, MapPin, Trash2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { PageHeader } from '../components/layout/PageHeader';
import { formatPrice } from '../lib/formatPrice';
import type { HostelBooking } from '../types';

const FILTERS: Array<'All' | HostelBooking['status']> = ['All', 'Confirmed', 'Pending Review', 'Checked In'];

export const Bookings: React.FC = () => {
  const navigate = useNavigate();
  const { bookings, cancelBooking, showToast } = useAppContext();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const list = filter === 'All' ? bookings : bookings.filter((b) => b.status === filter);

  const handleCancel = (b: HostelBooking) => {
    cancelBooking(b.id);
    setConfirmId(null);
    showToast(`Reservation at ${b.propertyName} cancelled`);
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

        {list.length === 0 ? (
          <div className="sk-card py-10 px-6 text-center flex flex-col items-center gap-2">
            <CalendarCheck size={44} strokeWidth={1.5} className="text-[var(--color-accent)]" />
            <h2 className="text-[17px] font-semibold">{bookings.length === 0 ? 'No bookings yet' : 'Nothing here'}</h2>
            <p className="text-[14px] text-[var(--color-text-secondary)] max-w-sm leading-relaxed">
              {bookings.length === 0 ? 'Reserve a verified hostel room and it will show up here.' : 'No bookings match this filter.'}
            </p>
            {bookings.length === 0 && (
              <button type="button" className="sk-btn mt-3" onClick={() => navigate('/explore')}>Find a hostel</button>
            )}
          </div>
        ) : (
          list.map((b) => (
            <article key={b.id} className="sk-card overflow-hidden">
              <div className="flex gap-4 p-4">
                <img src={b.propertyImg} alt={b.propertyName} className="w-24 h-24 rounded-[var(--radius-input)] object-cover shrink-0 bg-[var(--color-surface-2)]" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-[17px] font-semibold leading-snug">{b.propertyName}</h2>
                    <span className="sk-badge shrink-0">{b.status}</span>
                  </div>
                  <p className="text-[14px] text-[var(--color-text-secondary)] flex items-center gap-1 mt-1">
                    <MapPin size={14} className="shrink-0 text-[var(--color-accent)]" />
                    <span className="truncate">{b.propertyLoc}</span>
                  </p>
                  <p className="text-[13px] text-[var(--color-text-secondary)] mt-1.5">
                    Ref <span className="font-semibold text-[var(--color-text-primary)] tabular-nums">{b.bookingRef}</span>
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-3 gap-px bg-[var(--color-bg)] text-[14px]">
                {[['Room', b.roomType], ['Term', b.semester], ['Check-in', b.checkInDate]].map(([k, v]) => (
                  <div key={k} className="bg-[var(--color-surface)] px-4 py-3 min-w-0">
                    <dt className="text-[12px] text-[var(--color-text-secondary)]">{k}</dt>
                    <dd className="font-semibold truncate mt-0.5">{v}</dd>
                  </div>
                ))}
              </dl>

              <div className="flex items-center justify-between gap-3 p-4">
                <div>
                  <span className="text-[12px] text-[var(--color-text-secondary)] block">Semester rent</span>
                  <span className="text-[19px] font-bold tabular-nums">{formatPrice(b.totalPrice, '')}</span>
                </div>
                {confirmId === b.id ? (
                  <div className="flex items-center gap-2">
                    <button type="button" className="sk-btn sk-btn-sm sk-btn-soft" onClick={() => setConfirmId(null)}>Keep</button>
                    <button type="button" className="sk-btn sk-btn-sm sk-btn-danger-soft" onClick={() => handleCancel(b)}>Yes, cancel</button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <button type="button" className="sk-iconbtn text-[var(--color-error)] hover:bg-[var(--color-error-muted)]" aria-label={`Cancel reservation at ${b.propertyName}`} onClick={() => setConfirmId(b.id)}>
                      <Trash2 size={18} />
                    </button>
                    <button type="button" className="sk-btn sk-btn-sm" onClick={() => navigate('/profile')}>View voucher</button>
                  </div>
                )}
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
};
