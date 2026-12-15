import React from 'react';

interface BeBlushOfficialLogoProps {
  variant?: 'header' | 'footer';
  className?: string;
}

/**
 * Official BE BLUSH Beauty Salon & Academy Logo Lockup:
 * Vertical metallic gold makeup brush beside an interlocking white-and-gold "BB" monogram,
 * paired with bold metallic gold serif "BE BLUSH" and uppercase "PROFESSIONAL BEAUTY SALON & ACADEMY".
 * Compact on narrow mobile headers (< 640px) so all header action buttons fit cleanly without clipping.
 */
export const BeBlushOfficialLogo: React.FC<BeBlushOfficialLogoProps> = ({
  variant = 'header',
  className = '',
}) => {
  const isFooter = variant === 'footer';
  const uid = isFooter ? 'bb-footer' : 'bb-header';

  return (
    <span
      className={`inline-flex items-center ${
        isFooter ? 'gap-3.5' : 'gap-2 sm:gap-3'
      } select-none ${className}`}
    >
      {/* Official Emblem: Metallic Gold Makeup Brush + Interlocking White & Gold BB Monogram */}
      <svg
        viewBox="0 0 92 78"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={
          isFooter
            ? 'w-[54px] h-[46px] shrink-0'
            : 'w-[34px] h-[29px] sm:w-[44px] sm:h-[37px] shrink-0'
        }
      >
        <defs>
          <linearGradient id={`${uid}-gold-v`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF0B8" />
            <stop offset="28%" stopColor="#E5C158" />
            <stop offset="62%" stopColor="#D4AF37" />
            <stop offset="100%" stopColor="#9B7218" />
          </linearGradient>
          <linearGradient id={`${uid}-gold-h`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#F8E39A" />
            <stop offset="45%" stopColor="#D4AF37" />
            <stop offset="100%" stopColor="#A67C1E" />
          </linearGradient>
          <linearGradient id={`${uid}-bristle`} x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#FFF4C8" />
            <stop offset="40%" stopColor="#E5C158" />
            <stop offset="85%" stopColor="#C4962C" />
            <stop offset="100%" stopColor="#8C6413" />
          </linearGradient>
        </defs>

        {/* Slightly angled vertical metallic gold makeup brush */}
        <g transform="rotate(11 19 40)">
          {/* Fluffy rounded powder brush bristles */}
          <path
            d="M11 26 C8.5 17 11.5 6.5 19.5 6.5 C27.5 6.5 30.5 17 28 26 Z"
            fill={`url(#${uid}-bristle)`}
          />
          {/* Subtle bristle sheen highlight */}
          <path
            d="M14.5 24 C13.2 17.5 15 10 19.2 9.2"
            stroke="#FFF9E2"
            strokeOpacity="0.65"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          {/* Metallic gold ferrule */}
          <path
            d="M12.2 26.5 L26.8 26.5 L25.2 39.5 L13.8 39.5 Z"
            fill={`url(#${uid}-gold-h)`}
            stroke="#062619"
            strokeWidth="0.7"
          />
          <line x1="13" y1="30" x2="26" y2="30" stroke="#FFF4C8" strokeWidth="0.9" strokeOpacity="0.8" />
          <line x1="13.5" y1="36.2" x2="25.5" y2="36.2" stroke="#6B4B0A" strokeWidth="0.9" strokeOpacity="0.7" />
          {/* Slim tapered handle */}
          <path
            d="M14.2 39.8 L24.8 39.8 L22.2 69.5 C21.9 71.2 17.1 71.2 16.8 69.5 Z"
            fill={`url(#${uid}-gold-v)`}
          />
          {/* Handle specular streak */}
          <line
            x1="17.8"
            y1="42"
            x2="18.7"
            y2="66"
            stroke="#FFF4C8"
            strokeOpacity="0.55"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>

        {/* Small 4-point metallic gleam between brush and BB */}
        <path
          d="M34 21 L35.1 24.1 L38.2 25.2 L35.1 26.3 L34 29.4 L32.9 26.3 L29.8 25.2 L32.9 24.1 Z"
          fill="#FFF0B8"
        />

        {/* Interlocking White "B" (front-left, raised) */}
        <g>
          {/* Solid white vertical stem */}
          <rect x="36" y="25" width="9.5" height="39" rx="1" fill="#FDFBF7" />
          {/* Crisp white upper & lower loops */}
          <path
            d="M44 26.4 H56.5 C64.2 26.4 68.8 30.3 68.8 35.6 C68.8 40.5 64.8 43.9 58.6 44.6 C65.8 45.2 70.4 49.2 70.4 54.8 C70.4 60.8 65.2 64.6 56.6 64.6 H44"
            stroke="#FDFBF7"
            strokeWidth="2.8"
            strokeLinejoin="round"
            fill="none"
          />
          <line x1="45" y1="44.6" x2="58.6" y2="44.6" stroke="#FDFBF7" strokeWidth="2.5" />
        </g>

        {/* Interlocking Metallic Gold "B" (offset right-down) */}
        <g>
          {/* Metallic gold vertical stem */}
          <rect
            x="48.5"
            y="31.5"
            width="9.5"
            height="39"
            rx="1"
            fill={`url(#${uid}-gold-v)`}
          />
          {/* Metallic gold upper & lower loops */}
          <path
            d="M56.5 32.9 H68.8 C76.5 32.9 81.2 36.8 81.2 42.1 C81.2 47.0 77.2 50.4 71.0 51.1 C78.2 51.7 82.8 55.7 82.8 61.3 C82.8 67.3 77.6 71.1 69.0 71.1 H56.5"
            stroke={`url(#${uid}-gold-v)`}
            strokeWidth="2.8"
            strokeLinejoin="round"
            fill="none"
          />
          <line
            x1="57.5"
            y1="51.1"
            x2="71.0"
            y2="51.1"
            stroke={`url(#${uid}-gold-v)`}
            strokeWidth="2.5"
          />
        </g>

        {/* Interlock crossover line so white B weaves cleanly over gold B */}
        <path
          d="M57.5 44.6 C64.2 45.1 68.9 48.2 70.1 52.8"
          stroke="#FDFBF7"
          strokeWidth="2.8"
          strokeLinecap="round"
          fill="none"
        />
      </svg>

      {/* Typography Lockup: Bold Metallic Gold Serif "BE BLUSH" + Responsive Uppercase Subtitle */}
      <span className="flex flex-col items-start leading-none">
        <span
          className={`font-serif-display font-bold whitespace-nowrap bg-gradient-to-b from-[#FFF1BD] via-[#E5C158] to-[#B88A24] bg-clip-text text-transparent ${
            isFooter
              ? 'text-[1.6rem] sm:text-[1.85rem] tracking-[0.14em]'
              : 'text-[1.02rem] sm:text-[1.35rem] tracking-[0.11em] sm:tracking-[0.14em]'
          }`}
        >
          BE BLUSH
        </span>
        <span
          className={`font-medium uppercase text-[#FDFBF7]/90 whitespace-nowrap ${
            isFooter
              ? 'text-[8.5px] sm:text-[9.5px] tracking-[0.22em] mt-1.5'
              : 'hidden sm:block text-[7.5px] md:text-[8px] tracking-[0.18em] md:tracking-[0.2em] mt-1'
          }`}
        >
          PROFESSIONAL BEAUTY SALON &amp; ACADEMY
        </span>
      </span>
    </span>
  );
};
