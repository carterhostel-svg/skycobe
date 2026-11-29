import React, { useState } from 'react';
import { BedDouble, CalendarDays, Copy, DoorOpen, MapPin, QrCode, Trash2 } from 'lucide-react';
import type { HostelBooking } from '../types';
import { formatPrice } from '../lib/formatPrice';

type Status = HostelBooking['status'];

const STATUS_STYLE: Record<Status, { dot: string; bg: string; fg: string }> = {
  Confirmed: { dot: 'var(--color-accent)', bg: 'var(--color-accent-muted)', fg: 'var(--color-accent-ink)' },
  'Pending Review': {
    dot: 'var(--color-warning)',
    bg: 'color-mix(in srgb, var(--color-warning) 14%, var(--color-surface))',
    fg: 'var(--color-warning)',
  },
  'Checked In': {
    dot: 'var(--color-info)',
    bg: 'color-mix(in srgb, var(--color-info) 14%, var(--color-surface))',
    fg: 'var(--color-info)',
  },
};

interface Props {
  booking: HostelBooking;
  onViewVoucher: () => void;
  onCancel: () => void;
  onCopyRef?: (ref: string) => void;
}

const Detail: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({ icon, label, value }) => (
  <div className="flex flex-col gap-1 min-w-0 px-4 py-3.5">
    <span className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--color-text-secondary)]">
      <span className="text-[var(--color-accent)] shrink-0">{icon}</span>
      {label}
    </span>
    <span className="text-[15px] font-semibold truncate" title={value}>{value || '—'}</span>
  </div>
);

export const ReservationCard: React.FC<Props> = ({ booking, onViewVoucher, onCancel, onCopyRef }) => {
  const [confirming, setConfirming] = useState(false);
  const st = STATUS_STYLE[booking.status] ?? STATUS_STYLE.Confirmed;
  const balance = Math.max(booking.totalPrice - booking.depositPaid, 0);

  const copyRef = async () => {
    try {
      await navigator.clipboard.writeText(booking.bookingRef);
      onCopyRef?.(booking.bookingRef);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <article className="sk-card overflow-hidden flex flex-col">
      {/* Header: photo, status, name, location */}
      <div className="relative h-40 sm:h-44 bg-[var(--color-surface-2)]">
        <img src={booking.propertyImg} alt={booking.propertyName} className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

        <span
          className="absolute top-3 left-3 inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-[12px] font-semibold"
          style={{ background: st.bg, color: st.fg }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: st.dot }} />
          {booking.status}
        </span>

        <div className="absolute bottom-3 left-4 right-4 text-white">
          <h3 className="text-[19px] font-bold leading-tight truncate">{booking.propertyName}</h3>
          <p className="flex items-center gap-1 text-[13px] text-white/85 mt-0.5">
            <MapPin size={13} className="shrink-0" />
            <span className="truncate">{booking.propertyLoc}</span>
          </p>
        </div>
      </div>

      {/* Booking reference */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[var(--color-surface-2)]">
        <div className="min-w-0">
          <span className="block text-[11px] font-medium uppercase tracking-wider text-[var(--color-text-secondary)]">Booking ref</span>
          <span className="block text-[15px] font-bold tabular-nums tracking-wide truncate">{booking.bookingRef}</span>
        </div>
        <button type="button" onClick={copyRef} className="sk-iconbtn sk-iconbtn-round" aria-label="Copy booking reference" title="Copy reference">
          <Copy size={16} />
        </button>
      </div>

      {/* Stay details */}
      <div className="grid grid-cols-1 min-[420px]:grid-cols-3 divide-y min-[420px]:divide-y-0 min-[420px]:divide-x divide-[var(--color-surface-2)]">
        <Detail icon={<BedDouble size={14} />} label="Room" value={booking.roomType} />
        <Detail icon={<CalendarDays size={14} />} label="Term" value={booking.semester} />
        <Detail icon={<DoorOpen size={14} />} label="Check-in" value={booking.checkInDate} />
      </div>

      {/* Payment summary */}
      <dl className="grid grid-cols-3 gap-px bg-[var(--color-surface-2)] border-y border-[var(--color-surface-2)]">
        {[
          ['Semester rent', formatPrice(booking.totalPrice, ''), false],
          ['Deposit paid', formatPrice(booking.depositPaid, ''), false],
          ['Balance due', formatPrice(balance, ''), balance > 0],
        ].map(([k, v, emphasise]) => (
          <div key={k as string} className="bg-[var(--color-surface)] px-4 py-3.5 min-w-0">
            <dt className="text-[12px] font-medium text-[var(--color-text-secondary)] truncate">{k as string}</dt>
            <dd
              className={`mt-1 text-[16px] font-bold tabular-nums truncate ${emphasise ? 'text-[var(--color-accent-ink)]' : ''}`}
            >
              {v as string}
            </dd>
          </div>
        ))}
      </dl>

      {/* Actions */}
      <div className="flex items-center gap-3 p-4">
        {confirming ? (
          <>
            <p className="flex-1 text-[14px] text-[var(--color-text-secondary)] leading-snug">Cancel this reservation?</p>
            <button type="button" className="sk-btn sk-btn-sm sk-btn-soft" onClick={() => setConfirming(false)}>Keep</button>
            <button type="button" className="sk-btn sk-btn-sm sk-btn-danger-soft" onClick={onCancel}>Yes, cancel</button>
          </>
        ) : (
          <>
            <button type="button" className="sk-btn sk-btn-sm sk-btn-danger-soft" onClick={() => setConfirming(true)}>
              <Trash2 size={16} />
              Cancel
            </button>
            <button type="button" className="sk-btn sk-btn-sm flex-1" onClick={onViewVoucher}>
              <QrCode size={16} />
              View room voucher
            </button>
          </>
        )}
      </div>
    </article>
  );
};
