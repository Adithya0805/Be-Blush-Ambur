import React from 'react';

export const BE_BLUSH_OFFICIAL_LOGO_SRC =
  '/assets/aistudio/BE_BLUSH_Luxury_Beauty_Logo_f2bc86fb.png';

interface BeBlushOfficialLogoProps {
  variant?: 'header' | 'footer' | 'intro' | 'bookingHeader';
  className?: string;
}

const VARIANT_CLASSES: Record<NonNullable<BeBlushOfficialLogoProps['variant']>, string> = {
  header:
    'h-[46px] sm:h-[54px] md:h-[62px] w-auto object-contain select-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]',
  bookingHeader:
    'h-[42px] sm:h-[48px] w-auto object-contain select-none drop-shadow-[0_2px_6px_rgba(6,38,25,0.2)]',
  footer:
    'h-[88px] sm:h-[104px] w-auto object-contain select-none drop-shadow-[0_6px_18px_rgba(229,193,88,0.28)]',
  intro:
    'h-[138px] sm:h-[188px] w-auto object-contain select-none drop-shadow-[0_0_28px_rgba(229,193,88,0.48)]',
};

/**
 * Official BE BLUSH Professional Beauty Salon & Academy Emblem
 * Renders the authoritative metallic gold brush, interlocking BB monogram, and BE BLUSH wordmark PNG.
 */
export const BeBlushOfficialLogo: React.FC<BeBlushOfficialLogoProps> = ({
  variant = 'header',
  className = '',
}) => {
  return (
    <img
      src={BE_BLUSH_OFFICIAL_LOGO_SRC}
      alt="BE BLUSH — Professional Beauty Salon & Academy"
      referrerPolicy="no-referrer"
      draggable={false}
      className={`${VARIANT_CLASSES[variant]} ${className}`}
    />
  );
};
