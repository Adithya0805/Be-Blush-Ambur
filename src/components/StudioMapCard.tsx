import React from 'react';
import { MapPin, ExternalLink, Navigation } from 'lucide-react';
import { useStudioSettings } from '../lib/studioSettings';

export const StudioMapCard: React.FC = () => {
  const studioSettings = useStudioSettings();
  const mapsUrl = studioSettings.mapsUrl;

  return (
    <div className="w-full h-52 sm:h-56 rounded-sm overflow-hidden relative bg-[#F3EFE3] border border-[#E2D7C5] group">
      {/* Custom Architectural Vector Map of Krishnapuram, Ambur */}
      <svg
        viewBox="0 0 640 240"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-cover"
        aria-hidden="true"
      >
        <rect width="640" height="240" fill="#F3EFE3" />

        {/* Urban blocks */}
        <rect x="34" y="22" width="128" height="68" rx="3" fill="#E8E1D0" />
        <rect x="184" y="18" width="150" height="72" rx="3" fill="#E8E1D0" />
        <rect x="362" y="24" width="120" height="66" rx="3" fill="#E8E1D0" />
        <rect x="504" y="20" width="106" height="74" rx="3" fill="#E8E1D0" />
        <rect x="44" y="128" width="136" height="84" rx="3" fill="#E8E1D0" />
        <rect
          x="206"
          y="132"
          width="164"
          height="80"
          rx="3"
          fill="#FAF8F4"
          stroke="#D4AF37"
          strokeWidth="1.4"
        />
        <rect x="394" y="128" width="110" height="82" rx="3" fill="#E8E1D0" />
        <rect x="524" y="132" width="90" height="76" rx="3" fill="#E8E1D0" />

        {/* Soft emerald botanical patch */}
        <rect x="404" y="138" width="90" height="62" rx="2" fill="#0B3524" fillOpacity="0.14" />

        {/* Arterial roads */}
        <path d="M0 108 H640" stroke="#FFFFFF" strokeWidth="14" />
        <path d="M0 108 H640" stroke="#D4C9B4" strokeWidth="1" strokeDasharray="6 6" />
        <path d="M172 0 V240" stroke="#FFFFFF" strokeWidth="10" />
        <path d="M350 0 V240" stroke="#FFFFFF" strokeWidth="12" />
        <path d="M512 0 V240" stroke="#FFFFFF" strokeWidth="9" />

        {/* Highway NH-48 Curve */}
        <path d="M0 218 Q 290 198 640 226" stroke="#FFFFFF" strokeWidth="11" />

        {/* Road Labels */}
        <text x="220" y="112" fill="#4E5852" fontSize="10" fontWeight="600" letterSpacing="1.2">
          S.K. ROAD · KRISHNAPURAM
        </text>
        <text x="54" y="213" fill="#4E5852" fontSize="9" fontWeight="500" letterSpacing="1">
          AMBUR TOWN CENTER
        </text>

        {/* Studio Location Marker Halo */}
        <circle cx="288" cy="134" r="30" fill="#062619" fillOpacity="0.14" />
        <circle cx="288" cy="134" r="17" fill="#D4AF37" fillOpacity="0.34" />
      </svg>

      {/* Center Studio Pin */}
      <div className="absolute top-[46%] left-[45%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none">
        <div className="w-10 h-10 rounded-sm bg-[#062619] text-[#E5C158] border border-[#D4AF37]/60 shadow-lg flex items-center justify-center ring-4 ring-white">
          <MapPin className="w-5 h-5" />
        </div>
      </div>

      {/* Bottom Studio Tag & Open Maps CTA */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
        <div className="min-w-0 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-sm shadow-sm flex items-center gap-1.5 border border-[#E2D7C5]">
          <Navigation className="w-3.5 h-3.5 text-[#9E7828] shrink-0" />
          <span className="text-[11px] sm:text-xs font-semibold text-[#13221B] truncate">
            {`BE BLUSH · ${studioSettings.cityShort}`}
          </span>
        </div>

        <a
          href={mapsUrl}
          target="_blank"
          rel="noreferrer"
          className="shrink-0 bg-[#062619] hover:bg-[#0B3524] text-[#E5C158] px-3 sm:px-3.5 py-1.5 rounded-sm shadow-sm text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 transition-colors border border-[#D4AF37]/40 whitespace-nowrap"
        >
          <span>Open in Maps</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>
      </div>
    </div>
  );
};
