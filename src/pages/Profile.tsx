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
  Camera,
  GraduationCap,
  IdCard,
  Mail,
  ChevronRight,
  Bell,
  History,
  Settings2,
  HelpCircle,
  LifeBuoy,
  Info,
  FileText,
  Lock
} from 'lucide-react';
import defaultAvatar from '../assets/images/student_alex_avatar_1793064702975.jpg';
import { IMAGES } from '../assets/images';
import { useAppContext } from '../context/AppContext';
import { useTheme, type ThemeMode } from '../context/ThemeContext';
import { formatPrice } from '../lib/formatPrice';
import { HostelBooking } from '../types';

import { GlassButton } from '../components/GlassButton';
import { ReservationCard } from '../components/ReservationCard';
import { ReservationModal } from '../components/ReservationModal';
import { PhotoModal } from '../components/profile/PhotoModal';
export const Profile: React.FC = () => {
  const { bookings, cancelBooking, savedProperties, showToast, user, profile, refreshProfile } = useAppContext();
  const { resolved, setMode } = useTheme();
  const navigate = useNavigate();

  const [activeVoucher, setActiveVoucher] = useState<HostelBooking | null>(null);
  const [coverModalOpen, setCoverModalOpen] = useState(false);
  const [coverLoaded, setCoverLoaded] = useState(false);
  const [coverBroken, setCoverBroken] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);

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
    cover: profile?.cover_url || user?.user_metadata?.cover_url || IMAGES.campusQuad,
  };
  // A saved cover whose link has died falls back to the campus default instead of a broken image.
  const coverSrc = coverBroken ? IMAGES.campusQuad : student.cover;
  const avatarSrc = avatarBroken ? defaultAvatar : student.avatar;

  const handleChangeCover = () => {
    if (user) setCoverModalOpen(true);
    else showToast('Sign in to change your cover photo');
  };

  const handleCopy = (text: string, label: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      showToast(`${label} copied to clipboard!`);
    }
  };

  const handleCancelReservation = (bookingId: string, propertyName: string) => {
    // The card asks for confirmation inline before calling this
    cancelBooking(bookingId);
    showToast(`Reservation at ${propertyName} cancelled.`);
    if (activeVoucher?.id === bookingId) setActiveVoucher(null);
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

        {/* ── Cover + identity ─────────────────────────────────────────── */}
        <section className="sk-card overflow-hidden">
          <div className="relative h-40 sm:h-52 bg-[var(--color-surface-2)]">
            <img
              key={coverSrc}
              src={coverSrc}
              alt=""
              decoding="async"
              fetchPriority="high"
              onLoad={() => setCoverLoaded(true)}
              onError={() => { if (!coverBroken) { setCoverBroken(true); setCoverLoaded(false); } }}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${coverLoaded ? 'opacity-100' : 'opacity-0'}`}
            />
            {/* soft scrim so the title and button stay readable on any photo */}
            <div className="absolute inset-0 bg-gradient-to-b from-[var(--color-overlay)] via-transparent to-transparent pointer-events-none" />

            <h1 className="absolute left-5 top-4 text-[24px] font-bold tracking-[-0.015em] text-[var(--color-island-text)] [text-shadow:0_1px_8px_var(--color-overlay)]">
              Profile
            </h1>

            <GlassButton
              variant="white"
              type="button"
              onClick={handleChangeCover}
              className="sk-btn sk-btn-sm absolute right-4 top-4 text-[var(--color-text-primary)]"
              aria-label="Change cover photo"
            >
              <Camera size={16} />
              Change cover
            </GlassButton>
          </div>

          <div className="px-5 pb-5 flex items-end gap-4">
            <img
              src={avatarSrc}
              alt={student.name}
              onError={() => setAvatarBroken(true)}
              className="-mt-11 w-[88px] h-[88px] rounded-full object-cover shrink-0 shadow-[var(--shadow-float-val)] bg-[var(--color-surface-2)]"
            />
            <div className="flex-1 min-w-0 pt-3">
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
          </div>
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
                <ReservationCard key={booking.id} booking={booking} onOpen={() => setActiveVoucher(booking)} />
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
              { icon: History, label: 'Recently viewed', to: '/recently-viewed' },
              { icon: Settings2, label: 'Settings', to: '/settings' },
            ]},
            { title: 'Discover', items: [
              { icon: GraduationCap, label: 'Campus guide', to: '/campus-guide' },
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

      {/* ── Reservation details modal ───────────────────────────────────── */}
      {user && coverModalOpen && (
        <PhotoModal
          isOpen
          onClose={() => setCoverModalOpen(false)}
          userId={user.id}
          type="cover"
          currentUrl={student.cover}
          onSuccess={async () => {
            setCoverBroken(false);
            setCoverLoaded(false);
            await refreshProfile();
          }}
        />
      )}

      {activeVoucher && (
        <ReservationModal
          booking={activeVoucher}
          onClose={() => setActiveVoucher(null)}
          onCancel={() => handleCancelReservation(activeVoucher.id, activeVoucher.propertyName)}
          onCopyRef={(ref) => showToast(`Booking ref ${ref} copied`)}
        />
      )}

    </div>
  );
};
