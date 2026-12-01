import { useNavigate } from "react-router-dom";
import React, { useState, useEffect } from "react";
import { Pannellum } from "pannellum-react";
import {
  ArrowLeft,
  Phone,
  ShieldCheck,
  Star,
  MapPin,
  Clock,
  Wifi,
  Wind,
  Zap,
  Droplets,
  Share2,
  CheckCircle2,
  Users,
  Eye,
  Check,
  Copy,
  Crown
} from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { supabase } from "../lib/supabase";
import { formatPrice } from "../lib/formatPrice";
import { BookingModal } from "../components/BookingModal";
import { ExtendedProperty } from "../data";
import { formatSimpleLocation } from "../components/HostelCard";
import { VaporFavoriteButton } from "../components/VaporFavoriteButton";

import { GlassButton } from '../components/GlassButton';

// Room tiers at or above this semester price get the image-backed "premium" card
const PREMIUM_TIER_MIN_PRICE = 5000;

export const Details: React.FC = () => {
  const {
    selectedPropertyId,
    showToast,
    savedProperties,
    toggleSave,
    properties,
    profile,
  } = useAppContext();
  const navigate = useNavigate();

  const property = properties.find((h) => h.id?.toString() === selectedPropertyId?.toString()) || properties[0];

  const [hostProfile, setHostProfile] = useState<any>(null);
  const [copiedGps, setCopiedGps] = useState(false);

  useEffect(() => {
    async function fetchHostProfile() {
      if (!property?.manager_id) return;
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', property.manager_id)
          .single();
        if (data && !error) {
          setHostProfile(data);
        }
      } catch (err) {
        console.error("Failed to fetch host profile", err);
      }
    }
    fetchHostProfile();
  }, [property?.manager_id]);

  const isSaved = savedProperties.includes(property.id);

  // Gallery State
  const allMedia = [...(property.images?.length ? property.images : [property.img]), ...(property.panoramas || [])];
  const [currentImg, setCurrentImg] = useState(0);

  // UI States
  const [activeRoomMode, setActiveRoomMode] = useState<number>(0);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);

  type Tier = { name: string; size: string; occ: string; priceNum: number; avail: string; img: string; premium?: boolean };
  const imgAt = (i: number) => property.images?.[i] || property.img;

  const baseTiers: Tier[] =
    property.roomTiers && property.roomTiers.length > 0
      ? property.roomTiers.map((r: any, idx: number) => ({
          name: r.label || r.name || `Tier ${idx + 1}`,
          size: r.hasBath === 'Private' ? 'Private Ensuite Bathroom' : 'Shared Clean Bathroom',
          occ: r.type === '1-in-a-room' ? '1 student' : r.type === '2-in-a-room' ? '2 students' : '4 students',
          priceNum: Math.round(r.pricePerSem || property.priceNum),
          avail: r.availableCount ? `${r.availableCount} rooms left` : 'Available',
          img: imgAt(idx),
        }))
      : (property as any).dbId && Array.isArray((property as any).rooms) && (property as any).rooms.length > 0
      ? (property as any).rooms.map((r: any, idx: number) => ({
          name: r.room_type || `Room ${idx + 1}`,
          size: Number(r.capacity) > 1 ? 'Shared room' : 'Private room',
          occ: `${Number(r.capacity) || 1} student${Number(r.capacity) > 1 ? 's' : ''}`,
          priceNum: Math.round(Number(r.price)),
          avail: Number(r.quantity) > 0 && Number(r.quantity) <= 3 ? 'Few spots left' : 'Available',
          img: r.image_url || imgAt(idx),
        }))
      : [
          { name: 'Private Single Studio', size: 'En-suite Bathroom & Balcony', occ: '1 student', priceNum: Math.round(property.priceNum * 1.35), avail: property.avail || 'Available', img: imgAt(0) },
          { name: '2-in-a-Room Standard', size: 'Shared Bathroom & Study Desk', occ: '2 students', priceNum: property.priceNum, avail: 'Available', img: imgAt(1) },
          { name: '4-in-a-Room Shared Flat', size: 'Spacious Room with Dedicated Wardrobes', occ: '4 students', priceNum: Math.round(property.priceNum * 0.65), avail: 'Few spots left', img: imgAt(2) },
        ];

  // Premium = the top of the range: within 15% of the most expensive tier (a lone tier needs a high price)
  const maxTier = Math.max(...baseTiers.map((t) => t.priceNum));
  const roomsToDisplay = baseTiers.map((t) => ({
    ...t,
    price: formatPrice(t.priceNum, ''),
    premium: t.priceNum >= maxTier * 0.85 && (baseTiers.length > 1 || t.priceNum >= PREMIUM_TIER_MIN_PRICE),
  }));

  const selectedRoom = roomsToDisplay[activeRoomMode] || roomsToDisplay[0];

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      showToast("Hostel link copied to clipboard!");
    }
  };

  const handleCopyGps = () => {
    if (property.gpsCode && navigator.clipboard) {
      navigator.clipboard.writeText(property.gpsCode);
      setCopiedGps(true);
      showToast(`GhanaPost GPS ${property.gpsCode} copied!`);
      setTimeout(() => setCopiedGps(false), 2000);
    }
  };

  const isPanoView = currentImg >= (property.images?.length || 1);

  return (
    <div className="w-full min-h-screen bg-[var(--color-bg)] text-[var(--color-text-primary)]">
      <div className="max-w-2xl mx-auto px-[var(--page-gutter)] pt-4 pb-40 flex flex-col gap-6">

        {/* ── Hero ─────────────────────────────────────────────────────── */}
        <div className="relative w-full h-[300px] sm:h-[380px] rounded-[var(--radius-card)] overflow-hidden bg-[var(--color-island-bg)]">
          {isPanoView ? (
            <Pannellum
              width="100%"
              height="100%"
              image={allMedia[currentImg]}
              pitch={10}
              yaw={180}
              hfov={110}
              autoLoad={true}
            />
          ) : (
            <img
              src={allMedia[currentImg]}
              alt={property.name}
              className="w-full h-full object-cover"
            />
          )}

          <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/35 to-transparent pointer-events-none" />

          <GlassButton variant="white"
            type="button"
            onClick={() => navigate(-1)}
            className="absolute top-3 left-3 z-10 w-11 h-11 rounded-full bg-white/95 text-[var(--color-text-primary)] flex items-center justify-center shadow-sm cursor-pointer hover:bg-[var(--color-surface)] transition-colors"
            aria-label="Back"
          >
            <ArrowLeft size={22} />
          </GlassButton>

          <div className="absolute top-2.5 right-2.5 z-10">
            <VaporFavoriteButton
              isSaved={isSaved}
              size="lg"
              tone="overlay"
              ariaLabel={isSaved ? "Remove from wishlist" : "Save to wishlist"}
              onToggle={() => toggleSave(property.id)}
            />
          </div>

          {isPanoView && (
            <span className="absolute bottom-3 left-3 z-10 px-3.5 h-8 inline-flex items-center rounded-full text-[13px] font-semibold bg-[var(--color-button)] text-[var(--color-button-text)] shadow-md pointer-events-none">
              360° interactive view
            </span>
          )}
        </div>

        {/* ── Title + price ────────────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-4 -mt-1">
          <div className="min-w-0">
            <h1 className="text-[24px] sm:text-[26px] font-bold tracking-[-0.015em] leading-tight">
              {property.name}
            </h1>
            <p className="flex items-center gap-1.5 mt-1.5 text-[15px] text-[var(--color-text-secondary)]">
              <MapPin size={15} className="shrink-0 text-[var(--color-accent)]" />
              {formatSimpleLocation(property.loc)}
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[24px] sm:text-[26px] font-bold tabular-nums leading-tight text-[var(--color-accent-ink)]">
              {formatPrice(property.priceNum, '')}
            </div>
            <span className="text-[13px] text-[var(--color-text-secondary)]">per semester</span>
          </div>
        </div>

        {/* ── Media thumbnails ─────────────────────────────────────────── */}
        <div className="grid grid-cols-3 gap-3 -mt-1">
          {allMedia.slice(0, 3).map((media, idx) => {
            const isPano = idx >= (property.images?.length || 1);
            const isSelected = currentImg === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentImg(idx)}
                aria-label={isPano ? '360 degree view' : `Photo ${idx + 1}`}
                aria-pressed={isSelected}
                className={`relative h-20 rounded-[var(--radius-input)] overflow-hidden cursor-pointer transition-all ${
                  isSelected
                    ? "opacity-100 scale-[1.04] shadow-md"
                    : "opacity-60 hover:opacity-100"
                }`}
              >
                <img src={media} alt="" className="w-full h-full object-cover" />
                {isPano && (
                  <span className="absolute inset-0 bg-black/55 flex items-center justify-center text-[12px] font-semibold text-white">
                    360° view
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ── Quick stats ──────────────────────────────────────────────── */}
        {(() => {
          const mins = Number(property.walkingMin) || 0;
          const metres = mins * 80; // ~80 m per minute on foot
          const rated = Number(property.rating) > 0;
          const stats = [
            { icon: Clock, value: mins ? `${mins} min` : '—', label: 'Walk to campus' },
            { icon: MapPin, value: mins ? (metres >= 1000 ? `${(metres / 1000).toFixed(1)} km` : `${metres} m`) : '—', label: 'Distance' },
            { icon: Star, value: rated ? Number(property.rating).toFixed(1) : 'New', label: rated ? `${property.reviews || 0} reviews` : 'No reviews yet', fill: true },
          ];
          return (
            <div className="grid grid-cols-3 gap-3">
              {stats.map(({ icon: Icon, value, label, fill }) => (
                <div key={label} className="rounded-[var(--radius-compact)] bg-[var(--color-surface)] shadow-[var(--shadow-card-val)] p-4 min-h-[116px] flex flex-col justify-between gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-[var(--color-accent-muted)] text-[var(--color-accent-ink)] flex items-center justify-center">
                    <Icon size={17} strokeWidth={2.1} className={fill ? 'fill-current' : ''} />
                  </span>
                  <span className="flex flex-col min-w-0">
                    <span className="text-[19px] font-bold tabular-nums leading-tight truncate">{value}</span>
                    <span className="text-[12px] leading-snug text-[var(--color-text-secondary)] truncate">{label}</span>
                  </span>
                </div>
              ))}
            </div>
          );
        })()}

        {/* ── About ────────────────────────────────────────────────────── */}
        <section className="flex flex-col gap-2.5">
          <h2 className="sk-section-title">About this hostel</h2>
          <p className="text-[15px] text-[var(--color-text-secondary)] leading-relaxed">
            {property.desc ||
              `${property.name} offers premium student accommodation designed for academic focus, comfort, and peace of mind.`}
          </p>
          <span className="sk-badge self-start">
            <ShieldCheck size={14} />
            Verified campus residence
          </span>
        </section>

        {/* ── Room tiers ───────────────────────────────────────────────── */}
        <section className="flex flex-col gap-3">
          <h2 className="sk-section-title">Available room tiers</h2>

          <div className="flex flex-col gap-3" role="radiogroup" aria-label="Room tier">
            {roomsToDisplay.map((room: any, idx: number) => {
              const isSelected = activeRoomMode === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setActiveRoomMode(idx)}
                  className={`relative overflow-hidden isolate w-full h-[132px] px-4 rounded-[var(--radius-compact)] text-left cursor-pointer flex items-center gap-4 transition-colors ${
                    room.premium
                      ? `text-white shadow-[0_10px_28px_rgba(17,19,21,0.28)] ${isSelected ? "ring-2 ring-[var(--color-accent)]" : ""}`
                      : isSelected
                      ? "bg-[var(--color-accent-muted)]"
                      : "bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] shadow-[var(--shadow-card-val)]"
                  }`}
                >
                  {room.premium && (
                    <>
                      <img src={room.img} alt="" aria-hidden="true" className="absolute inset-0 -z-10 w-full h-full object-cover" />
                      <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-black/85 via-black/65 to-black/40" />
                    </>
                  )}
                  <span
                    className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center ${
                      isSelected ? "bg-[var(--color-accent)] text-[var(--color-on-accent)]" : room.premium ? "bg-white/25" : "bg-[var(--color-surface-2)]"
                    }`}
                  >
                    {isSelected && <Check size={14} strokeWidth={3} />}
                  </span>

                  <span className="flex-1 min-w-0">
                    <span className="block text-[16px] font-semibold leading-snug line-clamp-2">{room.name}</span>
                    <span className={`block text-[13px] leading-snug mt-1 line-clamp-2 ${room.premium ? "text-white/80" : "text-[var(--color-text-secondary)]"}`}>
                      {room.occ} · {room.size}
                    </span>
                  </span>

                  <span className="text-right shrink-0 flex flex-col items-end gap-0.5 max-w-[42%]">
                    {room.premium && (
                      <span className="inline-flex items-center gap-1 mb-0.5 px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-[10px] font-bold uppercase tracking-wider">
                        <Crown size={10} /> Premium
                      </span>
                    )}
                    <span className="block text-[16px] font-bold tabular-nums">{room.price}</span>
                    <span className={`block text-[12px] font-semibold ${room.premium ? "text-white/90" : "text-[var(--color-accent-ink)]"}`}>{room.avail}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* ── Amenities ────────────────────────────────────────────────── */}
        <section className="sk-card p-5 flex flex-col gap-4">
          <h2 className="sk-section-title">Included amenities</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-4">
            {[
              { icon: Zap, label: 'Standby generator' },
              { icon: Droplets, label: 'Borehole water' },
              { icon: Wifi, label: 'Wi-Fi internet' },
              { icon: ShieldCheck, label: '24/7 security' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3 text-[15px] font-medium">
                <span className="w-9 h-9 rounded-full bg-[var(--color-accent-muted)] text-[var(--color-accent-ink)] flex items-center justify-center shrink-0">
                  <Icon size={17} />
                </span>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </section>

      </div>

      {/* ── Docked action bar ───────────────────────────────────────────── */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-[var(--color-nav-bg)] backdrop-blur-xl shadow-[0_-6px_24px_rgba(20,24,26,0.08)] px-[var(--page-gutter)] pt-3 pb-safe">
        <div className="max-w-2xl mx-auto flex items-center gap-3 pb-3">
          <GlassButton variant="soft"
            type="button"
            onClick={handleShare}
            className="w-12 h-12 rounded-full bg-[var(--color-surface-2)] flex items-center justify-center text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)] transition-colors cursor-pointer shrink-0"
            aria-label="Share property"
            title="Share property"
          >
            <Share2 size={20} />
          </GlassButton>

          <GlassButton
            type="button"
            onClick={() => setBookingModalOpen(true)}
            className="sk-btn sk-btn-block flex-1"
          >
            Book now
          </GlassButton>
        </div>
      </div>

      {/* ── BOOKING MODAL ───────────────────────────────────────────────── */}
      {bookingModalOpen && (
        <BookingModal
          isOpen={bookingModalOpen}
          onClose={() => setBookingModalOpen(false)}
          property={property}
        />
      )}

    </div>
  );
};
