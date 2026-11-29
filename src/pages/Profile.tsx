import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  ShieldCheck,
  MapPin,
  Moon,
  Sun,
  QrCode,
  Copy,
  Trash2,
  Heart,
  Compass,
  Phone,
  X,
  Sliders,
  Pencil,
  GraduationCap,
  IdCard,
  Mail,
  ChevronRight,
  Bell,
  BellRing,
  MessageCircle,
  History,
  Gift,
  Settings2,
  Briefcase,
  HelpCircle,
  LifeBuoy,
  Info,
  FileText,
  Lock
} from 'lucide-react';
import defaultAvatar from '../assets/images/student_alex_avatar_1793064702975.jpg';
import { useAppContext } from '../context/AppContext';
import { useTheme, type ThemeMode } from '../context/ThemeContext';
import { formatPrice } from '../lib/formatPrice';
import { HostelBooking } from '../types';

import { GlassButton } from '../components/GlassButton';
export const Profile: React.FC = () => {
  const { bookings, cancelBooking, savedProperties, showToast, user, profile } = useAppContext();
  const { resolved, setMode } = useTheme();
  const navigate = useNavigate();

  const [activeVoucher, setActiveVoucher] = useState<HostelBooking | null>(null);

  // Student Profile Info
  const student = {
    name: profile?.full_name || user?.user_metadata?.full_name || 'Alex Owusu',
    id: '10984721',
    email: user?.email || 'alex.owusu@ug.edu.gh',
    phone: profile?.phone || user?.user_metadata?.phone || '+233 55 123 4567',
    university: profile?.university || user?.user_metadata?.university || 'University of Ghana, Legon',
    department: 'Department of Computer Science',
    level: user?.user_metadata?.level ? `Level ${user.user_metadata.level}` : 'Level 300',
    avatar: profile?.avatar_url || user?.user_metadata?.avatar_url || defaultAvatar,
  };

  const handleCopy = (text: string, label: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      showToast(`${label} copied to clipboard!`);
    }
  };

  const handleCancelReservation = (bookingId: string, propertyName: string) => {
    if (window.confirm(`Are you sure you want to cancel your reservation at ${propertyName}?`)) {
      cancelBooking(bookingId);
      showToast(`Reservation at ${propertyName} cancelled.`);
      if (activeVoucher?.id === bookingId) setActiveVoucher(null);
    }
  };

  const detailRows = [
    { icon: GraduationCap, label: 'Institution', value: student.university },
    { icon: IdCard, label: 'Student ID', value: student.id },
    { icon: Mail, label: 'Institutional email', value: student.email },
    { icon: Phone, label: 'Primary contact', value: student.phone },
  ];

  const preferences = [
    ['Study habits', 'Quiet study in room · Late night reviews'],
    ['Sleep schedule', '12:00 AM – 7:30 AM'],
    ['AC / temperature', 'Prefers AC on during night sleep'],
    ['Cleaning rota', 'Weekly alternating rota with roommate'],
  ];

  return (
    <div className="w-full min-h-screen bg-[var(--color-bg)] text-[var(--color-text-primary)] font-sans pb-32">
      <div className="max-w-2xl mx-auto px-[var(--page-gutter)] pt-6 flex flex-col gap-6">

        <h1 className="text-[24px] font-bold tracking-[-0.015em]">Profile</h1>

        {/* ── Identity card ────────────────────────────────────────────── */}
        <section className="sk-card p-5 flex items-center gap-4">
          <img
            src={student.avatar}
            alt={student.name}
            className="w-[72px] h-[72px] rounded-full object-cover shrink-0"
          />
          <div className="flex-1 min-w-0">
            <h2 className="text-[19px] font-bold uppercase tracking-[0.01em] leading-tight truncate">{student.name}</h2>
            <p className="text-[14px] text-[var(--color-text-secondary)] tabular-nums mt-0.5 truncate">{student.phone}</p>
            <span className="sk-badge mt-2">
              <ShieldCheck size={13} /> Verified student
            </span>
          </div>
          <GlassButton variant="soft"
            type="button"
            onClick={() => navigate('/edit-profile')}
            className="sk-iconbtn w-11 h-11 shrink-0 bg-[var(--color-surface-2)] hover:bg-[var(--color-surface-hover)]"
            aria-label="Edit profile"
            title="Edit profile"
          >
            <Pencil size={18} />
          </GlassButton>
        </section>

        {/* ── Shortcuts ────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-3">
          <GlassButton type="button" onClick={() => navigate('/saved')} className="sk-btn sk-btn-soft">
            <Heart size={17} className="text-rose-500 fill-rose-500" />
            <span className="tabular-nums">Saved ({savedProperties.length})</span>
          </GlassButton>
          <GlassButton type="button" onClick={() => navigate('/')} className="sk-btn">
            <Compass size={18} />
            Browse
          </GlassButton>
        </div>

        {/* ── Reservations ─────────────────────────────────────────────── */}
        <section className="flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <h2 className="sk-section-title flex items-center gap-2">
              <CalendarCheck size={19} className="text-[var(--color-accent)]" />
              My reservations
            </h2>
            <span className="text-[14px] text-[var(--color-text-secondary)] tabular-nums">
              {bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'}
            </span>
          </div>

          {bookings.length > 0 ? (
            <div className="flex flex-col gap-4">
              {bookings.map((booking) => (
                <article key={booking.id} className="sk-card overflow-hidden">
                  <div className="flex gap-4 p-4">
                    <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-[var(--radius-input)] overflow-hidden shrink-0 bg-[var(--color-surface-2)]">
                      <img src={booking.propertyImg} alt={booking.propertyName} className="w-full h-full object-cover" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-[17px] font-semibold leading-snug">{booking.propertyName}</h3>
                        <span className="sk-badge shrink-0">{booking.status}</span>
                      </div>
                      <p className="text-[14px] text-[var(--color-text-secondary)] flex items-center gap-1 mt-1">
                        <MapPin size={14} className="shrink-0 text-[var(--color-accent)]" />
                        <span className="truncate">{booking.propertyLoc}</span>
                      </p>
                      <p className="text-[13px] text-[var(--color-text-secondary)] mt-1.5">
                        Ref <span className="font-semibold text-[var(--color-text-primary)] tabular-nums">{booking.bookingRef}</span>
                      </p>
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 text-[14px]">
                    <div className="bg-[var(--color-surface)] px-4 py-3">
                      <dt className="text-[12px] text-[var(--color-text-secondary)]">Room</dt>
                      <dd className="font-semibold truncate mt-0.5">{booking.roomType}</dd>
                    </div>
                    <div className="bg-[var(--color-surface)] px-4 py-3">
                      <dt className="text-[12px] text-[var(--color-text-secondary)]">Term</dt>
                      <dd className="font-semibold truncate mt-0.5">{booking.semester}</dd>
                    </div>
                  </dl>

                  <div className="flex items-center justify-between gap-3 p-4">
                    <div>
                      <span className="text-[12px] text-[var(--color-text-secondary)] block">Semester rent</span>
                      <span className="text-[19px] font-bold tabular-nums">{formatPrice(booking.totalPrice, '')}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCancelReservation(booking.id, booking.propertyName)}
                        className="sk-iconbtn w-11 h-11 text-[var(--color-error)] hover:bg-[var(--color-error-muted)]"
                        title="Cancel reservation"
                        aria-label={`Cancel reservation at ${booking.propertyName}`}
                      >
                        <Trash2 size={18} />
                      </button>

                      <GlassButton type="button" onClick={() => setActiveVoucher(booking)} className="sk-btn sk-btn-sm">
                        <QrCode size={16} />
                        Room voucher
                      </GlassButton>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="sk-card py-10 px-6 text-center flex flex-col items-center">
              <CalendarCheck size={48} strokeWidth={1.5} className="text-[var(--color-accent)] mb-3" />
              <h3 className="text-[17px] font-semibold">No active room bookings</h3>
              <p className="text-[14px] text-[var(--color-text-secondary)] max-w-sm mt-1.5 leading-relaxed">
                You haven't reserved a hostel room for the 2026/2027 academic year yet. Find a verified residence to lock in your semester allocation.
              </p>
              <GlassButton type="button" onClick={() => navigate('/')} className="sk-btn mt-5">
                Find hostels now
              </GlassButton>
            </div>
          )}
        </section>

        {/* ── Student details (grouped list, like the reference Settings) ── */}
        <section className="flex flex-col gap-3">
          <h2 className="sk-section-title">Student details</h2>
          <div className="sk-list">
            {detailRows.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-4 px-4 py-3.5">
                <Icon size={21} className="text-[var(--color-text-secondary)] shrink-0" />
                <div className="min-w-0">
                  <div className="text-[13px] text-[var(--color-text-secondary)]">{label}</div>
                  <div className="text-[16px] font-medium truncate tabular-nums">{value}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Living preferences ───────────────────────────────────────── */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="sk-section-title flex items-center gap-2">
              <Sliders size={18} className="text-[var(--color-accent)]" />
              Roommate &amp; living preferences
            </h2>
          </div>
          <div className="sk-list">
            {preferences.map(([label, value]) => (
              <div key={label} className="px-4 py-3.5">
                <div className="text-[13px] text-[var(--color-text-secondary)]">{label}</div>
                <div className="text-[16px] font-medium mt-0.5">{value}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Appearance ───────────────────────────────────────────────── */}
        <section className="flex flex-col gap-3">
          <h2 className="sk-section-title">Appearance</h2>
          <div
            className="grid grid-cols-2 gap-1.5 p-1.5 rounded-[var(--radius-card)] bg-[var(--color-surface)] shadow-[var(--shadow-card-val)]"
            role="radiogroup"
            aria-label="App theme"
          >
            {([
              ['light', 'Light', Sun, 'Light theme activated'],
              ['dark', 'Dark', Moon, 'Dark theme activated'],
            ] as const).map(([mode, label, Icon, toast]) => {
              const active = resolved === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setMode(mode as ThemeMode);
                    showToast(toast);
                  }}
                  className={`h-11 rounded-[var(--radius-input)] text-[15px] font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--color-accent-muted)] text-[var(--color-accent-ink)]'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  <Icon size={17} />
                  {label}
                </button>
              );
            })}
          </div>
        </section>

        {/* ── More: links to every other screen ───────────────────────────── */}
        <section className="flex flex-col gap-3">
          {[
            { title: 'Account', items: [
              { icon: CalendarCheck, label: 'My bookings', to: '/bookings' },
              { icon: Bell, label: 'Notifications', to: '/notifications' },
              { icon: MessageCircle, label: 'Messages', to: '/messages' },
              { icon: BellRing, label: 'Price alerts', to: '/price-alerts' },
              { icon: History, label: 'Recently viewed', to: '/recently-viewed' },
              { icon: Gift, label: 'Refer a friend', to: '/referrals' },
              { icon: Settings2, label: 'Settings', to: '/settings' },
            ]},
            { title: 'Discover', items: [
              { icon: GraduationCap, label: 'Campus guide', to: '/campus-guide' },
              { icon: Briefcase, label: 'Opportunities near you', to: '/opportunities' },
            ]},
            { title: 'Help & legal', items: [
              { icon: HelpCircle, label: 'Help center', to: '/help' },
              { icon: LifeBuoy, label: 'Contact support', to: '/support' },
              { icon: Info, label: 'About Skycobe', to: '/about' },
              { icon: FileText, label: 'Terms of service', to: '/terms' },
              { icon: Lock, label: 'Privacy policy', to: '/privacy' },
            ]},
          ].map((group) => (
            <div key={group.title} className="flex flex-col gap-2">
              <h2 className="sk-section-title">{group.title}</h2>
              <div className="sk-list">
                {group.items.map(({ icon: Icon, label, to }) => (
                  <button key={to} type="button" className="sk-row" onClick={() => navigate(to)}>
                    <Icon size={20} className="text-[var(--color-accent)] shrink-0" />
                    <span className="flex-1 text-[15px] font-medium">{label}</span>
                    <ChevronRight size={18} className="text-[var(--color-text-secondary)]" />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </section>

        {/* ── Helpline ─────────────────────────────────────────────────── */}
        <a
          href="tel:+233302948810"
          className="sk-card p-4 flex items-center gap-4 hover:bg-[var(--color-surface-2)] transition-colors"
        >
          <span className="w-11 h-11 rounded-full bg-[var(--color-accent-muted)] text-[var(--color-accent-ink)] flex items-center justify-center shrink-0">
            <Phone size={19} />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[16px] font-semibold">Accommodation warden helpline</span>
            <span className="block text-[14px] text-[var(--color-text-secondary)] mt-0.5">
              Room keys, maintenance or payment instalments · <span className="text-[var(--color-accent-ink)] font-semibold tabular-nums">+233 30 294 8810</span>
            </span>
          </span>
          <ChevronRight size={20} className="text-[var(--color-text-secondary)] shrink-0" />
        </a>

        <p className="text-center text-[14px] text-[var(--color-text-secondary)] leading-relaxed pt-2">
          Made in <span aria-label="Ghana">🇬🇭</span> with <span aria-label="love">❤️</span><br />
          SKYCOBE · Student housing
        </p>
      </div>

      {/* ── Voucher modal ───────────────────────────────────────────────── */}
      {activeVoucher && (
        <div
          className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center sm:p-4 bg-black/55 backdrop-blur-[2px]"
          onClick={() => setActiveVoucher(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Student room voucher"
        >
          <div
            className="relative w-full max-w-md bg-[var(--color-modal-bg)] rounded-t-[24px] sm:rounded-[var(--radius-xl)] shadow-[var(--shadow-float-val)] overflow-hidden animate-fadeIn"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grid grid-cols-[48px_1fr_48px] items-center px-3 py-2">
              <span />
              <h3 className="text-[18px] font-medium text-center">Room voucher</h3>
              <button type="button" onClick={() => setActiveVoucher(null)} aria-label="Close" className="sk-iconbtn justify-self-end">
                <X size={22} />
              </button>
            </div>

            <div className="p-5 sm:p-6 flex flex-col items-center text-center">
              <span className="sk-badge mb-4"><ShieldCheck size={13} /> Verified allocation</span>

              <div className="p-4 bg-[var(--color-surface)] rounded-[var(--radius-card)] shadow-[0_2px_12px_rgba(20,24,26,0.12)] mb-4">
                <div className="w-36 h-36 bg-[#1f2427] rounded-lg flex items-center justify-center text-white">
                  <QrCode size={112} />
                </div>
              </div>

              <span className="text-[13px] text-[var(--color-modal-subtext)]">Voucher code</span>
              <div className="inline-flex items-center gap-2.5 mt-1.5 px-4 h-11 rounded-full bg-[var(--color-accent-muted)] text-[var(--color-accent-ink)] text-[20px] font-bold tabular-nums">
                <span>{activeVoucher.bookingRef}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(activeVoucher.bookingRef, 'Voucher code')}
                  className="hover:opacity-70 cursor-pointer"
                  title="Copy code"
                  aria-label="Copy voucher code"
                >
                  <Copy size={17} />
                </button>
              </div>

              <div className="w-full mt-6 sk-list text-left text-[15px]">
                {[
                  ['Hostel', activeVoucher.propertyName],
                  ['Room', activeVoucher.roomType],
                  ['Student', `${activeVoucher.studentName} (${activeVoucher.studentId})`],
                  ['Check-in', activeVoucher.checkInDate],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 px-4 py-3">
                    <span className="text-[var(--color-modal-subtext)]">{k}</span>
                    <span className="font-semibold text-right">{v}</span>
                  </div>
                ))}
              </div>

              <GlassButton type="button" onClick={() => setActiveVoucher(null)} className="sk-btn sk-btn-block mt-6">
                Close voucher
              </GlassButton>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
