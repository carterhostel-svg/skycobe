import { PROPERTIES } from '../data';
import React, { useEffect, useState } from 'react';
import { BedDouble, CalendarDays, Copy, DoorOpen, MapPin, Phone, QrCode, ShieldCheck, Trash2, User, X } from 'lucide-react';
import type { HostelBooking } from '../types';
import { formatPrice } from '../lib/formatPrice';
import { StatusBadge } from './ReservationCard';
import { GlassButton } from './GlassButton';

interface Props {
  booking: HostelBooking;
  onClose: () => void;
  onCancel: () => void;
  onCopyRef?: (ref: string) => void;
}

const Row: React.FC<{ icon?: React.ReactNode; label: string; value: string; strong?: boolean }> = ({ icon, label, value, strong }) => (
  <div className="flex items-center justify-between gap-4 px-4 py-3 text-[15px]">
    <span className="flex items-center gap-2 text-[var(--color-text-secondary)] shrink-0">
      {icon && <span className="text-[var(--color-accent)]">{icon}</span>}
      {label}
    </span>
    <span className={`text-right min-w-0 truncate ${strong ? 'font-bold text-[var(--color-accent-ink)]' : 'font-semibold'}`} title={value}>{value || '—'}</span>
  </div>
);

const Group: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="flex flex-col gap-2">
    <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] px-1">{title}</h4>
    <div className="sk-list">{children}</div>
  </section>
);

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const ReservationModal: React.FC<Props> = ({ booking, onClose, onCancel, onCopyRef }) => {
  const [confirming, setConfirming] = useState(false);
  const balance = Math.max(booking.totalPrice - booking.depositPaid, 0);

  // Esc to close + lock page scroll while open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const copyRef = async () => {
    try {
      await navigator.clipboard.writeText(booking.bookingRef);
      onCopyRef?.(booking.bookingRef);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div
      className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center sm:p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Reservation at ${booking.propertyName}`}
    >
      <div
        className="relative w-full max-w-md max-h-[92dvh] flex flex-col bg-[var(--color-modal-bg)] rounded-t-[var(--radius-sheet)] sm:rounded-[var(--radius-sheet)] shadow-[var(--shadow-float-val)] overflow-hidden animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="grid grid-cols-[48px_1fr_48px] items-center px-3 py-2 shrink-0">
          <span />
          <h3 className="text-[18px] font-semibold text-center">Reservation details</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="sk-iconbtn justify-self-end">
            <X size={22} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto px-5 sm:px-6 pb-4 flex flex-col gap-5">
          {/* Hostel */}
          <div className="flex items-center gap-3.5">
            <img src={booking.propertyImg || PROPERTIES.find((p) => p.id === booking.propertyId)?.img} alt="" className="w-16 h-16 rounded-[var(--radius-input)] object-cover shrink-0 bg-[var(--color-surface-2)]" />
            <div className="min-w-0 flex-1">
              <h4 className="text-[17px] font-bold leading-snug truncate">{booking.propertyName}</h4>
              <p className="flex items-center gap-1 text-[14px] text-[var(--color-text-secondary)] mt-0.5">
                <MapPin size={14} className="shrink-0 text-[var(--color-accent)]" />
                <span className="truncate">{booking.propertyLoc}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <StatusBadge status={booking.status} />
            <span className="sk-badge"><ShieldCheck size={13} /> Verified allocation</span>
          </div>

          {/* Voucher */}
          <div className="flex flex-col items-center text-center sk-card !shadow-none bg-[var(--color-surface-2)] py-5 px-4">
            <div className="p-3 bg-[var(--color-surface)] rounded-[var(--radius-card)] shadow-[var(--shadow-card-val)] mb-3">
              <div className="w-28 h-28 bg-[var(--color-island-bg)] rounded-lg flex items-center justify-center text-white">
                <QrCode size={88} />
              </div>
            </div>
            <span className="text-[12px] font-medium uppercase tracking-wider text-[var(--color-text-secondary)]">Booking ref</span>
            <div className="inline-flex items-center gap-2.5 mt-1.5 px-4 h-11 rounded-full bg-[var(--color-surface)] text-[var(--color-accent-ink)] text-[18px] font-bold tabular-nums tracking-wide">
              <span>{booking.bookingRef}</span>
              <button type="button" onClick={copyRef} className="hover:opacity-70 cursor-pointer" title="Copy reference" aria-label="Copy booking reference">
                <Copy size={16} />
              </button>
            </div>
          </div>

          <Group title="Stay">
            <Row icon={<BedDouble size={16} />} label="Room" value={booking.roomType} />
            <Row icon={<CalendarDays size={16} />} label="Term" value={booking.semester} />
            <Row icon={<DoorOpen size={16} />} label="Check-in" value={booking.checkInDate} />
            <Row label="Booked on" value={formatDate(booking.bookedAt)} />
          </Group>

          <Group title="Student">
            <Row icon={<User size={16} />} label="Name" value={booking.studentName} />
            <Row label="Student ID" value={booking.studentId} />
            <Row icon={<Phone size={16} />} label="Phone" value={booking.studentPhone} />
          </Group>

          <Group title="Payment">
            <Row label="Semester rent" value={formatPrice(booking.totalPrice, '')} />
            <Row label="Deposit paid" value={formatPrice(booking.depositPaid, '')} />
            <Row label="Balance due" value={formatPrice(balance, '')} strong={balance > 0} />
          </Group>
        </div>

        {/* Footer actions */}
        <div className="shrink-0 flex items-center gap-3 p-4 sm:px-6 bg-[var(--color-modal-bg)] border-t border-[var(--color-surface-2)]">
          {booking.status === 'Cancelled' || booking.status === 'Checked In' ? (
            <GlassButton type="button" className="sk-btn sk-btn-sm flex-1" onClick={onClose}>Done</GlassButton>
          ) : confirming ? (
            <>
              <p className="flex-1 text-[14px] text-[var(--color-text-secondary)] leading-snug">Cancel this reservation?</p>
              <GlassButton type="button" className="sk-btn sk-btn-sm sk-btn-soft" onClick={() => setConfirming(false)}>Keep</GlassButton>
              <GlassButton type="button" className="sk-btn sk-btn-sm sk-btn-danger-soft" onClick={onCancel}>Yes, cancel</GlassButton>
            </>
          ) : (
            <>
              <GlassButton type="button" className="sk-btn sk-btn-sm sk-btn-danger-soft" onClick={() => setConfirming(true)}>
                <Trash2 size={16} />
                Cancel
              </GlassButton>
              <GlassButton type="button" className="sk-btn sk-btn-sm flex-1" onClick={onClose}>Done</GlassButton>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
