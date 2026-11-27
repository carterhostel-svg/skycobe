import React, { useRef } from 'react';
import { MapPin, Star, Footprints } from 'lucide-react';
import { ExtendedProperty } from '../data';
import { formatPrice } from '../lib/formatPrice';
import { VaporFavoriteButton } from './VaporFavoriteButton';

interface HostelCardProps {
  property: ExtendedProperty;
  isSaved: boolean;
  onToggleSave: (id: number | string) => void;
  onReserve: (property: ExtendedProperty) => void;
  onViewDetails: (id: number | string) => void;
  featured?: boolean;
}

// Clean simple location display helper
export const formatSimpleLocation = (rawLoc?: string): string => {
  if (!rawLoc) return 'Legon';
  const lower = rawLoc.toLowerCase();
  if (lower.includes('legon')) return 'Legon';
  if (lower.includes('ayeduase') || lower.includes('knust') || lower.includes('kumasi')) return 'Ayeduase';
  if (lower.includes('cape coast') || lower.includes('ucc')) return 'Cape Coast';
  if (lower.includes('madina') || lower.includes('upsa')) return 'Madina';
  return rawLoc.split('·')[0].split(',')[0].trim();
};

export const HostelCard: React.FC<HostelCardProps> = ({
  property,
  isSaved,
  onToggleSave,
  onReserve,
  onViewDetails,
}) => {
  const images = property.images && property.images.length > 0 ? property.images : [property.img];
  const primaryImage = images[0] || property.img;
  const simpleLoc = formatSimpleLocation(property.loc);
  const cardImgRef = useRef<HTMLImageElement | null>(null);

  return (
    <article
      onClick={() => onViewDetails(property.id)}
      className="sk-card group relative w-full overflow-hidden cursor-pointer transition-shadow duration-200 hover:shadow-[var(--shadow-float-val)]"
    >
      <div className="relative w-full aspect-[16/11] sm:aspect-[16/9] overflow-hidden bg-[var(--color-surface-2)]">
        <img
          ref={cardImgRef}
          src={primaryImage}
          alt={property.name}
          loading="lazy"
          crossOrigin={primaryImage?.startsWith('http') ? 'anonymous' : undefined}
          className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />

        {/* Subtle top fade keeps the overlay controls legible on bright photos */}
        <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/30 to-transparent pointer-events-none" />

        <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 h-8 pl-2.5 pr-3 rounded-full bg-white/95 text-[#1f2327] text-[13px] font-semibold shadow-sm">
          <MapPin size={14} className="text-[#00875d]" />
          {simpleLoc}
        </span>

        <div className="absolute top-2.5 right-2.5 z-10">
          <VaporFavoriteButton
            isSaved={isSaved}
            size="lg"
            tone="overlay"
            backgroundImageRef={cardImgRef}
            ariaLabel={isSaved ? 'Remove hostel from saved' : 'Save hostel'}
            onToggle={(e) => {
              e.stopPropagation();
              onToggleSave(property.id);
            }}
          />
        </div>
      </div>

      <div className="p-4 sm:p-5 flex flex-col gap-3.5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[18px] sm:text-[19px] font-semibold text-[var(--color-text-primary)] tracking-[-0.01em] leading-snug line-clamp-2">
            {property.name}
          </h3>
          {property.rating ? (
            <span className="shrink-0 inline-flex items-center gap-1 text-[14px] font-semibold text-[var(--color-text-primary)] tabular-nums pt-0.5">
              <Star size={15} className="fill-amber-400 text-amber-400" />
              {property.rating}
            </span>
          ) : null}
        </div>

        {property.walkingMin ? (
          <p className="flex items-center gap-1.5 text-[14px] text-[var(--color-text-secondary)] -mt-1.5">
            <Footprints size={15} className="shrink-0" />
            {property.walkingMin} min walk to campus
          </p>
        ) : null}

        <div className="flex items-center justify-between gap-4 pt-3.5 border-t border-[var(--color-border-subtle)]">
          <div className="min-w-0">
            <span className="block text-[12px] text-[var(--color-text-secondary)] leading-none mb-1">Per semester</span>
            <span className="text-[20px] font-bold text-[var(--color-text-primary)] tabular-nums whitespace-nowrap leading-none">
              {formatPrice(property.priceNum, '')}
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onReserve(property);
            }}
            className="sk-btn shrink-0"
          >
            Book Now
          </button>
        </div>
      </div>
    </article>
  );
};
