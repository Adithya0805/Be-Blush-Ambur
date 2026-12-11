import React from 'react';
import { motion } from 'motion/react';
import { CalendarCheck, MessageCircle, Phone } from 'lucide-react';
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
    <div className="w-full porcelain-canvas min-h-screen pb-40 md:pb-24">
      <EditorialSubPageHero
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
              className="editorial-btn-outline-light min-h-[48px] px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2.5 whitespace-nowrap cursor-pointer"
            >
              <CalendarCheck className="w-4 h-4" />
              <span>{copy.nav.bookAppointment}</span>
            </motion.button>
            <a
              href="https://wa.me/918825438080?text=Hi%20BE%20BLUSH%20Ambur,%20please%20help%20me%20choose%20the%20right%20salon%20services%20for%20my%20visit."
              target="_blank"
              rel="noreferrer"
              className="min-h-[48px] px-5 py-3 border border-white/35 hover:border-[#d6ad45] text-[#f8f5ec] hover:text-[#d6ad45] text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 text-[#d6ad45]" />
              <span>{copy.nav.whatsapp}</span>
            </a>
          </div>
        }
      />

      {/* Primary Centerpiece: Dotted-Leader Luxury Salon Booklet & Complete 115-Service Menu */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 pt-10 sm:pt-14 pb-16 sm:pb-20">
        <SalonRateCard onBookSelectedServices={onBookSelectedServices} />
      </section>

      {/* High-Conversion Stylist Guidance Strip */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 pb-16">
        <EditorialReveal>
          <div className="bg-[#002823] text-[#f8f5ec] border border-[#d6ad45]/30 p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-[0_24px_56px_-28px_rgba(0,22,18,0.45)]">
            <div className="max-w-2xl">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#e6c770] font-semibold mb-2">
                {lang === 'ta' ? 'இலவச அழகு ஆலோசனை' : 'Free Stylist Recommendation'}
              </p>
              <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-white leading-tight">
                {lang === 'ta'
                  ? 'உங்கள் சருமம் அல்லது முடிக்கு சரியான சேவையைத் தேர்ந்தெடுக்க உதவட்டுமா?'
                  : 'Not sure which facial, waxing formula, or hair treatment suits you best?'}
              </h2>
              <p className="text-xs sm:text-sm text-[#f8f5ec]/80 mt-2 leading-relaxed">
                {lang === 'ta'
                  ? 'வாட்ஸ்அப் அல்லது அழைப்பு மூலம் எங்கள் ஆம்பூர் நிபுணர்களிடம் பேசி சரியான சேவை & நேரத்தை உறுதிசெய்யுங்கள்.'
                  : 'Message or call our Krishnapuram studio team for honest guidance and quick package estimates before you book.'}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <a
                href="https://wa.me/918825438080?text=Hi%20BE%20BLUSH%20Ambur,%20can%20you%20suggest%20the%20best%20facial%20or%20hair%20service%20for%20me?"
                target="_blank"
                rel="noreferrer"
                className="min-h-[46px] px-6 py-3 bg-[#d6ad45] hover:bg-[#c59b34] text-[#002823] text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{lang === 'ta' ? 'வாட்ஸ்அப் ஆலோசனை' : 'Ask on WhatsApp'}</span>
              </a>
              <a
                href="tel:+918825438080"
                className="min-h-[46px] px-6 py-3 border border-white/30 hover:border-[#d6ad45] text-[#f8f5ec] hover:text-[#d6ad45] text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap tabular-nums"
              >
                <Phone className="w-4 h-4 text-[#d6ad45]" />
                <span>+91 88254 38080</span>
              </a>
            </div>
          </div>
        </EditorialReveal>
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
