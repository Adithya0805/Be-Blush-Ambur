import React from 'react';

export const OFFICIAL_LOGO_SRC = '/assets/aistudio/be_blush_logo_transparent_78098a2a.png';

interface BrandLogoProps {
  variant?: 'header' | 'hero' | 'footer' | 'compact' | 'intro';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['variant']>, string> = {
  header: 'h-[4.25rem] sm:h-[4.75rem] md:h-[5.5rem] w-auto -ml-1.5 drop-shadow-[0_3px_14px_rgba(0,0,0,0.52)]',
  compact: 'h-16 sm:h-[4.5rem] w-auto -ml-1.5 drop-shadow-[0_3px_12px_rgba(0,0,0,0.52)]',
  hero: 'h-28 sm:h-36 md:h-40 w-auto drop-shadow-[0_10px_28px_rgba(0,0,0,0.65)]',
  footer: 'h-28 sm:h-32 w-auto -ml-3.5 -my-2.5',
  intro: 'h-36 sm:h-44 md:h-52 w-auto',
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

