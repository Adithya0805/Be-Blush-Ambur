import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, CalendarCheck, MessageCircle, Minus, PhoneCall, Plus } from 'lucide-react';
import type { PortalLanguage } from '../../onboarding/types';
import { SITE_COPY } from '../../data/siteI18n';
import { HOME_IMAGES } from '../../data/reineHomeData';
import { ResilientImage } from '../ResilientImage';
import {
  formatChairWindowLabel,
  toTelHref,
  useStudioSettings,
} from '../../lib/studioSettings';
import { formatHourLabel } from '../../lib/bookingService';
import {
  EditorialImageReveal,
  EditorialReveal,
  EditorialSubPageHero,
  GoldHairlineRule,
  LUXURY_EASE,
  LuxuryHoverCard,
  ParallaxMediaFrame,
  StaggerGroup,
  StaggerItem,
} from '../EditorialMotion';

interface AboutPageProps {
  lang: PortalLanguage;
  onBackHome: () => void;
  onOpenBooking: (preselectedService?: string) => void;
  onOpenContact: () => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({
  lang,
  onBackHome,
  onOpenBooking,
  onOpenContact,
}) => {
  const copy = SITE_COPY[lang];
  const studioSettings = useStudioSettings();

  const trustAccordion =
    lang === 'ta'
      ? [
          {
            id: 'hygiene',
            title: 'சுகாதாரமான & தனிப்பட்ட பெண்கள் ஸ்டுடியோ',
            body: 'ஆம்பூர் கிருஷ்ணாபுரம் எஸ்.கே. ரோட்டில் ஒவ்வொரு வாடிக்கையாளருக்கும் சுத்திகரிக்கப்பட்ட கருவிகள், தனிப்பட்ட மணப்பெண் அறை மற்றும் அமைதியான ஃபேஷியல் சூட் வசதி உள்ளது.',
          },
          {
            id: 'undertones',
            title: 'தமிழ்நாட்டு சருமத்திற்கு ஏற்ற ஒப்பனை நுணுக்கம்',
            body: 'தென்னிந்திய சரும நிறங்கள் மற்றும் வெப்பநிலையைக் கருத்தில் கொண்டு வியர்வை தாங்கும் HD மற்றும் ஏர்பிரஷ் தயாரிப்புகளை மட்டுமே பயன்படுத்துகிறோம்.',
          },
          {
            id: 'transparent',
            title: 'வெளிப்படையான ஆம்பூர் கட்டணப் பட்டியல்',
            body: '₹30 த்ரெட்டிங் முதல் முழு மணப்பெண் தொகுப்பு வரை அனைத்து 115+ சேவைகளுக்கும் மறைமுக கட்டணம் இல்லாத தெளிவான விலைப்பட்டியல்.',
          },
        ]
      : [
          {
            id: 'hygiene',
            title: 'Private Women-Focused Sanctuary in Krishnapuram',
            body: 'Designed for complete comfort on S.K. Road, Ambur—with sanitised salon tools, a private bridal dressing suite, and calm treatment rooms where your ritual is never rushed.',
          },
          {
            id: 'undertones',
            title: 'South Indian Undertone & Muhurtham Mastery',
            body: 'Every bridal base, Kanchipuram saree box-fold, and temple jewellery setting is crafted specifically for Tamil Nadu skin undertones, warm lighting, and long ceremonial hours.',
          },
          {
            id: 'transparent',
            title: 'Transparent 115+ Ambur Rate Card',
            body: 'From ₹30 threading and everyday clean-ups to Korean Glass Facials and Airbrush Bridal packages, every rate is published clearly online with zero surprise add-ons.',
          },
        ];

  const [openTrustId, setOpenTrustId] = useState<string>(trustAccordion[0].id);

  const salonHoursStr = formatChairWindowLabel(
    studioSettings.salonOpenHour,
    studioSettings.salonCloseHour
  );
  const bridalHoursStr =
    lang === 'ta'
      ? `${formatHourLabel(studioSettings.bridalOpenHour)} முதல் (முன்பதிவு)`
      : `From ${formatHourLabel(studioSettings.bridalOpenHour)} (By Booking)`;

  const scheduleRows =
    lang === 'ta'
      ? [
          { day: 'திங்கள் – வெள்ளி', hours: salonHoursStr },
          { day: 'சனிக்கிழமை', hours: salonHoursStr },
          { day: 'ஞாயிற்றுக்கிழமை', hours: salonHoursStr },
          { day: 'முகூர்த்த மணப்பெண்', hours: bridalHoursStr },
        ]
      : [
          { day: 'Mon – Fri', hours: salonHoursStr },
          { day: 'Saturday', hours: salonHoursStr },
          { day: 'Sunday', hours: salonHoursStr },
          { day: 'Bridal Muhurtham', hours: bridalHoursStr },
        ];

  return (
    <div className="w-full bg-[#FAF8F4] min-h-screen">
      <EditorialSubPageHero
        kicker={copy.about.kicker}
        title={copy.about.title}
        subtitle={copy.about.storyParagraph1}
        imageSrc={HOME_IMAGES.academyStudio}
        imageAlt="BE BLUSH Luxury Salon & Academy studio interior in Krishnapuram, Ambur"
        backLabel={copy.homeSummary.backToHome}
        onBackHome={onBackHome}
        action={
          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.18, ease: LUXURY_EASE }}
            onClick={() => onOpenBooking('hd-bridal')}
            className="metallic-gold-btn luxury-gold-cta rounded-sm min-h-[48px] px-7 py-3 text-xs font-bold uppercase tracking-[0.18em] inline-flex items-center gap-2.5 whitespace-nowrap cursor-pointer"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>{copy.nav.bookAppointment}</span>
          </motion.button>
        }
      />

