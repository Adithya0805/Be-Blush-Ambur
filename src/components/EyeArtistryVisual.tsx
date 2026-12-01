import React from 'react';

export const EyeArtistryVisual: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-gradient-to-br from-[#f9ecee] via-[#f1dfe2] to-[#e9d2d6] flex items-center justify-center ${className}`}
      role="img"
      aria-label="Editorial artistic illustration of HD cut crease rose-gold eye makeup, contour palette, and fine blending brushes"
    >
      <svg
        viewBox="0 0 480 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        <defs>
          <radialGradient id="glowRose" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#ffd9dd" stopOpacity="0.85" />
            <stop offset="60%" stopColor="#e8c2c7" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#8a4853" stopOpacity="0.08" />
          </radialGradient>
          <linearGradient id="cutCreaseLid" x1="120" y1="120" x2="360" y2="210" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#a6606b" />
            <stop offset="50%" stopColor="#8a4853" />
            <stop offset="100%" stopColor="#5d2b35" />
          </linearGradient>
          <linearGradient id="goldShimmer" x1="150" y1="160" x2="310" y2="200" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fff3e6" />
            <stop offset="50%" stopColor="#f0cbb8" />
            <stop offset="100%" stopColor="#d49a89" />
          </linearGradient>
        </defs>

        {/* Soft ambient backdrop */}
        <rect width="480" height="360" fill="url(#glowRose)" />

        {/* Editorial geometric framing arcs */}
        <circle cx="240" cy="180" r="138" stroke="#8a4853" strokeOpacity="0.16" strokeWidth="1" />
        <circle cx="240" cy="180" r="112" stroke="#8a4853" strokeOpacity="0.1" strokeDasharray="4 6" strokeWidth="1" />

        {/* Feathered brow arch */}
        <path
          d="M108 118C164 82 252 78 366 116C320 96 232 94 118 126Z"
          fill="#3a2428"
          fillOpacity="0.85"
        />

        {/* Cut crease shadow & shimmer lid */}
        <path
          d="M126 176C166 118 274 116 346 168C314 148 228 136 146 176Z"
          fill="url(#cutCreaseLid)"
          fillOpacity="0.9"
        />
        <path
          d="M144 176C184 142 268 144 318 174C282 192 198 194 144 176Z"
          fill="url(#goldShimmer)"
        />

        {/* Winged precision liner & iris */}
        <path
          d="M132 178C178 152 276 154 364 166C330 184 264 198 196 192C162 189 144 184 132 178Z"
          fill="#fff8f8"
        />
        <circle cx="236" cy="175" r="21" fill="#4f3337" />
        <circle cx="236" cy="175" r="10" fill="#1e1b1c" />
        <circle cx="242" cy="169" r="3.5" fill="#ffffff" fillOpacity="0.9" />

        <path
          d="M126 176C182 146 284 146 378 156C358 164 334 170 306 168C252 154 182 156 126 176Z"
          fill="#1e1b1c"
        />

        {/* Rose-gold shimmer flecks */}
        <circle cx="192" cy="158" r="2" fill="#fff8f8" />
        <circle cx="215" cy="152" r="1.5" fill="#fff8f8" />
        <circle cx="268" cy="154" r="2.2" fill="#fff8f8" />
        <circle cx="288" cy="160" r="1.4" fill="#fff8f8" />

        {/* Precision Makeup Brush Silhouette */}
        <g transform="translate(320 218) rotate(-32)">
          <rect x="0" y="18" width="8" height="105" rx="4" fill="#8a4853" />
          <rect x="0" y="0" width="8" height="22" rx="1" fill="#d7c1c3" />
          <path d="M0 0C0 -14 8 -14 8 0Z" fill="#524345" />
        </g>

        {/* Subtle Academy Atelier caption */}
        <text
          x="240"
          y="296"
          textAnchor="middle"
          fill="#70343e"
          fontSize="11"
          letterSpacing="3"
          fontFamily="Plus Jakarta Sans, sans-serif"
          fontWeight="600"
        >
          COLOR THEORY · CUT CREASE STUDIO
        </text>
      </svg>
    </div>
  );
};
