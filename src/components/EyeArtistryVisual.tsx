import React from 'react';

export const EyeArtistryVisual: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-gradient-to-br from-[#003b35] via-[#044a42] to-[#002b26] flex items-center justify-center ${className}`}
      role="img"
      aria-label="Editorial artistic illustration of HD cut crease champagne-gold eye makeup, contour palette, and fine blending brushes"
    >
      <svg
        viewBox="0 0 480 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        <defs>
          <radialGradient id="glowEmerald" cx="50%" cy="45%" r="58%">
            <stop offset="0%" stopColor="#d6ad45" stopOpacity="0.22" />
            <stop offset="55%" stopColor="#07524a" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#002b26" stopOpacity="0.1" />
          </radialGradient>
          <linearGradient id="cutCreaseLid" x1="120" y1="120" x2="360" y2="210" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#d6ad45" />
            <stop offset="50%" stopColor="#b08624" />
            <stop offset="100%" stopColor="#6e510e" />
          </linearGradient>
          <linearGradient id="goldShimmer" x1="150" y1="160" x2="310" y2="200" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fcfaf4" />
            <stop offset="50%" stopColor="#f3dfa5" />
            <stop offset="100%" stopColor="#d6ad45" />
          </linearGradient>
        </defs>

        {/* Soft ambient backdrop */}
        <rect width="480" height="360" fill="url(#glowEmerald)" />

        {/* Editorial geometric framing arcs */}
        <circle cx="240" cy="180" r="138" stroke="#d6ad45" strokeOpacity="0.24" strokeWidth="1" />
        <circle cx="240" cy="180" r="112" stroke="#b7c7b5" strokeOpacity="0.18" strokeDasharray="4 6" strokeWidth="1" />

        {/* Feathered brow arch */}
        <path
          d="M108 118C164 82 252 78 366 116C320 96 232 94 118 126Z"
          fill="#f8f5ec"
          fillOpacity="0.88"
        />

        {/* Cut crease shadow & shimmer lid */}
        <path
          d="M126 176C166 118 274 116 346 168C314 148 228 136 146 176Z"
          fill="url(#cutCreaseLid)"
          fillOpacity="0.92"
        />
        <path
          d="M144 176C184 142 268 144 318 174C282 192 198 194 144 176Z"
          fill="url(#goldShimmer)"
        />

        {/* Winged precision liner & iris */}
        <path
          d="M132 178C178 152 276 154 364 166C330 184 264 198 196 192C162 189 144 184 132 178Z"
          fill="#f8f5ec"
        />
        <circle cx="236" cy="175" r="21" fill="#003b35" />
        <circle cx="236" cy="175" r="10" fill="#101a18" />
        <circle cx="242" cy="169" r="3.5" fill="#ffffff" fillOpacity="0.92" />

        <path
          d="M126 176C182 146 284 146 378 156C358 164 334 170 306 168C252 154 182 156 126 176Z"
          fill="#101a18"
        />

        {/* Champagne-gold shimmer flecks */}
        <circle cx="192" cy="158" r="2" fill="#fcfaf4" />
        <circle cx="215" cy="152" r="1.5" fill="#fcfaf4" />
        <circle cx="268" cy="154" r="2.2" fill="#fcfaf4" />
        <circle cx="288" cy="160" r="1.4" fill="#fcfaf4" />

        {/* Precision Makeup Brush Silhouette */}
        <g transform="translate(320 218) rotate(-32)">
          <rect x="0" y="18" width="8" height="105" rx="4" fill="#d6ad45" />
          <rect x="0" y="0" width="8" height="22" rx="1" fill="#f8f5ec" />
          <path d="M0 0C0 -14 8 -14 8 0Z" fill="#b7c7b5" />
        </g>

        {/* Subtle Academy Atelier caption */}
        <text
          x="240"
          y="296"
          textAnchor="middle"
          fill="#f8f5ec"
          fillOpacity="0.88"
          fontSize="11"
          letterSpacing="3"
          fontFamily="Inter, sans-serif"
          fontWeight="600"
        >
          COLOR THEORY · CUT CREASE STUDIO
        </text>
      </svg>
    </div>
  );
};
