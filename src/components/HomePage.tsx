import React from 'react';
import type { AppRoute } from '../data/blushData';
import type { PortalLanguage } from '../onboarding/types';
import { REINE_HOME_COPY } from '../data/reineHomeData';
import { HomeUpperSections } from './home/HomeUpperSections';
import { HomeLowerSections } from './home/HomeLowerSections';

interface HomePageProps {
  lang: PortalLanguage;
  onNavigate: (route: AppRoute) => void;
  onOpenBooking: (preselectedService?: string) => void;
}

/**
 * BE BLUSH Beauty Salon & Academy — Editorial Luxury Homepage
 * Architecturally extracted from the 7-page REINE template & tailored for
 * Indian / Tamil Nadu bridal, skincare, hair, and beauty academy audiences in Ambur.
 */
export const HomePage: React.FC<HomePageProps> = ({
  lang,
  onNavigate,
  onOpenBooking,
}) => {
  const content = REINE_HOME_COPY[lang];

  return (
    <div className="flex flex-col w-full porcelain-canvas">
      <HomeUpperSections
        content={content}
        onNavigate={onNavigate}
        onOpenBooking={onOpenBooking}
      />
      <HomeLowerSections
        content={content}
        onNavigate={onNavigate}
        onOpenBooking={onOpenBooking}
      />
    </div>
  );
};