      {/* Asymmetric Philosophy Split */}
      <section className="max-w-[1220px] mx-auto px-5 sm:px-8 lg:px-10 py-20 sm:py-24 lg:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <EditorialReveal className="lg:col-span-6">
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#9E7828] font-semibold mb-3.5">
              {lang === 'ta' ? 'ஆம்பூரில் எங்கள் நோக்கம்' : 'Our Studio Philosophy'}
            </p>
            <h2 className="font-editorial text-[clamp(2rem,4vw,3.1rem)] leading-[1.12] font-medium text-[#13221B] text-balance mb-5">
              {copy.about.teamHeading}
            </h2>
            <GoldHairlineRule className="w-20 mb-6" />
            <p className="text-[15px] sm:text-base text-[#4E5852] leading-[1.8] mb-5">
              {copy.about.storyParagraph1}
            </p>
            <p className="text-[15px] sm:text-base text-[#4E5852] leading-[1.8] mb-9">
              {copy.about.storyParagraph2}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.18, ease: LUXURY_EASE }}
                onClick={() => onOpenBooking()}
                className="metallic-gold-btn luxury-gold-cta rounded-sm min-h-[48px] px-8 py-3 text-xs font-bold uppercase tracking-[0.18em] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>{copy.nav.bookAppointment}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.18, ease: LUXURY_EASE }}
                onClick={onOpenContact}
                className="rounded-sm border border-[#062619] text-[#062619] hover:bg-[#062619] hover:text-[#FDFBF7] min-h-[48px] px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
              >
                <span>{copy.homeSummary.finalCtaContact}</span>
              </motion.button>
            </div>
          </EditorialReveal>

          <div className="lg:col-span-6">
            <ParallaxMediaFrame offset={14}>
              <EditorialImageReveal className="relative aspect-[4/5] max-w-[480px] mx-auto lg:ml-auto overflow-hidden rounded-sm bg-[#F2EBE1] shadow-[0_28px_60px_-30px_rgba(6,38,25,0.3)]">
                <ResilientImage
                  src={HOME_IMAGES.bridalGold}
                  alt="South Indian bridal artistry crafted at BE BLUSH Ambur"
                  fallbackTitle="BE BLUSH Studio Craft"
                  className="w-full h-full object-cover object-top transition-transform duration-700 ease-out hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#062619]/75 via-transparent to-transparent pointer-events-none" />
                <p className="absolute bottom-4 left-5 right-5 text-xs text-[#FDFBF7]/90 tracking-wide">
                  {copy.about.teamReferenceLabel}
                </p>
              </EditorialImageReveal>
            </ParallaxMediaFrame>
          </div>
        </div>
      </section>

      {/* Three Architectural Studio Pillars */}
      <section className="w-full bg-white py-20 sm:py-24 border-y border-[#E2D7C5]">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-8 lg:px-10">
          <EditorialReveal className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#9E7828] font-semibold mb-3">
              {lang === 'ta' ? 'BE BLUSH தனித்துவம்' : 'The BE BLUSH Standard'}
            </p>
            <h2 className="font-editorial text-[clamp(2rem,4vw,3.15rem)] leading-[1.1] font-medium text-[#13221B] text-balance">
              {lang === 'ta'
                ? 'ஒவ்வொரு வருகையிலும் அமைதி, தூய்மை & நேர்த்தி'
                : 'Craftsmanship rooted in calm hospitality'}
            </h2>
          </EditorialReveal>

          <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-10">
            {copy.about.pillars.map((pillar, idx) => (
              <StaggerItem key={pillar.title}>
                <LuxuryHoverCard className="h-full rounded-sm bg-[#FAF8F4] border border-[#E2D7C5] hover:border-[#D4AF37]/75 p-7 sm:p-9 flex flex-col">
                  <span className="font-editorial text-3xl italic font-medium text-[#B88A24] mb-3 tabular-nums">
                    0{idx + 1}.
                  </span>
                  <h3 className="font-editorial text-2xl font-semibold text-[#13221B] mb-3">
                    {pillar.title}
                  </h3>
                  <p className="text-sm sm:text-[15px] text-[#4E5852] leading-relaxed">
                    {pillar.detail}
                  </p>
                </LuxuryHoverCard>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      {/* Overlapping White Editorial Card + Trust Accordion */}
      <section className="max-w-[1220px] mx-auto px-5 sm:px-8 lg:px-10 py-20 sm:py-24 lg:py-28">
        <div className="relative grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 relative z-10 lg:-mr-12">
            <ParallaxMediaFrame offset={12}>
              <EditorialImageReveal className="aspect-[4/5] w-full overflow-hidden bg-surface-container shadow-[0_26px_55px_-28px_rgba(0,40,35,0.34)]">
                <ResilientImage
                  src={HOME_IMAGES.hydraSpa}
                  alt="Calm skin care and facial suite at BE BLUSH Krishnapuram"
                  fallbackTitle="BE BLUSH Treatment Suite"
                  className="w-full h-full object-cover transition-transform duration-700 ease-out hover:scale-[1.03]"
                />
              </EditorialImageReveal>
            </ParallaxMediaFrame>
          </div>

          <EditorialReveal
            delay={0.08}
            className="relative z-20 lg:col-span-7 bg-white shadow-[0_24px_64px_-28px_rgba(0,40,35,0.16)] border border-outline-variant/35 px-6 py-10 sm:px-11 sm:py-14 lg:pl-20 lg:pr-14 lg:py-16 -mt-6 mx-3 sm:mx-6 lg:mt-0 lg:mx-0"
          >
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-tertiary font-semibold mb-3">
              {lang === 'ta' ? 'ஏன் BE BLUSH?' : 'Why Guests Choose Us'}
            </p>
            <h2 className="font-editorial text-[clamp(1.85rem,3.6vw,2.75rem)] leading-[1.15] font-medium text-on-surface text-balance mb-7">
              {copy.about.teamSubtext}
            </h2>

            <div className="divide-y divide-outline-variant/55 border-t border-b border-outline-variant/55">
              {trustAccordion.map((item) => {
                const isOpen = openTrustId === item.id;
                return (
                  <div key={item.id} className="py-4 sm:py-5">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenTrustId(isOpen ? '' : item.id)}
                      className="w-full flex items-center justify-between gap-4 text-left cursor-pointer group"
                    >
                      <span className="font-editorial text-lg sm:text-[1.3rem] font-semibold text-on-surface group-hover:text-primary transition-colors">
                        {item.title}
                      </span>
                      <span className="w-8 h-8 shrink-0 flex items-center justify-center text-primary/75 group-hover:text-tertiary transition-colors">
                        {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.3, ease: LUXURY_EASE }}
                          className="overflow-hidden"
                        >
                          <p className="pt-3 pr-6 text-sm sm:text-[15px] text-on-surface-variant leading-relaxed">
                            {item.body}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* Krishnapuram Studio Hours Ledger */}
      <section className="w-full bg-white py-16 sm:py-20 border-t border-outline-variant/45">
        <div className="max-w-[1160px] mx-auto px-5 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <EditorialReveal className="lg:col-span-5">
            <p className="text-[11px] uppercase tracking-[0.22em] text-tertiary font-semibold mb-3">
              {lang === 'ta' ? 'எங்களை சந்திக்கவும்' : 'Visit Our Studio'}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-on-surface mb-3">
              {studioSettings.addressLine}
            </h2>
            <p className="text-sm sm:text-[15px] text-on-surface-variant leading-relaxed mb-6">
              {lang === 'ta'
                ? 'வாரத்தின் 7 நாட்களும் திறந்திருக்கும். மணப்பெண் ஆலோசனை மற்றும் அகாடமி சேர்க்கைக்கு நேரடியாக வருகை தரலாம்.'
                : 'Open seven days a week in Krishnapuram, Ambur. Walk in for everyday salon rituals or reserve your private bridal consultation.'}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={toTelHref(studioSettings.phonePrimary)}
                className="editorial-btn-solid min-h-[46px] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 tabular-nums whitespace-nowrap"
              >
                <PhoneCall className="w-3.5 h-3.5 text-[#e6c770]" />
                <span>{studioSettings.phonePrimary}</span>
              </a>
              <a
                href={`https://wa.me/${studioSettings.whatsappNumber}?text=Hi%20BE%20BLUSH,%20I%20would%20like%20to%20visit%20your%20Ambur%20studio.`}
                target="_blank"
                rel="noreferrer"
                className="editorial-btn-outline min-h-[46px] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{copy.nav.whatsapp}</span>
              </a>
              <button
                type="button"
                onClick={onOpenContact}
                className="min-h-[46px] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-primary hover:text-tertiary inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>{copy.homeSummary.finalCtaContact}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </EditorialReveal>

          <EditorialReveal delay={0.08} className="lg:col-span-7">
            <div className="border-t border-outline-variant/60 divide-y divide-outline-variant/60">
              {scheduleRows.map((row) => (
                <div key={row.day} className="py-5 flex items-center justify-between gap-4">
                  <span className="text-sm sm:text-[15px] font-medium text-on-surface">
                    {row.day}
                  </span>
                  <span
                    aria-hidden="true"
                    className="hidden sm:block flex-1 border-b border-dotted border-outline-variant/80 mx-4"
                  />
                  <span className="text-sm sm:text-[15px] font-semibold text-primary tabular-nums text-right">
                    {row.hours}
                  </span>
                </div>
              ))}
            </div>
          </EditorialReveal>
        </div>
      </section>
    </div>
  );
};
