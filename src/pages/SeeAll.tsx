import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Map as MapIcon, SearchX } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { PropertyCard } from '../components/PropertyCard';
import { PageHeader } from '../components/layout/PageHeader';
import { GlassButton } from '../components/GlassButton';
import { findNearestCampus } from '../lib/campuses';
import type { Property } from '../types';

type Collection = 'featured' | 'nearby' | 'new' | 'all';
type Sort = 'recommended' | 'price-asc' | 'price-desc' | 'rating' | 'closest';

const TABS: { id: Exclude<Collection, 'all'>; label: string }[] = [
  { id: 'featured', label: 'Featured' },
  { id: 'nearby', label: 'Nearby' },
  { id: 'new', label: 'New listings' },
];

const TITLES: Record<Collection, string> = {
  featured: 'Featured picks',
  nearby: 'Closest to campus',
  new: 'New listings',
  all: 'All hostels',
};

const SORTS: { id: Sort; label: string }[] = [
  { id: 'recommended', label: 'Recommended' },
  { id: 'closest', label: 'Closest' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
  { id: 'rating', label: 'Top rated' },
];

const campusDistance = (p: Property) => findNearestCampus(p.lat, p.lng).distanceM;
const numericId = (p: Property) => Number(p.id) || 0;

/** The order each collection starts in, from real listing data. */
function baseOrder(list: Property[], kind: Collection): Property[] {
  const copy = [...list];
  switch (kind) {
    case 'featured':
      // best rated first, more reviews break ties; the top picks only
      return copy.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews).slice(0, 9);
    case 'nearby':
      return copy.sort((a, b) => campusDistance(a) - campusDistance(b));
    case 'new':
      // hostels added by hosts come first, then the newest built-in ones
      return copy.sort((a, b) => Number(Boolean(b.dbId)) - Number(Boolean(a.dbId)) || numericId(b) - numericId(a));
    default:
      return copy;
  }
}

function applySort(list: Property[], sort: Sort): Property[] {
  if (sort === 'recommended') return list;
  const copy = [...list];
  switch (sort) {
    case 'price-asc': return copy.sort((a, b) => a.priceNum - b.priceNum);
    case 'price-desc': return copy.sort((a, b) => b.priceNum - a.priceNum);
    case 'rating': return copy.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
    case 'closest': return copy.sort((a, b) => campusDistance(a) - campusDistance(b));
  }
}

export const SeeAll: React.FC = () => {
  const { type } = useParams<{ type: string }>();
  const navigate = useNavigate();
  const { properties, savedProperties, toggleSave, setSelectedPropertyId } = useAppContext();
  const [sort, setSort] = useState<Sort>('recommended');

  const kind: Collection = type === 'featured' || type === 'nearby' || type === 'new' ? type : 'all';

  const list = useMemo(() => applySort(baseOrder(properties, kind), sort), [properties, kind, sort]);

  return (
    <div className="flex flex-col flex-1 bg-app-bg w-full min-h-screen animate-fadeIn">
      <PageHeader title={TITLES[kind]} showBackButton={true} onBack={() => navigate(-1)} />

      <div className="w-full px-[var(--page-gutter)] pt-2 pb-32">
        <div className="max-w-screen-xl mx-auto w-full flex flex-col gap-4">
          {/* Collections */}
          <div className="flex gap-2 overflow-x-auto hide-scrollbar" role="tablist" aria-label="Collections">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={kind === t.id}
                className="sk-chip"
                data-active={kind === t.id}
                onClick={() => { setSort('recommended'); navigate(`/see-all/${t.id}`, { replace: true }); }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Sort + count */}
          <div className="flex items-center justify-between gap-3">
            <p className="text-[14px] text-[var(--color-text-secondary)] shrink-0" aria-live="polite">
              {list.length} {list.length === 1 ? 'hostel' : 'hostels'}
            </p>
            <div className="flex gap-2 overflow-x-auto hide-scrollbar" role="group" aria-label="Sort by">
              {SORTS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="sk-chip"
                  data-active={sort === s.id}
                  aria-pressed={sort === s.id}
                  onClick={() => setSort(s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {list.length === 0 ? (
            <div className="sk-card py-10 px-6 text-center flex flex-col items-center gap-2">
              <SearchX size={44} strokeWidth={1.5} className="text-[var(--color-accent)]" />
              <h2 className="text-[17px] font-semibold">No hostels here yet</h2>
              <p className="text-[14px] text-[var(--color-text-secondary)] max-w-sm leading-relaxed">New listings appear as soon as hosts publish them. Try the map to see what is near your campus.</p>
              <GlassButton type="button" className="sk-btn mt-3" onClick={() => navigate('/explore')}>Open the map</GlassButton>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {list.map((property) => (
                  <PropertyCard
                    key={property.id}
                    property={property}
                    isSaved={savedProperties.includes(property.id)}
                    onToggleSave={toggleSave}
                    onClick={() => {
                      setSelectedPropertyId(property.id);
                      navigate('/details');
                    }}
                    layout="full-width-clean"
                  />
                ))}
              </div>
              <div className="flex justify-center pt-2">
                <GlassButton type="button" className="sk-btn sk-btn-soft" onClick={() => navigate('/explore')}>
                  <MapIcon size={18} /> View on map
                </GlassButton>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
