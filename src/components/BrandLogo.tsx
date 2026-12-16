import React from 'react';
import { BE_BLUSH_OFFICIAL_LOGO_SRC } from './BeBlushOfficialLogo';

export const OFFICIAL_LOGO_SRC = BE_BLUSH_OFFICIAL_LOGO_SRC;

interface BrandLogoProps {
  variant?: 'header' | 'hero' | 'footer' | 'compact' | 'intro';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['variant']>, string> = {
  header: 'h-[48px] sm:h-[56px] md:h-[62px] w-auto drop-shadow-[0_3px_14px_rgba(0,0,0,0.52)]',
  compact: 'h-11 sm:h-12 w-auto drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]',
  hero: 'h-24 sm:h-32 md:h-36 w-auto drop-shadow-[0_10px_28px_rgba(0,0,0,0.65)]',
  footer: 'h-24 sm:h-28 w-auto drop-shadow-[0_6px_18px_rgba(229,193,88,0.28)]',
  intro: 'h-32 sm:h-40 md:h-48 w-auto drop-shadow-[0_0_28px_rgba(229,193,88,0.48)]',
};

/**
 * Official BE BLUSH transparent PNG logo renderer across portals.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'header',
  className = '',
}) => {
  return (
    <img
      src={OFFICIAL_LOGO_SRC}
      alt="BE BLUSH Professional Beauty Salon & Academy"
      referrerPolicy="no-referrer"
      decoding="async"
      draggable={false}
      className={`object-contain select-none shrink-0 ${SIZE_CLASSES[variant]} ${className}`}
    />
  );
};
