import React from 'react';

export const OFFICIAL_LOGO_SRC = '/assets/aistudio/be_blush_logo_transparent_78098a2a.png';

interface BrandLogoProps {
  variant?: 'header' | 'hero' | 'footer' | 'compact' | 'intro';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['variant']>, string> = {
  header: 'h-12 sm:h-13 md:h-14 w-auto -ml-2',
  compact: 'h-12 sm:h-12 w-auto -ml-2',
  hero: 'h-[4.25rem] sm:h-20 md:h-24 w-auto -ml-3.5 sm:-ml-4 -my-2.5',
  footer: 'h-24 sm:h-28 w-auto -ml-3.5 -my-2.5',
  intro: 'h-32 sm:h-40 md:h-44 w-auto',
};

/**
 * Official BE BLUSH transparent PNG logo renderer.
 * Preserves the exact original artwork, aspect ratio, gold & white colors,
 * while optically compensating for the PNG's outer transparent margins
 * so it aligns cleanly with surrounding typography across all mobile & desktop screens.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'header',
  className = '',
}) => {
  return (
    <img
      src={OFFICIAL_LOGO_SRC}
      alt="BE BLUSH Beauty Salon & Academy"
      referrerPolicy="no-referrer"
      decoding="async"
      className={`object-contain select-none shrink-0 ${SIZE_CLASSES[variant]} ${className}`}
    />
  );
};

