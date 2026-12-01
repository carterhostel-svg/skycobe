import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, CheckCircle2, ShieldCheck, MapPin, Award, ArrowRight, Copy, ChevronDown, Loader2 } from 'lucide-react';
import { ExtendedProperty } from '../data';
import { useAppContext } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { goToLogin } from '../lib/auth';
import { formatPrice } from '../lib/formatPrice';

import { GlassButton } from './GlassButton';
interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  property: ExtendedProperty | null;
  initialRoomType?: string;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  isOpen,
  onClose,
  property,
}) => {
  const { showToast, profile } = useAppContext();
  const navigate = useNavigate();

  const [selectedTierIndex, setSelectedTierIndex] = useState(0);
  const [semester, setSemester] = useState('First Semester (Academic Year 2026/2027)');
  const [roommatePref, setRoommatePref] = useState<'match' | 'friend' | 'single'>('match');
  const [friendId, setFriendId] = useState('');
  const [studentName, setStudentName] = useState(profile?.full_name || '');
  const [studentId, setStudentId] = useState('');
  const [studentPhone, setStudentPhone] = useState(profile?.phone || '');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<any>(null);

  useEffect(() => {
    if (profile?.full_name) setStudentName((v) => v || profile.full_name);
    if (profile?.phone) setStudentPhone((v) => v || profile.phone);
  }, [profile?.full_name, profile?.phone]);

  if (!isOpen || !property) return null;

  const dbRooms: any[] | null = (property as any).dbId && Array.isArray((property as any).rooms) && (property as any).rooms.length ? (property as any).rooms : null;
  const roomTiers: any[] = property.roomTiers || (dbRooms
    ? dbRooms.map((r: any) => ({ type: String(r.id), roomId: String(r.id), label: r.room_type, pricePerSem: Number(r.price), capacity: Number(r.capacity) || 1, dbRoom: true }))
    : [
        { type: '1-in-a-room', label: '1 in a Room (En-Suite)', pricePerSem: property.priceNum * 1.4, availableCount: 2, hasAc: true, hasBath: 'Private' },
        { type: '2-in-a-room', label: '2 in a Room (Standard)', pricePerSem: property.priceNum, availableCount: 4, hasAc: true, hasBath: 'Private' },
        { type: '4-in-a-room', label: '4 in a Room (Budget)', pricePerSem: property.priceNum * 0.65, availableCount: 8, hasAc: false, hasBath: 'Shared' },
      ]);

  const activeTier = roomTiers[selectedTierIndex] || roomTiers[0];
  const rentPrice = Math.round(activeTier.pricePerSem);
  const utilityDeposit = 350;
  const maintenanceFee = 150;
  const totalAmount = rentPrice + utilityDeposit + maintenanceFee;

  const handleConfirmReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        showToast('Please sign in to pay for a room.');
        goToLogin('/login');
        return;
      }
      const res = await fetch('/api/paystack/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          propertyId: property.id, hostelId: (property as any).dbId || null, roomId: activeTier.roomId || null, tierType: activeTier.type, semester,
          studentName, studentId, studentPhone,
        }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.authorization_url) throw new Error(j.error || 'Could not start payment');
      window.location.href = j.authorization_url; // Paystack checkout (card / MoMo / bank)
    } catch (err: any) {
      showToast(err.message || 'Payment could not be started');
      setSubmitting(false);
    }
  };

  const handleCopyCode = (code: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code);
      showToast('Booking voucher code copied!');
    }
  };

  const tierLabel = (type: string) =>
    type === '1-in-a-room' ? '1 in a room' : type === '2-in-a-room' ? '2 in a room' : '4 in a room';

  return (
    <div
      className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center sm:p-4 bg-black/55 backdrop-blur-[2px] overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Reserve a room"
    >
      <div
        className="relative w-full max-w-xl sk-on-white bg-[var(--color-modal-bg)] rounded-t-[24px] sm:rounded-[var(--radius-sheet)] shadow-[var(--shadow-float-val)] overflow-hidden sm:my-8 max-h-[94dvh] sm:max-h-none flex flex-col text-[var(--color-modal-text)] animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header — reference pattern: centered title, plain controls */}
        <div className="grid grid-cols-[48px_1fr_48px] items-center px-3 py-2 shrink-0">
          <span />
          <h2 className="text-[18px] font-medium text-center">
            {confirmedBooking ? 'Reservation confirmed' : 'Reserve a room'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="sk-iconbtn justify-self-end"
          >
            <X size={22} />
          </button>
        </div>

        <div className="overflow-y-auto">
        {confirmedBooking ? (
          <div className="p-5 sm:p-7 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-full bg-[var(--color-accent-muted)] text-[var(--color-accent)] flex items-center justify-center mb-4">
              <CheckCircle2 size={36} />
            </div>

            <h3 className="text-[22px] font-bold tracking-[-0.01em] mb-1.5">Room locked in</h3>
            <p className="text-[15px] text-[var(--color-modal-subtext)] max-w-md mb-6 leading-relaxed">
              Your room at <strong className="font-semibold text-[var(--color-modal-text)]">{property.name}</strong> is reserved for {semester}. Your room key voucher has been generated.
            </p>

            <div className="w-full rounded-[var(--radius-card)] bg-[var(--color-modal-inset)] text-left mb-6">
              <div className="flex items-center justify-between gap-3 p-4">
                <div>
                  <span className="text-[13px] text-[var(--color-modal-subtext)]">Booking reference</span>
                  <div className="text-[17px] font-bold flex items-center gap-2 mt-0.5 tabular-nums">
                    <span>{confirmedBooking.bookingRef}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(confirmedBooking.bookingRef)}
                      className="text-[var(--color-accent-ink)] hover:opacity-80 cursor-pointer"
                      title="Copy code"
                      aria-label="Copy booking reference"
                    >
                      <Copy size={15} />
                    </button>
                  </div>
                </div>
                <span className="sk-badge">Confirmed</span>
              </div>

              <div className="grid grid-cols-2 gap-3 px-4 pb-4 text-[14px]">
                <div>
                  <span className="text-[13px] text-[var(--color-modal-subtext)] block">Student</span>
                  <span className="font-semibold">{studentName}</span>
                  <span className="block text-[13px] text-[var(--color-modal-subtext)] tabular-nums">{studentId}</span>
                </div>
                <div>
                  <span className="text-[13px] text-[var(--color-modal-subtext)] block">Room</span>
                  <span className="font-semibold">{activeTier.label}</span>
                </div>
                <div>
                  <span className="text-[13px] text-[var(--color-modal-subtext)] block">Check-in</span>
                  <span className="font-semibold tabular-nums">{confirmedBooking.checkInDate}</span>
                </div>
                <div>
                  <span className="text-[13px] text-[var(--color-modal-subtext)] block">Total fee</span>
                  <span className="font-bold text-[var(--color-accent-ink)] tabular-nums">{formatPrice(totalAmount, '')}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 w-full">
              <GlassButton
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/profile');
                }}
                className="sk-btn sk-btn-block"
              >
                View in my bookings
                <ArrowRight size={18} />
              </GlassButton>
              <GlassButton type="button" onClick={onClose} className="sk-btn sk-btn-block sk-btn-soft">
                Continue browsing
              </GlassButton>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConfirmReservation} className="p-5 sm:p-7 flex flex-col gap-6">

            {/* Property summary */}
            <div className="rounded-[var(--radius-card)] bg-[var(--color-modal-inset)] flex items-center gap-3.5 p-3">
              <img
                src={property.img}
                alt={property.name}
                className="w-16 h-16 rounded-[var(--radius-input)] object-cover shrink-0"
              />
              <div className="min-w-0 flex-1">
                <h3 className="text-[16px] font-semibold truncate">{property.name}</h3>
                <p className="text-[13px] text-[var(--color-modal-subtext)] flex items-center gap-1 mt-0.5 truncate">
                  <MapPin size={13} className="shrink-0 text-[var(--color-accent)]" />
                  <span className="truncate">{property.loc}</span>
                </p>
                <span className="sk-badge mt-1.5">
                  <ShieldCheck size={12} /> Verified direct
                </span>
              </div>
            </div>

            {/* 1 · Tier */}
            <fieldset>
              <legend className="sk-label">Room occupancy<span className="sk-req">*</span></legend>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="radiogroup">
                {roomTiers.map((tier, idx) => {
                  const isSelected = selectedTierIndex === idx;
                  return (
                    <button
                      key={tier.type}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setSelectedTierIndex(idx)}
                      className={`p-3.5 rounded-[var(--radius-input)] text-left cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[var(--color-accent-muted)]'
                          : 'bg-[var(--color-modal-inset)] hover:bg-[var(--color-modal-inset-hover)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 sm:block">
                        <div>
                          <div className="text-[15px] font-semibold">{tier.dbRoom ? tier.label : tierLabel(tier.type)}</div>
                          <div className="text-[12px] text-[var(--color-modal-subtext)] mt-0.5">
                            {tier.dbRoom ? `Sleeps ${tier.capacity}` : `${tier.hasBath} bath · ${tier.hasAc ? 'AC' : 'Fan'}`}
                          </div>
                        </div>
                        <div className="sm:mt-2 text-[15px] font-bold tabular-nums whitespace-nowrap">
                          {formatPrice(tier.pricePerSem, '')}
                          <span className="text-[11px] font-normal text-[var(--color-modal-subtext)]"> /sem</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* 2 · Semester */}
            <div>
              <label htmlFor="bk-semester" className="sk-label">Academic semester<span className="sk-req">*</span></label>
              <div className="relative">
                <select
                  id="bk-semester"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="sk-input pr-10"
                >
                  <option value="First Semester (Academic Year 2026/2027)">First Semester (2026/2027)</option>
                  <option value="Second Semester (Academic Year 2026/2027)">Second Semester (2026/2027)</option>
                  <option value="Full Academic Year (2026/2027)">Full Year (Both Semesters)</option>
                </select>
                <ChevronDown size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--color-modal-subtext)] pointer-events-none" />
              </div>
            </div>

            {/* 3 · Roommate */}
            <fieldset>
              <legend className="sk-label">Roommate preference</legend>
              <div className="flex flex-wrap gap-2.5" role="radiogroup">
                {([
                  ['match', 'Auto-match'],
                  ['friend', 'Pair a friend'],
                  ['single', 'Solo room'],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={roommatePref === value}
                    aria-pressed={roommatePref === value}
                    onClick={() => setRoommatePref(value)}
                    className="sk-chip"
                  >
                    {label}
                  </button>
                ))}
              </div>

              {roommatePref === 'friend' && (
                <input
                  type="text"
                  placeholder="Friend's Student ID, e.g. 10984890"
                  aria-label="Friend's Student ID"
                  value={friendId}
                  onChange={(e) => setFriendId(e.target.value)}
                  className="sk-input mt-3"
                />
              )}
            </fieldset>

            {/* 4 · Student details (name and ID are now separate fields) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="bk-name" className="sk-label">Full name<span className="sk-req">*</span></label>
                <input
                  id="bk-name"
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Your full name"
                  className="sk-input"
                />
              </div>
              <div>
                <label htmlFor="bk-id" className="sk-label">Student ID<span className="sk-req">*</span></label>
                <input
                  id="bk-id"
                  type="text"
                  inputMode="numeric"
                  required
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="e.g. 10984721"
                  className="sk-input tabular-nums"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="bk-phone" className="sk-label">Phone / WhatsApp<span className="sk-req">*</span></label>
                <input
                  id="bk-phone"
                  type="tel"
                  required
                  value={studentPhone}
                  onChange={(e) => setStudentPhone(e.target.value)}
                  placeholder="+233 50 123 4567"
                  className="sk-input tabular-nums"
                />
              </div>
            </div>

            {/* Fee summary — label / value rows like the reference balance card */}
            <div className="rounded-[var(--radius-card)] bg-[var(--color-modal-inset)] p-4 text-[15px] flex flex-col gap-2.5">
              <div className="flex justify-between gap-3 text-[var(--color-modal-subtext)]">
                <span>Semester accommodation fee</span>
                <span className="font-semibold text-[var(--color-modal-text)] tabular-nums">{formatPrice(rentPrice, '')}</span>
              </div>
              <div className="flex justify-between gap-3 text-[var(--color-modal-subtext)]">
                <span>Generator &amp; water deposit</span>
                <span className="font-semibold text-[var(--color-modal-text)] tabular-nums">GH₵350</span>
              </div>
              <div className="flex justify-between gap-3 text-[var(--color-modal-subtext)]">
                <span>Maintenance &amp; security levy</span>
                <span className="font-semibold text-[var(--color-modal-text)] tabular-nums">GH₵150</span>
              </div>
              <div className="flex justify-between items-baseline gap-3 pt-3">
                <span className="font-semibold">Total due</span>
                <span className="text-[20px] font-bold text-[var(--color-accent-ink)] tabular-nums">{formatPrice(totalAmount, '')}</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <GlassButton type="button" onClick={onClose} className="sk-btn sk-btn-soft">
                Cancel
              </GlassButton>
              <GlassButton
                type="submit"
                disabled={submitting}
                className="sk-btn flex-1"
              >
                {submitting ? (
                  <Loader2 size={20} className="animate-spin" aria-label="Processing" />
                ) : (
                  <>
                    <Award size={18} />
                    Pay {formatPrice(totalAmount, '')} with Paystack
                  </>
                )}
              </GlassButton>
            </div>

          </form>
        )}
        </div>
      </div>
    </div>
  );
};
