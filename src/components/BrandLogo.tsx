import React from 'react';

export const OFFICIAL_LOGO_SRC = '/assets/aistudio/be_blush_logo_transparent_78098a2a.png';

interface BrandLogoProps {
  variant?: 'header' | 'hero' | 'footer' | 'compact';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['variant']>, string> = {
  header: 'h-11 sm:h-12 md:h-14 w-auto',
  compact: 'h-10 sm:h-11 w-auto',
  hero: 'h-20 sm:h-24 md:h-28 w-auto',
  footer: 'h-24 sm:h-28 w-auto',
};

/**
 * Official BE BLUSH transparent PNG logo renderer.
 * Preserves the exact original artwork, aspect ratio, gold & white colors,
 * without cropping, stretching, or recoloring.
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
