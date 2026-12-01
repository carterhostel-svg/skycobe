import { PROPERTIES } from '../data';
import React from 'react';
import { CalendarDays, BedDouble, ChevronRight, MapPin } from 'lucide-react';
import type { HostelBooking } from '../types';
import { GlassButton } from './GlassButton';

type Status = HostelBooking['status'];

export const STATUS_STYLE: Record<Status, { dot: string; bg: string; fg: string }> = {
  Confirmed: { dot: 'var(--color-accent)', bg: 'var(--color-accent-muted)', fg: 'var(--color-accent-ink)' },
  'Pending Review': {
    dot: 'var(--color-warning)',
    bg: 'color-mix(in srgb, var(--color-warning) 14%, var(--color-surface))',
    fg: 'var(--color-warning)',
  },
  Cancelled: {
    dot: 'var(--color-error)',
    bg: 'color-mix(in srgb, var(--color-error) 12%, var(--color-surface))',
    fg: 'var(--color-error)',
  },
  'Checked In': {
    dot: 'var(--color-info)',
    bg: 'color-mix(in srgb, var(--color-info) 14%, var(--color-surface))',
    fg: 'var(--color-info)',
  },
};

export const StatusBadge: React.FC<{ status: Status; className?: string }> = ({ status, className = '' }) => {
  const st = STATUS_STYLE[status] ?? STATUS_STYLE.Confirmed;
  return (
    <span
      className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-[12px] font-semibold ${className}`}
      style={{ background: st.bg, color: st.fg }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: st.dot }} />
      {status}
    </span>
  );
};

interface Props {
  booking: HostelBooking;
  onOpen: () => void;
}

/** Compact face card: photo, status, name, location and a one-line summary. Everything else lives in ReservationModal. */
export const ReservationCard: React.FC<Props> = ({ booking, onOpen }) => (
  <article className="sk-card overflow-hidden flex flex-col">
    <button
      type="button"
      onClick={onOpen}
      className="group relative block w-full h-44 sm:h-48 text-left bg-[var(--color-surface-2)] cursor-pointer"
      aria-label={`View reservation details for ${booking.propertyName}`}
    >
      <img
        src={booking.propertyImg || PROPERTIES.find((p) => p.id === booking.propertyId)?.img}
        alt=""
        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
      <StatusBadge status={booking.status} className="absolute top-3 left-3" />
      <div className="absolute bottom-3 left-4 right-4 text-white">
        <h3 className="text-[19px] font-bold leading-tight truncate">{booking.propertyName}</h3>
        <p className="flex items-center gap-1 text-[13px] text-white/85 mt-0.5">
          <MapPin size={13} className="shrink-0" />
          <span className="truncate">{booking.propertyLoc}</span>
        </p>
      </div>
    </button>

    <div className="flex items-center gap-3 px-4 py-3.5">
      <div className="flex-1 min-w-0 flex flex-col gap-1 text-[14px] text-[var(--color-text-secondary)]">
        <span className="flex items-center gap-1.5 min-w-0">
          <BedDouble size={14} className="shrink-0 text-[var(--color-accent)]" />
          <span className="truncate">{booking.roomType}</span>
        </span>
        <span className="flex items-center gap-1.5 min-w-0">
          <CalendarDays size={14} className="shrink-0 text-[var(--color-accent)]" />
          <span className="truncate">{booking.semester}</span>
        </span>
      </div>
      <GlassButton type="button" className="sk-btn sk-btn-sm shrink-0" onClick={onOpen}>
        View details
        <ChevronRight size={16} />
      </GlassButton>
    </div>
  </article>
);
