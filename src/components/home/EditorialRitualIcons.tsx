import React from 'react';
import type { HomeRitualPillar } from '../../data/reineHomeData';

interface EditorialRitualIconProps {
  kind: HomeRitualPillar['id'];
  className?: string;
}

/**
 * Refined single-weight architectural line-art icons crafted specifically
 * for the 4-pillar "Your Sanctuary of Beauty" strip (matching REINE editorial aesthetic).
 */
export const EditorialRitualIcon: React.FC<EditorialRitualIconProps> = ({
  kind,
  className = 'w-14 h-14',
}) => {
  switch (kind) {
    case 'facials':
      return (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={className}
        >
          <path d="M22 28c0-9.5 4.8-16 10-16s10 6.5 10 16c0 10.5-4.5 17-10 17s-10-6.5-10-17Z" />
          <path d="M18 26c1.2-9 6.8-17 14-17s12.8 8 14 17" />
          <path d="M26 28.5c1.1-.8 2.4-.8 3.5 0" />
          <path d="M34.5 28.5c1.1-.8 2.4-.8 3.5 0" />
          <path d="M29.2 36.2c1.6 1.2 4 1.2 5.6 0" />
          <path d="M13 38c3.2 1.2 5.2 4 5.2 7.5" />
          <path d="M51 38c-3.2 1.2-5.2 4-5.2 7.5" />
          <path d="M25 53c4.2 1.8 9.8 1.8 14 0" />
          <path d="M47 16v5M44.5 18.5h5" />
        </svg>
      );
    case 'waxing':
      return (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={className}
        >
          <rect x="20" y="24" width="24" height="27" rx="3" />
          <path d="M24 24v-6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6" />
          <path d="M20 33h24" />
          <path d="M20 43h24" />
          <path d="M32 10c1.8 2.4 2.8 4.2 2.8 5.6a2.8 2.8 0 0 1-5.6 0c0-1.4 1-3.2 2.8-5.6Z" />
          <path d="M13 20c2.2 0 4 1.8 4 4" />
          <path d="M51 20c-2.2 0-4 1.8-4 4" />
        </svg>
      );
    case 'bridal':
      return (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={className}
        >
          <path d="M19 52l5-19h10l5 19H19Z" />
          <path d="M24 33v-6h10v6" />
          <path d="M25 27c0-6.5 1.8-12 4-15.5 2.2 3.5 4 9 4 15.5" />
          <path d="M42 15v29" />
          <path d="M39 44h6v7a3 3 0 0 1-6 0v-7Z" />
          <path d="M39.5 19c1.5-4 3.5-6 5.5-6-.6 3.5-1.2 6-3 7.5" />
        </svg>
      );
    case 'hair':
      return (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={className}
        >
          <path d="M20 14c10 0 18 7.5 18 17.5S30 49 20 49" />
          <path d="M20 14v35" />
          <path d="M20 20h11" />
          <path d="M20 26h15" />
          <path d="M20 32h16" />
          <path d="M20 38h14" />
          <path d="M20 44h9" />
          <path d="M45 13v34" />
          <path d="M45 19c4 0 7 3.2 7 7.2 0 4.8-3.8 7.8-7 9.8" />
          <circle cx="45" cy="50.5" r="2.5" />
        </svg>
      );
  }
};
