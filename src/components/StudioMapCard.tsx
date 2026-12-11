import React from 'react';
import { MapPin, ExternalLink, Navigation } from 'lucide-react';

export const StudioMapCard: React.FC = () => {
  const mapsUrl =
    'https://www.google.com/maps/search/?api=1&query=S.K.+Road+Krishnapuram+Ambur+Tamil+Nadu+635802';

  return (
    <div className="w-full h-56 rounded-2xl overflow-hidden relative bg-surface-container border border-outline-variant/40 group">
      {/* Custom Architectural Vector Map of Krishnapuram, Ambur */}
      <svg
        viewBox="0 0 640 240"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-cover"
        aria-hidden="true"
      >
        <rect width="640" height="240" fill="#f3efe3" />

        {/* Urban blocks */}
        <rect x="34" y="22" width="128" height="68" rx="8" fill="#e9e4d6" />
        <rect x="184" y="18" width="150" height="72" rx="8" fill="#e9e4d6" />
        <rect x="362" y="24" width="120" height="66" rx="8" fill="#e9e4d6" />
        <rect x="504" y="20" width="106" height="74" rx="8" fill="#e9e4d6" />
        <rect x="44" y="128" width="136" height="84" rx="8" fill="#e9e4d6" />
        <rect x="206" y="132" width="164" height="80" rx="8" fill="#f8f5ec" stroke="#d6ad45" strokeWidth="1.2" />
        <rect x="394" y="128" width="110" height="82" rx="8" fill="#e9e4d6" />
        <rect x="524" y="132" width="90" height="76" rx="8" fill="#e9e4d6" />

        {/* Soft sage botanical park patch */}
        <rect x="404" y="138" width="90" height="62" rx="6" fill="#b7c7b5" fillOpacity="0.55" />

        {/* Arterial roads */}
        <path d="M0 108 H640" stroke="#ffffff" strokeWidth="14" />
        <path d="M0 108 H640" stroke="#d6d0c2" strokeWidth="1" strokeDasharray="6 6" />
        <path d="M172 0 V240" stroke="#ffffff" strokeWidth="10" />
        <path d="M350 0 V240" stroke="#ffffff" strokeWidth="12" />
        <path d="M512 0 V240" stroke="#ffffff" strokeWidth="9" />

        {/* Highway NH-48 Curve */}
        <path d="M0 218 Q 290 198 640 226" stroke="#ffffff" strokeWidth="11" />

        {/* Road Labels */}
        <text x="220" y="112" fill="#4f5854" fontSize="10" fontWeight="600" letterSpacing="1.2">
          S.K. ROAD · KRISHNAPURAM
        </text>
        <text x="54" y="213" fill="#4f5854" fontSize="9" fontWeight="500" letterSpacing="1">
          AMBUR TOWN CENTER
        </text>

        {/* Studio Location Marker */}
        <circle cx="288" cy="134" r="30" fill="#003b35" fillOpacity="0.12" />
        <circle cx="288" cy="134" r="17" fill="#d6ad45" fillOpacity="0.3" />
      </svg>

      {/* Center Studio Pin */}
      <div className="absolute top-[46%] left-[45%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none">
        <div className="w-10 h-10 rounded-full bg-[#003b35] text-[#d6ad45] shadow-lg flex items-center justify-center ring-4 ring-white">
          <MapPin className="w-5 h-5" />
        </div>
      </div>

      {/* Bottom Studio Tag & Open Maps CTA */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
        <div className="min-w-0 bg-surface-container-lowest/95 backdrop-blur-md px-3 py-1.5 rounded-full shadow-sm flex items-center gap-1.5 border border-outline-variant/35">
          <Navigation className="w-3.5 h-3.5 text-secondary shrink-0" />
          <span className="text-[11px] sm:text-xs font-semibold text-on-surface truncate">
            Ambur Studio · S.K. Road
          </span>
        </div>

        <a
          href={mapsUrl}
          target="_blank"
          rel="noreferrer"
          className="shrink-0 bg-surface-container-lowest/95 hover:bg-primary hover:text-on-primary text-primary px-3 sm:px-3.5 py-1.5 rounded-full shadow-sm text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 transition-colors border border-outline-variant/35 whitespace-nowrap"
        >
          <span>Get Directions</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>
      </div>
    </div>
  );
};
