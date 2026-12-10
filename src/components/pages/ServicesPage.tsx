import React from 'react';
import { CalendarCheck } from 'lucide-react';
import { SALON_SERVICES } from '../../data/blushData';
import type { PortalLanguage } from '../../onboarding/types';
import { SITE_COPY } from '../../data/siteI18n';
import { ServiceHighlightCard } from '../ServiceHighlightCard';
import { SalonRateCard, type SelectedMenuPayload } from '../SalonRateCard';
import {
  EditorialReveal,
  StaggerGroup,
  StaggerItem,
  SubPageBanner,
} from '../EditorialMotion';

interface ServicesPageProps {
  lang: PortalLanguage;
  onBackHome: () => void;
  onOpenBooking: (preselectedService?: string) => void;
  onBookSelectedServices: (payload: SelectedMenuPayload) => void;
}

export const ServicesPage: React.FC<ServicesPageProps> = ({
  lang,
  onBackHome,
  onOpenBooking,
  onBookSelectedServices,
}) => {
  const copy = SITE_COPY[lang];

  return (
    <div className="w-full bg-surface min-h-screen">
      <SubPageBanner
        kicker={copy.services.kicker}
        title={copy.services.title}
        subtitle={copy.services.subtitle}
        backLabel={copy.homeSummary.backToHome}
        onBackHome={onBackHome}
        action={
          <button
            type="button"
            onClick={() => onOpenBooking()}
            className="min-h-[46px] px-6 py-3 rounded-full bg-[#d6ad45] hover:bg-[#c59b34] text-[#003b35] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>{copy.nav.bookAppointment}</span>
          </button>
        }
      />

      {/* Signature Salon Highlights */}
      <section className="max-w-[1440px] mx-auto px-5 lg:px-12 pt-14 pb-12">
        <EditorialReveal className="mb-8">
          <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-on-surface">
            {copy.services.featuredHeading}
          </h2>
        </EditorialReveal>

        <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {SALON_SERVICES.map((service) => (
            <StaggerItem key={service.id}>
              <ServiceHighlightCard
                service={service}
                bookLabel={copy.services.bookThisService}
                onBook={onOpenBooking}
              />
            </StaggerItem>
          ))}
        </StaggerGroup>
      </section>

      {/* Complete 8-Category 115-Service Rate Card */}
      <section className="w-full bg-surface-container-low border-t border-outline-variant/50 py-14 lg:py-20">
        <div className="max-w-[1440px] mx-auto px-5 lg:px-12">
          <EditorialReveal className="flex flex-wrap items-baseline justify-between gap-2 mb-7">
            <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-on-surface">
              {copy.services.fullMenuHeading}
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              8 Categories · Exact Ambur Salon Pricing
            </p>
          </EditorialReveal>

          <SalonRateCard onBookSelectedServices={onBookSelectedServices} />
        </div>
      </section>
    </div>
  );
};
