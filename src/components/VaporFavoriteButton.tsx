import React, { useState } from 'react';
import { Heart } from 'lucide-react';
import { GlassButton } from './GlassButton';

interface VaporFavoriteButtonProps {
  isSaved: boolean;
  onToggle: (e: React.MouseEvent<HTMLButtonElement>) => void;
  ariaLabel?: string;
  size?: 'md' | 'lg';
  /** kept so existing call sites keep working; the glass now matches the other icon buttons */
  tone?: 'overlay' | 'surface';
  backgroundImageRef?: React.RefObject<HTMLImageElement | null>;
}

/**
 * Favorite (heart) button. Uses the same liquid vapor glass as the notification,
 * theme and back buttons, so every icon button on the site has the same texture.
 */
export const VaporFavoriteButton: React.FC<VaporFavoriteButtonProps> = ({
  isSaved,
  onToggle,
  ariaLabel = 'Save hostel',
  size = 'md',
}) => {
  const [pulseKey, setPulseKey] = useState(0);
  const dims = size === 'lg' ? 'w-12 h-12' : 'w-11 h-11';

  return (
    <GlassButton
      type="button"
      variant="white"
      onClick={(e) => {
        setPulseKey((k) => k + 1);
        onToggle(e);
      }}
      aria-label={ariaLabel}
      aria-pressed={isSaved}
      className={`sk-iconbtn sk-iconbtn-round ${dims} select-none`}
    >
      <Heart
        key={`heart-${pulseKey}-${isSaved}`}
        size={size === 'lg' ? 20 : 19}
        strokeWidth={2.2}
        className={`transition-colors duration-200 ${pulseKey > 0 ? 'vapor-heart-animate' : ''} ${
          isSaved ? 'fill-rose-500 text-rose-500' : 'text-[var(--color-text-primary)]'
        }`}
      />
    </GlassButton>
  );
};
