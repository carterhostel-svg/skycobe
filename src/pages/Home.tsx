import { useNotifications } from '../lib/useNotifications';
import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  Bell,
  Zap,
  Snowflake,
  X,
  Building2,
  Sun,
  Moon
} from 'lucide-react';
import defaultAvatar from '../assets/images/student_alex_avatar_1793064702975.jpg';
import { useAppContext } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { ExtendedProperty } from '../data';
import { HostelCard } from '../components/HostelCard';
import { BookingModal } from '../components/BookingModal';

import { GlassButton } from '../components/GlassButton';
const CATEGORIES = [
  { id: 'all', label: 'All Hostels' },
  { id: 'legon', label: 'Legon' },
  { id: 'ayeduase', label: 'Ayeduase' },
  { id: 'cape-coast', label: 'Cape Coast' },
  { id: 'madina', label: 'Madina' },
];

export const Home: React.FC = () => {
  const { properties, savedProperties, toggleSave, setSelectedPropertyId, showToast, user, profile } = useAppContext();
  const displayName: string =
    profile?.full_name || user?.user_metadata?.full_name || 'Alex Owusu';
  const firstName = displayName.split(' ')[0];
  const avatarSrc: string =
    profile?.avatar_url || user?.user_metadata?.avatar_url || defaultAvatar;
  const { resolved, toggle } = useTheme();
  const navigate = useNavigate();
  const { unread: unreadCount } = useNotifications();

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);
  
  // Advanced filters
  const [maxBudget, setMaxBudget] = useState<number>(9000);
  const [maxWalkingMin, setMaxWalkingMin] = useState<number>(15);
  const [requireGenerator, setRequireGenerator] = useState(false);
  const [requireAc, setRequireAc] = useState(false);
  const [sortBy, setSortBy] = useState<'recommended' | 'price-asc' | 'price-desc' | 'walk-time'>('recommended');

  // Booking Modal State
  const [modalProperty, setModalProperty] = useState<ExtendedProperty | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Cast properties
  const extendedProperties = properties as ExtendedProperty[];

  // Filtered Hostels
  const filteredProperties = useMemo(() => {
    let list = [...extendedProperties];

    // Simple Location Filter
    if (activeCategory === 'legon') {
      list = list.filter((p) => p.loc.toLowerCase().includes('legon'));
    } else if (activeCategory === 'ayeduase') {
      list = list.filter((p) => p.loc.toLowerCase().includes('ayeduase') || p.loc.toLowerCase().includes('knust'));
    } else if (activeCategory === 'cape-coast') {
      list = list.filter((p) => p.loc.toLowerCase().includes('cape coast') || p.loc.toLowerCase().includes('ucc'));
    } else if (activeCategory === 'madina') {
      list = list.filter((p) => p.loc.toLowerCase().includes('madina') || p.loc.toLowerCase().includes('upsa'));
    }

    // Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.loc.toLowerCase().includes(q)
      );
    }

    // Advanced Budget Filter
    list = list.filter((p) => p.priceNum <= maxBudget);

    // Walking Time Filter
    if (maxWalkingMin < 15) {
      list = list.filter((p) => (p.walkingMin || 6) <= maxWalkingMin);
    }

    // Generator & AC
    if (requireGenerator) {
      list = list.filter((p) => p.tags?.includes('gen'));
    }
    if (requireAc) {
      list = list.filter((p) => p.tags?.includes('ac') || p.roomTiers?.some((t) => t.hasAc));
    }

    // Sorting
    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.priceNum - b.priceNum);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.priceNum - a.priceNum);
    } else if (sortBy === 'walk-time') {
      list.sort((a, b) => (a.walkingMin || 10) - (b.walkingMin || 10));
    }

    return list;
  }, [
    extendedProperties,
    activeCategory,
    searchQuery,
    maxBudget,
    maxWalkingMin,
    requireGenerator,
    requireAc,
    sortBy,
  ]);

  const handleOpenReserve = (property: ExtendedProperty) => {
    setModalProperty(property);
    setIsModalOpen(true);
  };

  const handleViewDetails = (id: number | string) => {
    setSelectedPropertyId(id);
    navigate('/details');
  };

  const toggleTheme = () => {
    const nextLabel = resolved === 'dark' ? 'Light theme' : 'Dark theme';
    toggle();
    showToast(`Switched to ${nextLabel}`);
  };

  const resetAdvanced = () => {
    setMaxBudget(9000);
    setMaxWalkingMin(15);
    setRequireGenerator(false);
    setRequireAc(false);
  };

  return (
    <div className="w-full min-h-screen bg-[var(--color-bg)] text-[var(--color-text-primary)]">
      <div className="max-w-5xl mx-auto px-[var(--page-gutter)] pt-5 pb-32 flex flex-col gap-5">

        {/* ── Top bar: identity + quick actions ─────────────────────────── */}
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="flex items-center gap-3 text-left cursor-pointer group"
            aria-label="Open profile"
          >
            <span className="relative">
              <img
                src={avatarSrc}
                alt={displayName}
                className="w-12 h-12 rounded-full object-cover"
              />
              <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-[var(--color-accent)]" />
            </span>
            <span className="flex flex-col">
              <span className="text-[13px] text-[var(--color-text-secondary)] leading-tight">Hi {firstName}</span>
              <span className="text-[19px] font-semibold text-[var(--color-text-primary)] tracking-[-0.01em] leading-snug">
                Welcome back
              </span>
            </span>
          </button>

          <div className="flex items-center gap-2">
            <GlassButton
              type="button"
              onClick={toggleTheme}
              className="sk-iconbtn sk-iconbtn-round w-11 h-11"
              aria-label={resolved === 'dark' ? 'Switch to Light theme' : 'Switch to Dark theme'}
              title={resolved === 'dark' ? 'Switch to Light theme' : 'Switch to Dark theme'}
            >
              {resolved === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
            </GlassButton>

            <GlassButton
              type="button"
              onClick={() => navigate('/notifications')}
              className="sk-iconbtn sk-iconbtn-round w-11 h-11 relative"
              aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
            >
              <Bell size={19} />
              {unreadCount > 0 && <span className="absolute top-2.5 right-3 w-2.5 h-2.5 rounded-full bg-[var(--color-required)]" />}
            </GlassButton>
          </div>
        </header>

        {/* ── Search + filter ───────────────────────────────────────────── */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hostel or area"
              aria-label="Search hostels"
              className="sk-input sk-input-canvas pl-11 pr-11"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-2)] cursor-pointer"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <GlassButton
            variant={showFilterDrawer ? 'primary' : 'white'}
            type="button"
            onClick={() => setShowFilterDrawer(!showFilterDrawer)}
            aria-label="Filter Options"
            aria-expanded={showFilterDrawer}
            className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${showFilterDrawer ? 'text-[var(--color-button-text)]' : 'text-[var(--color-text-primary)]'}`}
          >
            <SlidersHorizontal size={19} />
          </GlassButton>
        </div>

        {/* ── Advanced filters ──────────────────────────────────────────── */}
        {showFilterDrawer && (
          <section className="sk-card p-5 animate-fadeIn flex flex-col gap-5" aria-label="Refine search">
            <div className="flex items-center justify-between">
              <h2 className="sk-section-title">Refine search</h2>
              <button
                type="button"
                onClick={resetAdvanced}
                className="text-[15px] font-semibold text-[var(--color-accent-ink)] hover:underline cursor-pointer"
              >
                Reset all
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-baseline">
                  <label htmlFor="max-budget" className="text-[15px] font-semibold">Max budget</label>
                  <span className="text-[15px] text-[var(--color-accent-ink)] font-bold tabular-nums">GH₵ {maxBudget.toLocaleString()}</span>
                </div>
                <input
                  id="max-budget"
                  type="range"
                  min="2000"
                  max="12000"
                  step="500"
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(Number(e.target.value))}
                  className="sk-range"
                  style={{ '--fill': `${((maxBudget - 2000) / (12000 - 2000)) * 100}%` } as React.CSSProperties}
                />
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-baseline">
                  <label htmlFor="max-walk" className="text-[15px] font-semibold">Max walk</label>
                  <span className="text-[15px] text-[var(--color-accent-ink)] font-bold tabular-nums">{maxWalkingMin} mins</span>
                </div>
                <input
                  id="max-walk"
                  type="range"
                  min="3"
                  max="20"
                  step="1"
                  value={maxWalkingMin}
                  onChange={(e) => setMaxWalkingMin(Number(e.target.value))}
                  className="sk-range"
                  style={{ '--fill': `${((maxWalkingMin - 3) / (20 - 3)) * 100}%` } as React.CSSProperties}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                aria-pressed={requireGenerator}
                onClick={() => setRequireGenerator(!requireGenerator)}
                className="sk-chip"
              >
                <Zap size={15} />
                Standby generator
              </button>
              <button
                type="button"
                aria-pressed={requireAc}
                onClick={() => setRequireAc(!requireAc)}
                className="sk-chip"
              >
                <Snowflake size={15} />
                Air conditioned
              </button>
            </div>
          </section>
        )}

        {/* ── Campus chips ──────────────────────────────────────────────── */}
        <div className="overflow-x-auto scrollbar-hide -mx-5 px-5 sm:mx-0 sm:px-0" role="tablist" aria-label="Campus">
          <div className="flex items-center gap-2.5 pb-0.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={activeCategory === cat.id}
                data-active={activeCategory === cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className="sk-chip"
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Section header ────────────────────────────────────────────── */}
        <div id="popular-hostels-section" className="flex items-center justify-between pt-1">
          <h2 className="text-[20px] font-bold tracking-[-0.01em]">
            Popular Hostels
            <span className="ml-2 text-[14px] font-medium text-[var(--color-text-secondary)] tabular-nums">
              {filteredProperties.length}
            </span>
          </h2>

          <button
            type="button"
            onClick={() => {
              setActiveCategory('all');
              setSearchQuery('');
            }}
            className="text-[15px] font-semibold text-[var(--color-accent-ink)] hover:underline cursor-pointer"
          >
            View all
          </button>
        </div>

        {/* ── Results ───────────────────────────────────────────────────── */}
        {filteredProperties.length === 0 ? (
          <div className="py-14 px-6 text-center flex flex-col items-center">
            <Building2 size={52} strokeWidth={1.5} className="text-[var(--color-accent)] mb-4" />
            <h3 className="text-[18px] font-semibold">No hostels matched your filters</h3>
            <p className="text-[15px] text-[var(--color-text-secondary)] max-w-sm mt-1.5 leading-relaxed">
              Try widening your search, raising your budget, or clearing the campus filter.
            </p>
            <GlassButton
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategory('all');
                setMaxBudget(9000);
                setMaxWalkingMin(15);
              }}
              className="sk-btn mt-5"
            >
              Reset filters
            </GlassButton>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredProperties.map((property, idx) => (
              <HostelCard
                key={property.id}
                property={property}
                featured={idx === 0}
                isSaved={savedProperties.includes(property.id)}
                onToggleSave={toggleSave}
                onReserve={handleOpenReserve}
                onViewDetails={handleViewDetails}
              />
            ))}
          </div>
        )}

      </div>

      {/* ── DIRECT BOOKING MODAL ────────────────────────────────────────── */}
      {isModalOpen && modalProperty && (
        <BookingModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          property={modalProperty}
        />
      )}
    </div>
  );
};
