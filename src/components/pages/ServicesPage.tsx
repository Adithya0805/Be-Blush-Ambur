import React from 'react';
import { motion } from 'motion/react';
import { CalendarCheck, MessageCircle } from 'lucide-react';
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
    <div className="w-full porcelain-canvas min-h-screen pb-36 md:pb-24">
      <EditorialSubPageHero
        size="compact"
        kicker={copy.services.kicker}
        title={copy.services.title}
        subtitle={copy.services.subtitle}
        imageSrc={HOME_IMAGES.hydraSpa}
        imageAlt="BE BLUSH luxury skincare, facials, and salon services in Ambur"
        backLabel={copy.homeSummary.backToHome}
        onBackHome={onBackHome}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.18, ease: LUXURY_EASE }}
              onClick={() => onOpenBooking()}
              className="editorial-btn-outline-light min-h-[46px] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <CalendarCheck className="w-4 h-4" />
              <span>{copy.nav.bookAppointment}</span>
            </motion.button>
            <a
              href="https://wa.me/918825438080?text=Hi%20BE%20BLUSH%20Ambur,%20please%20help%20me%20choose%20the%20right%20salon%20services%20for%20my%20visit."
              target="_blank"
              rel="noreferrer"
              className="min-h-[46px] px-5 py-2.5 border border-white/35 hover:border-[#d6ad45] text-[#f8f5ec] hover:text-[#d6ad45] text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 text-[#d6ad45]" />
              <span>{copy.nav.whatsapp}</span>
            </a>
          </div>
        }
      />

      {/* Primary Centerpiece: Clean, Mobile-First Luxury Salon Menu Card */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8 lg:px-10 pt-6 sm:pt-12 pb-14 sm:pb-20">
        <SalonRateCard onBookSelectedServices={onBookSelectedServices} />
      </section>

      {/* Secondary Band: Signature Visual Highlights */}
      <section className="w-full bg-white border-t border-outline-variant/45 py-14 sm:py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 lg:px-10">
          <EditorialReveal className="mb-9 max-w-2xl">
            <h2 className="font-editorial text-2xl sm:text-4xl font-medium text-on-surface mb-3.5">
              {copy.services.featuredHeading}
            </h2>
            <GoldHairlineRule className="w-20" />
          </EditorialReveal>

          <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-7">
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
