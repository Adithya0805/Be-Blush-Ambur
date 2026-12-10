import React from 'react';
import { motion } from 'motion/react';
import { CalendarCheck } from 'lucide-react';
import { SALON_SERVICES } from '../../data/blushData';
import type { PortalLanguage } from '../../onboarding/types';
import { SITE_COPY } from '../../data/siteI18n';
import { HOME_IMAGES } from '../../data/reineHomeData';
import { ServiceHighlightCard } from '../ServiceHighlightCard';
import { SalonRateCard, type SelectedMenuPayload } from '../SalonRateCard';
import {
  EditorialReveal,
  EditorialSubPageHero,
  GoldHairlineRule,
  LUXURY_EASE,
  StaggerGroup,
  StaggerItem,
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
    <div className="w-full porcelain-canvas min-h-screen pb-24">
      <EditorialSubPageHero
        kicker={copy.services.kicker}
        title={copy.services.title}
        subtitle={copy.services.subtitle}
        imageSrc={HOME_IMAGES.hydraSpa}
        imageAlt="BE BLUSH luxury skincare, facials, and salon services in Ambur"
        backLabel={copy.homeSummary.backToHome}
        onBackHome={onBackHome}
        action={
          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.18, ease: LUXURY_EASE }}
            onClick={() => onOpenBooking()}
            className="editorial-btn-outline-light min-h-[48px] px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2.5 whitespace-nowrap cursor-pointer"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>{copy.nav.bookAppointment}</span>
          </motion.button>
        }
      />

      {/* Primary Centerpiece: Dotted-Leader Luxury Salon Booklet & Smart Discovery Menu */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 pt-14 sm:pt-16 pb-20">
        <SalonRateCard onBookSelectedServices={onBookSelectedServices} />
      </section>

      {/* Secondary Band: Signature Visual Highlights */}
      <section className="w-full bg-white border-t border-outline-variant/45 py-16 sm:py-22">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <EditorialReveal className="mb-10 max-w-2xl">
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-tertiary font-semibold mb-2.5">
              BE BLUSH Signature Studio Care
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-on-surface mb-4">
              {copy.services.featuredHeading}
            </h2>
            <GoldHairlineRule className="w-24" />
          </EditorialReveal>

          <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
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
        </div>
      </section>
    </div>
  );
};
