import React, { useRef } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import {
  ArrowRight,
  CalendarCheck,
  Check,
  Clock,
  Crown,
  Droplets,
  GraduationCap,
  Images,
  MessageCircle,
  Plus,
  Scissors,
  Star,
} from 'lucide-react';
import type { AppRoute } from '../data/blushData';
import type { PortalLanguage } from '../onboarding/types';
import {
  ACADEMY_SPOTLIGHT_IMAGE,
  BE_BLUSH_WHATSAPP_ACADEMY,
  EDITORIAL_BRIDAL_PORTRAIT,
  HERO_BANNER_DESKTOP,
  HERO_BANNER_MOBILE,
  HOMEPAGE_REINE_COPY,
  type PillarIconKey,
} from '../data/homepageReineData';
import { formatEstimatedDuration } from '../data/serviceMenuData';
import { formatHourLabel } from '../lib/bookingRules';
import {
  formatServicePriceLocalized,
  getLocalizedServiceName,
  useHiddenServiceIds,
  usePublishedServicesCatalog,
} from '../lib/servicesCatalog';
import {
  formatChairWindowLabel,
  getActivePrimaryOffer,
  getLocalizedOfferCopy,
  useStudioSettings,
} from '../lib/studioSettings';
import { ResilientImage } from './ResilientImage';
import {
  EditorialImageReveal,
  EditorialReveal,
  GoldHairlineRule,
  GoldShimmerAura,
  LUXURY_EASE,
  LuxuryHoverCard,
  ParallaxMediaFrame,
  StaggerGroup,
  StaggerItem,
} from './EditorialMotion';

interface HomePageProps {
  lang: PortalLanguage;
  onChangeLang?: (lang: PortalLanguage) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenBooking: (preselectedService?: string, serviceDisplayName?: string) => void;
  selectedBagIds?: string[];
  onToggleBagItem?: (serviceId: string) => void;
}

const PILLAR_ICONS: Record<
  PillarIconKey,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  facials: Droplets,
  bridal: Crown,
  hair: Scissors,
  academy: GraduationCap,
};

/**
 * BE BLUSH Beauty Salon & Academy — Editorial Luxury Homepage
 * Choreographed compositor-only motion effects across Hero, Editorial Split,
 * 4-Pillar Grid, 8-Service Rate Preview, Academy Spotlight, Promo Banner, and Reviews.
 */
export const HomePage: React.FC<HomePageProps> = ({
  lang,
  onNavigate,
  onOpenBooking,
  selectedBagIds = [],
  onToggleBagItem,
}) => {
  const isTa = lang === 'ta';
  const content = HOMEPAGE_REINE_COPY[lang];
  const studioSettings = useStudioSettings();
  const publishedServices = usePublishedServicesCatalog();
  const hiddenServiceIds = useHiddenServiceIds();
  const activeOffer = getActivePrimaryOffer(studioSettings);
  const activeOfferCopy = activeOffer ? getLocalizedOfferCopy(activeOffer, lang) : null;
  const serviceById = React.useMemo(
    () => new Map(publishedServices.map((s) => [s.id, s])),
    [publishedServices]
  );
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImageY = useTransform(heroScrollProgress, [0, 1], ['0%', '14%']);
  const heroContentY = useTransform(heroScrollProgress, [0, 1], ['0%', '8%']);
  const heroContentOpacity = useTransform(heroScrollProgress, [0, 0.85], [1, 0.25]);

  const getPillarButtonLabel = (icon: PillarIconKey): string => {
    if (isTa) {
      switch (icon) {
        case 'facials':
          return 'சேவைகளைப் பார்க்க';
        case 'bridal':
          return 'தொகுப்புகளைப் பார்க்க';
        case 'hair':
          return 'சிகிச்சைகளைப் பார்க்க';
        case 'academy':
          return 'பயிற்சிகளைப் பார்க்க';
      }
    }
    switch (icon) {
      case 'facials':
        return 'Explore Facials';
      case 'bridal':
        return 'View Packages';
      case 'hair':
        return 'Explore Hair Care';
      case 'academy':
        return 'View Courses';
    }
  };

  return (
    <div className="flex flex-col w-full bg-[#FAF8F4] text-[#13221B]">
      {/* =====================================================================
       * SECTION 1: CINEMATIC FULL-BLEED HERO — EDGE-TO-EDGE 100DVH FIT
       * ===================================================================== */}
      <section
        ref={heroRef}
        className="relative w-full min-h-[100dvh] md:min-h-[92vh] lg:min-h-[100svh] bg-[#062619] text-[#FDFBF7] flex flex-col justify-end md:justify-center overflow-hidden"
      >
        {/* Subtle Ken Burns Breathing Zoom + Scroll Depth — Desktop */}
        <motion.div
          style={{ y: heroImageY }}
          className="hidden md:block absolute inset-0 will-change-transform pointer-events-none"
        >
          <motion.img
            initial={{ scale: 1.08, opacity: 0.9 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.4, ease: LUXURY_EASE }}
            src={HERO_BANNER_DESKTOP}
            alt={content.hero.bannerAlt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-right select-none"
          />
        </motion.div>

        {/* Subtle Ken Burns Breathing Zoom + Scroll Depth — Mobile */}
        <motion.div
          style={{ y: heroImageY }}
          className="md:hidden absolute inset-x-0 top-0 h-[66dvh] will-change-transform pointer-events-none"
        >
          <motion.img
            initial={{ scale: 1.06, opacity: 0.92 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.2, ease: LUXURY_EASE }}
            src={HERO_BANNER_MOBILE}
            alt={content.hero.bannerAlt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[center_10%] select-none"
          />
        </motion.div>

        {/* Ambient Floating Golden Shimmer Orbs */}
        <GoldShimmerAura />

        {/* Calibrated Deep Forest Emerald Scrim — Desktop Left-to-Right */}
        <div
          aria-hidden="true"
          className="hidden md:block absolute inset-0 pointer-events-none bg-gradient-to-r from-[#062619]/96 via-[#062619]/80 via-[46%] to-transparent"
        />
        <div
          aria-hidden="true"
          className="hidden md:block absolute inset-0 pointer-events-none bg-gradient-to-t from-[#062619]/70 via-transparent to-[#062619]/50"
        />

        {/* Calibrated Deep Forest Emerald Scrim — Mobile Top Header Blend + Seamless Lower Emerald Anchor */}
        <div
          aria-hidden="true"
          className="md:hidden absolute inset-x-0 top-0 h-28 pointer-events-none bg-gradient-to-b from-[#062619]/78 via-[#062619]/30 to-transparent"
        />
        <div
          aria-hidden="true"
          className="md:hidden absolute inset-x-0 bottom-0 h-[62dvh] pointer-events-none bg-gradient-to-t from-[#062619] via-[#062619]/98 via-[58%] to-transparent"
        />

        {/* Choreographed Content Block — Perfectly Framed Above Mobile Bottom Bar */}
        <motion.div
          style={{ y: heroContentY, opacity: heroContentOpacity }}
          className="relative z-10 max-w-[1320px] w-full mx-auto px-5 sm:px-6 lg:px-8 pt-[34dvh] pb-[calc(5.25rem+env(safe-area-inset-bottom))] sm:pt-[36dvh] md:pt-28 md:pb-16 lg:py-28 will-change-transform"
        >
          <div className="max-w-[580px] flex flex-col items-start text-left">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.05, ease: LUXURY_EASE }}
              className="text-[10.5px] sm:text-[11px] font-medium uppercase tracking-[0.22em] text-[#E5C158] mb-2.5"
            >
              {content.hero.kicker}
            </motion.p>

            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.65, delay: 0.12, ease: LUXURY_EASE }}
              style={{ transformOrigin: '0% 50%' }}
              className="w-12 h-px bg-gradient-to-r from-[#E5C158] to-transparent mb-3"
            />

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.62, delay: 0.16, ease: LUXURY_EASE }}
              className="font-editorial text-[clamp(2.35rem,9vw,4.35rem)] leading-[1.02] tracking-[0.008em] font-medium text-[#FDFBF7] text-balance mb-3"
            >
              <span className="block">{content.hero.headlineStart}</span>
              <span className="block italic font-normal bg-gradient-to-r from-[#FFF2C2] via-[#E5C158] to-[#D4AF37] bg-clip-text text-transparent">
                {content.hero.headlineAccent}
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.58, delay: 0.24, ease: LUXURY_EASE }}
              className="text-[13.5px] sm:text-base text-[#FDFBF7]/86 leading-relaxed max-w-lg mb-5 sm:mb-7"
            >
              {content.hero.subtext}
            </motion.p>

            {/* Dual High-Contrast Hero CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.34, ease: LUXURY_EASE }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto"
            >
              <motion.button
                type="button"
                whileHover={{ y: -2, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.18, ease: LUXURY_EASE }}
                onClick={() => onOpenBooking()}
                className="metallic-gold-btn luxury-gold-cta min-h-[48px] px-7 py-3 rounded-sm text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer group"
              >
                <CalendarCheck className="w-4 h-4 shrink-0" />
                <span>{content.hero.primaryCta}</span>
                <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -2, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.18, ease: LUXURY_EASE }}
                onClick={() => onNavigate('services')}
                className="min-h-[48px] px-7 py-3 rounded-sm border border-[#E5C158]/80 bg-[#062619]/75 hover:bg-[#D4AF37] text-[#FDFBF7] hover:text-[#062619] text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
              >
                <span>{content.hero.secondaryCta}</span>
              </motion.button>
            </motion.div>

            {/* Clean 3-Step Customer Quick-Guide Line (Zero Pills, High Legibility) */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, delay: 0.44, ease: LUXURY_EASE }}
              className="mt-5 pt-4 border-t border-[#D4AF37]/25 w-full flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] sm:text-xs text-[#FDFBF7]/78"
            >
              <span className="inline-flex items-center gap-1">
                <span className="font-semibold text-[#E5C158] tabular-nums">01.</span>
                <span>{isTa ? 'சேவைகளைத் தேர்வு செய்க' : 'Pick Services'}</span>
              </span>
              <span aria-hidden="true" className="text-[#D4AF37]/50">
                ·
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="font-semibold text-[#E5C158] tabular-nums">02.</span>
                <span>{isTa ? 'நேரத்தைத் தேர்வு செய்க' : 'Choose Live Slot'}</span>
              </span>
              <span aria-hidden="true" className="text-[#D4AF37]/50">
                ·
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="font-semibold text-[#E5C158] tabular-nums">03.</span>
                <span>{isTa ? 'வாட்ஸ்அப் உறுதி' : 'Instant WhatsApp Pass'}</span>
              </span>
            </motion.div>
          </div>
        </motion.div>

        {/* Minimal Desktop Champagne Gold Scroll Cue */}
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.85 }}
          transition={{ duration: 0.8, delay: 0.9 }}
          className="hidden md:flex flex-col items-center gap-2 absolute bottom-6 right-8 z-10 pointer-events-none"
        >
          <span className="text-[9px] uppercase tracking-[0.26em] text-[#E5C158]/80 font-medium">
            {isTa ? 'கீழே' : 'SCROLL'}
          </span>
          <motion.span
            animate={{ y: [0, 8, 0], opacity: [0.45, 1, 0.45] }}
            transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
            className="w-px h-7 bg-gradient-to-b from-[#E5C158] to-transparent"
          />
        </motion.div>
      </section>

      {/* =====================================================================
       * SECTION 2: SPLIT EDITORIAL INTRO WITH PARALLAX & MASKED PORTRAIT REVEAL
       * ===================================================================== */}
      <section className="w-full bg-[#FAF8F4] border-b border-[#E6DEC8] py-14 sm:py-20 lg:py-24">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Left Column: Parallax Masked Editorial Kanchipuram Bridal Portrait */}
            <div className="lg:col-span-5">
              <ParallaxMediaFrame offset={16} className="max-w-[440px] mx-auto lg:mx-0">
                <EditorialImageReveal className="aspect-[4/5] max-h-[520px] w-full rounded-sm bg-[#FFFFFF] border border-[#D4AF37]/50 p-2.5 shadow-[0_24px_54px_-30px_rgba(6,38,25,0.25)]">
                  <div className="w-full h-full overflow-hidden rounded-[2px]">
                    <ResilientImage
                      src={EDITORIAL_BRIDAL_PORTRAIT}
                      alt={content.intro.portraitAlt}
                      fallbackTitle="BE BLUSH Bridal Atelier"
                      className="w-full h-full object-cover object-top transition-transform duration-700 ease-out hover:scale-[1.04]"
                    />
                  </div>
                </EditorialImageReveal>
              </ParallaxMediaFrame>
            </div>

            {/* Right Column: Editorial Story + Dual Clear Buttons */}
            <EditorialReveal delay={0.08} className="lg:col-span-7 flex flex-col items-start text-left">
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#9E7828] mb-3">
                {content.intro.kicker}
              </p>

              <h2 className="font-editorial text-[clamp(2.1rem,4.4vw,3.35rem)] leading-[1.08] font-medium text-[#13221B] text-balance mb-5">
                {content.intro.heading}
              </h2>

              <GoldHairlineRule className="w-16 mb-5" />

              <p className="text-[15px] sm:text-base text-[#4E5852] leading-relaxed max-w-xl mb-7">
                {content.intro.body}
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onNavigate('about')}
                  className="min-h-[46px] px-7 py-3 rounded-sm bg-[#062619] hover:bg-[#0B3524] text-[#FDFBF7] border border-[#D4AF37]/45 text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors group"
                >
                  <span>{content.intro.cta}</span>
                  <ArrowRight className="w-4 h-4 text-[#E5C158] shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onNavigate('bridal')}
                  className="min-h-[46px] px-6 py-3 rounded-sm border border-[#13221B] bg-white hover:bg-[#062619] text-[#13221B] hover:text-[#E5C158] text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
                >
                  <span>{isTa ? 'மணப்பெண் தொகுப்புகள்' : 'BRIDAL PACKAGES'}</span>
                </motion.button>
              </div>
            </EditorialReveal>
          </div>
        </div>
      </section>

      {/* =====================================================================
       * SECTION 3: STAGGERED 4-PILLAR ICON GRID & WORKING HOURS
       * ===================================================================== */}
      <section className="w-full bg-[#FFFFFF] border-b border-[#E6DEC8] py-14 sm:py-20 lg:py-24">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-6 lg:px-8">
          <EditorialReveal className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#9E7828] mb-2.5">
              {content.pillars.kicker}
            </p>
            <h2 className="font-editorial text-[clamp(2.1rem,4.3vw,3.25rem)] leading-[1.08] font-medium text-[#13221B] text-balance">
              {content.pillars.heading}
            </h2>
          </EditorialReveal>

          {/* Staggered 4-Column Feature Grid with Tactile Hover Lift */}
          <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {content.pillars.items.map((pillar) => {
              const IconComponent = PILLAR_ICONS[pillar.icon];
              return (
                <StaggerItem key={pillar.id}>
                  <LuxuryHoverCard className="h-full">
                    <div className="h-full group text-center bg-[#FAF8F4] border border-[#E6DEC8] hover:border-[#D4AF37] hover:shadow-[0_18px_36px_-22px_rgba(6,38,25,0.22)] rounded-sm px-5 py-6 sm:py-7 flex flex-col items-center justify-between transition-all">
                      <div className="flex flex-col items-center">
                        <motion.div
                          whileHover={{ rotate: 4, scale: 1.06 }}
                          transition={{ duration: 0.2 }}
                          className="w-12 h-12 rounded-sm border border-[#D4AF37]/55 bg-[#FFFFFF] flex items-center justify-center text-[#9E7828] group-hover:bg-[#062619] group-hover:text-[#E5C158] group-hover:border-[#062619] transition-colors mb-4"
                        >
                          <IconComponent className="w-6 h-6" strokeWidth={1.45} />
                        </motion.div>
                        <h3 className="font-editorial text-xl sm:text-[1.4rem] font-semibold text-[#13221B] leading-snug mb-2">
                          {pillar.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#4E5852] leading-relaxed">
                          {pillar.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onNavigate(pillar.route)}
                        className="mt-5 w-full min-h-[42px] px-4 py-2 rounded-sm border border-[#D4AF37]/70 bg-white group-hover:bg-[#062619] group-hover:border-[#062619] text-[#062619] group-hover:text-[#E5C158] text-[11px] font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                      >
                        <span>{getPillarButtonLabel(pillar.icon)}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </button>
                    </div>
                  </LuxuryHoverCard>
                </StaggerItem>
              );
            })}
          </StaggerGroup>

          {/* Split Schedule & Promise Row */}
          <div className="mt-14 sm:mt-16 pt-12 sm:pt-14 border-t border-[#E6DEC8] grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <EditorialReveal className="lg:col-span-6 flex flex-col items-start">
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#9E7828] mb-2.5">
                {content.pillars.promiseKicker}
              </p>
              <h3 className="font-editorial text-[clamp(1.85rem,3.6vw,2.7rem)] leading-[1.12] font-medium text-[#13221B] text-balance mb-6">
                {content.pillars.promiseHeading}
              </h3>

              <StaggerGroup staggerDelay={0.06} className="space-y-3.5 w-full">
                {content.pillars.bullets.map((bullet, idx) => (
                  <StaggerItem key={idx}>
                    <div className="flex items-start gap-3 text-sm sm:text-[15px] text-[#4E5852]">
                      <span className="w-5 h-5 rounded-sm bg-[#FAF8F4] border border-[#D4AF37]/60 text-[#B88A24] flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                      </span>
                      <span className="leading-snug text-[#13221B]">{bullet}</span>
                    </div>
                  </StaggerItem>
                ))}
              </StaggerGroup>
            </EditorialReveal>

            <EditorialReveal delay={0.1} className="lg:col-span-6">
              <div className="bg-[#FAF8F4] border border-[#E6DEC8] rounded-sm p-6 sm:p-8 shadow-[0_14px_32px_-24px_rgba(6,38,25,0.2)]">
                <div className="flex items-center justify-between gap-4 mb-5">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#9E7828] mb-1">
                      {content.pillars.scheduleKicker}
                    </p>
                    <h3 className="font-editorial text-2xl sm:text-[1.75rem] font-medium text-[#13221B]">
                      {content.pillars.scheduleHeading}
                    </h3>
                  </div>
                  <Clock className="w-5 h-5 text-[#B88A24] shrink-0" strokeWidth={1.5} />
                </div>

                <dl className="divide-y divide-[#E6DEC8] border-y border-[#E6DEC8] mb-6">
                  <div className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-sm tabular-nums">
                    <dt className="font-medium text-[#4E5852]">
                      {isTa ? 'திங்கள் – ஞாயிறு (சலூன்)' : 'Mon – Sun (Salon)'}
                    </dt>
                    <dd className="font-semibold text-[#13221B] sm:text-right">
                      {formatChairWindowLabel(
                        studioSettings.salonOpenHour,
                        studioSettings.salonCloseHour
                      )}
                    </dd>
                  </div>
                  <div className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-sm tabular-nums">
                    <dt className="font-medium text-[#4E5852]">
                      {isTa ? 'மணப்பெண் முகூர்த்தம்' : 'Bridal Muhurtham'}
                    </dt>
                    <dd className="font-semibold text-[#13221B] sm:text-right">
                      {isTa
                        ? `${formatHourLabel(studioSettings.bridalOpenHour)} முதல் (முன்பதிவு)`
                        : `From ${formatHourLabel(studioSettings.bridalOpenHour)} by Reservation`}
                    </dd>
                  </div>
                </dl>

                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onOpenBooking()}
                  className="metallic-gold-btn luxury-gold-cta w-full min-h-[48px] px-6 py-3 rounded-sm text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer group"
                >
                  <CalendarCheck className="w-4 h-4 shrink-0" />
                  <span>{content.pillars.scheduleCta}</span>
                  <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
                </motion.button>
              </div>
            </EditorialReveal>
          </div>
        </div>
      </section>

      {/* =====================================================================
       * SECTION 4: STAGGERED 2-COLUMN PRICE MENU PREVIEW WITH 1-TAP BOOK CTAs
       * ===================================================================== */}
      <section className="w-full bg-[#FAF8F4] border-b border-[#E6DEC8] py-14 sm:py-20 lg:py-24">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-6 lg:px-8">
          <EditorialReveal className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#9E7828] mb-2.5">
              {content.menu.kicker}
            </p>
            <h2 className="font-editorial text-[clamp(2.1rem,4.3vw,3.25rem)] leading-[1.08] font-medium text-[#13221B] text-balance mb-3">
              {content.menu.heading}
            </h2>
            <p className="text-sm sm:text-[15px] text-[#4E5852] leading-relaxed">
              {content.menu.subheading}
            </p>
          </EditorialReveal>

          <StaggerGroup staggerDelay={0.05} className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4">
            {content.menu.rows
              .filter((row) => !hiddenServiceIds.has(row.bookingServiceId))
              .map((row) => {
                const liveSvc = serviceById.get(row.bookingServiceId);
                const displayName = liveSvc
                  ? getLocalizedServiceName(liveSvc, lang)
                  : row.name;
                const displayDuration = liveSvc
                  ? formatEstimatedDuration(liveSvc.estimatedMinutes)
                  : row.duration;
                const displayPrice = liveSvc
                  ? formatServicePriceLocalized(liveSvc.price, Boolean(liveSvc.isOnwards), lang)
                  : row.price;
                const targetId = liveSvc ? liveSvc.id : row.bookingServiceId;
                const inBag = selectedBagIds.includes(targetId);
                return (
                  <StaggerItem key={row.id}>
                    <motion.div
                      whileHover={{ y: -2 }}
                      transition={{ duration: 0.18, ease: LUXURY_EASE }}
                      className={`bg-white border rounded-sm px-4 sm:px-5 py-4 flex items-center justify-between gap-3 transition-all group ${
                        inBag
                          ? 'border-[#D4AF37] ring-1 ring-[#D4AF37]/30 shadow-[0_12px_28px_-20px_rgba(6,38,25,0.25)]'
                          : 'border-[#E6DEC8] hover:border-[#D4AF37] hover:shadow-[0_12px_28px_-20px_rgba(6,38,25,0.22)]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <h3 className="font-editorial text-[1.2rem] sm:text-[1.32rem] font-semibold text-[#13221B] leading-snug">
                          {displayName}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#4E5852] tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#9E7828]" />
                            {displayDuration}
                          </span>
                          <span aria-hidden="true">•</span>
                          <span className="font-semibold text-[#062619] text-sm">{displayPrice}</span>
                        </div>
                      </div>

                      {onToggleBagItem ? (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.92 }}
                          whileHover={{ scale: 1.02 }}
                          transition={{ duration: 0.16, ease: LUXURY_EASE }}
                          onClick={() => onToggleBagItem(targetId)}
                        className={`min-h-[40px] px-3.5 py-2 rounded-sm text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          inBag
                            ? 'bg-[#062619] text-[#E5C158] border border-[#D4AF37]/60'
                            : 'metallic-gold-btn luxury-gold-cta'
                        }`}
                      >
                        <AnimatePresence mode="wait" initial={false}>
                          {inBag ? (
                            <motion.span
                              key="check"
                              initial={{ scale: 0.5, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={{ scale: 0.5, opacity: 0 }}
                              transition={{ duration: 0.16 }}
                              className="inline-flex"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </motion.span>
                          ) : (
                            <motion.span
                              key="plus"
                              initial={{ scale: 0.5, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={{ scale: 0.5, opacity: 0 }}
                              transition={{ duration: 0.16 }}
                              className="inline-flex"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </motion.span>
                          )}
                        </AnimatePresence>
                        <span>
                          {inBag
                            ? isTa
                              ? 'பையில் உள்ளது'
                              : 'In Bag'
                            : isTa
                              ? 'பையில் சேர்'
                              : 'Add to Bag'}
                        </span>
                      </motion.button>
                    ) : (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => onOpenBooking(targetId, displayName)}
                        className="metallic-gold-btn luxury-gold-cta min-h-[40px] px-4 py-2 rounded-sm text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>{isTa ? 'முன்பதிவு' : 'Book'}</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </motion.button>
                    )}
                  </motion.div>
                </StaggerItem>
              );
            })}
          </StaggerGroup>

          <EditorialReveal delay={0.12} className="mt-10 flex justify-center">
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.985 }}
              transition={{ duration: 0.16, ease: LUXURY_EASE }}
              onClick={() => onNavigate('services')}
              className="min-h-[48px] px-8 py-3 rounded-sm bg-[#062619] hover:bg-[#0B3524] text-[#FDFBF7] border border-[#D4AF37]/50 text-xs font-bold uppercase tracking-[0.18em] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors group"
            >
              <span>{content.menu.cta}</span>
              <ArrowRight className="w-4 h-4 text-[#E5C158] shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
            </motion.button>
          </EditorialReveal>
        </div>
      </section>

      {/* =====================================================================
       * SECTION 5: SPLIT ACADEMY SPOTLIGHT WITH PARALLAX PORTRAIT
       * ===================================================================== */}
      <section className="w-full bg-[#FFFFFF] py-14 sm:py-20 lg:py-24">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <EditorialReveal className="lg:col-span-7 order-2 lg:order-1">
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#9E7828] mb-2.5">
                {content.academy.kicker}
              </p>
              <h2 className="font-editorial text-[clamp(2rem,4.1vw,3.15rem)] leading-[1.08] font-medium text-[#13221B] text-balance mb-3.5">
                {content.academy.heading}
              </h2>
              <p className="text-sm sm:text-[15px] text-[#4E5852] leading-relaxed max-w-xl mb-7">
                {content.academy.subtext}
              </p>

              <StaggerGroup staggerDelay={0.07} className="divide-y divide-[#E6DEC8] border-y border-[#E6DEC8] mb-5">
                {content.academy.courses.map((course) => (
                  <StaggerItem key={course.id}>
                    <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9E7828] tabular-nums block mb-0.5">
                          {course.durationTag}
                        </span>
                        <h3 className="font-editorial text-xl font-semibold text-[#13221B] leading-snug">
                          {course.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#4E5852] mt-1 leading-relaxed">
                          {course.detail}
                        </p>
                      </div>

                      <motion.button
                        type="button"
                        whileHover={{ x: 2 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => onNavigate('academy')}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-sm border border-[#D4AF37]/70 bg-[#FAF8F4] hover:bg-[#062619] text-[#062619] hover:text-[#E5C158] text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-1 whitespace-nowrap self-start sm:self-center shrink-0 cursor-pointer transition-colors"
                      >
                        <span>{isTa ? 'விவரங்கள்' : 'Fees & Syllabus'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </motion.button>
                    </div>
                  </StaggerItem>
                ))}
              </StaggerGroup>

              <p className="text-xs font-medium text-[#062619] mb-6">
                {content.academy.emiNote}
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onNavigate('academy')}
                  className="metallic-gold-btn luxury-gold-cta min-h-[46px] px-7 py-3 rounded-sm text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer group"
                >
                  <span>{content.academy.primaryCta}</span>
                  <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
                </motion.button>

                <motion.a
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  href={BE_BLUSH_WHATSAPP_ACADEMY}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[46px] px-6 py-3 rounded-sm border border-[#062619] bg-white hover:bg-[#062619] text-[#062619] hover:text-[#E5C158] text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>{content.academy.secondaryCta}</span>
                </motion.a>
              </div>
            </EditorialReveal>

            <div className="lg:col-span-5 order-1 lg:order-2">
              <ParallaxMediaFrame offset={14} className="max-w-[440px] mx-auto lg:ml-auto">
                <EditorialImageReveal className="aspect-[4/5] max-h-[520px] w-full rounded-sm bg-[#FAF8F4] border border-[#D4AF37]/50 p-2.5 shadow-[0_24px_54px_-30px_rgba(6,38,25,0.22)]">
                  <div className="w-full h-full overflow-hidden rounded-[2px]">
                    <ResilientImage
                      src={ACADEMY_SPOTLIGHT_IMAGE}
                      alt={content.academy.imageAlt}
                      fallbackTitle="BE BLUSH Beauty Academy"
                      className="w-full h-full object-cover object-top transition-transform duration-700 ease-out hover:scale-[1.04]"
                    />
                  </div>
                </EditorialImageReveal>
              </ParallaxMediaFrame>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
       * SECTION 6: DEEP FOREST EMERALD FESTIVE PROMO BANNER (LIVE `public/site` OFFERS)
       * ===================================================================== */}
      {activeOffer && activeOfferCopy && (
        <section className="relative w-full emerald-sparkle-banner text-[#FDFBF7] border-y border-[#D4AF37]/35 py-14 sm:py-20 overflow-hidden">
          <GoldShimmerAura />
          <EditorialReveal className="relative z-10 max-w-[960px] mx-auto px-5 sm:px-6">
            <div className="border border-[#D4AF37]/35 rounded-sm px-6 py-10 sm:px-12 sm:py-14 text-center bg-[#062619]/45 backdrop-blur-[2px]">
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#E5C158] mb-3">
                {activeOfferCopy.kicker}
              </p>
              <h2 className="font-editorial text-[clamp(2rem,4.5vw,3.4rem)] leading-[1.08] font-medium text-[#FDFBF7] text-balance mb-3">
                {activeOfferCopy.title}
              </h2>
              {activeOfferCopy.highlight && (
                <p className="font-editorial italic text-2xl sm:text-3xl text-[#f7eccd] mb-3">
                  {activeOfferCopy.highlight}
                </p>
              )}
              <p className="text-sm sm:text-[15px] text-[#FDFBF7]/84 leading-relaxed max-w-2xl mx-auto mb-8">
                {activeOfferCopy.subtitle}
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
                <motion.button
                  type="button"
                  whileHover={{ y: -2, scale: 1.01 }}
                  whileTap={{ scale: 0.985 }}
                  transition={{ duration: 0.16, ease: LUXURY_EASE }}
                  onClick={() =>
                    onOpenBooking(activeOffer.bookingServiceId || 'mk-hd', activeOfferCopy.title)
                  }
                  className="metallic-gold-btn luxury-gold-cta min-h-[48px] px-8 py-3 rounded-sm text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer group"
                >
                  <CalendarCheck className="w-4 h-4 shrink-0" />
                  <span>{activeOfferCopy.cta}</span>
                  <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
                </motion.button>

                <motion.a
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.985 }}
                  href={`https://wa.me/${studioSettings.whatsappNumber}?text=${encodeURIComponent(
                    `Hi BE BLUSH Ambur, I would like to book the ${activeOffer.titleEn} offer.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[48px] px-7 py-3 rounded-sm border border-[#E5C158] bg-[#062619]/75 hover:bg-[#E5C158] text-[#FDFBF7] hover:text-[#062619] text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>{isTa ? 'வாட்ஸ்அப்பில் கேட்க' : 'WHATSAPP US'}</span>
                </motion.a>
              </div>
            </div>
          </EditorialReveal>
        </section>
      )}

      {/* =====================================================================
       * SECTION 7: STAGGERED TESTIMONIALS + CONVERSION CTAs
       * ===================================================================== */}
      <section className="w-full bg-[#FAF8F4] py-14 sm:py-20 lg:py-24">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-6 lg:px-8">
          <EditorialReveal className="text-center mb-10 sm:mb-12">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#9E7828] mb-2.5">
              {content.reviews.kicker}
            </p>
            <h2 className="font-editorial text-[clamp(2rem,4.2vw,3.15rem)] leading-[1.08] font-medium text-[#13221B]">
              {content.reviews.heading}
            </h2>
          </EditorialReveal>

          <StaggerGroup className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-4 pb-2 -mx-5 px-5 md:grid md:grid-cols-3 md:gap-6 md:mx-0 md:px-0 md:overflow-visible md:pb-0">
            {content.reviews.items.map((review) => (
              <StaggerItem
                key={review.id}
                className="w-[84vw] max-w-[340px] shrink-0 snap-start md:w-auto md:max-w-none"
              >
                <LuxuryHoverCard className="h-full">
                  <article className="h-full rounded-sm bg-[#FFFFFF] border border-[#E6DEC8] hover:border-[#D4AF37] p-6 sm:p-7 flex flex-col justify-between transition-colors">
                    <div>
                      <div
                        className="flex items-center gap-1 text-[#D4AF37] mb-4"
                        aria-label="5 out of 5 stars"
                      >
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                      <p className="font-editorial text-[1.18rem] leading-relaxed text-[#13221B] italic">
                        “{review.quote}”
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-[#E6DEC8]">
                      <p className="text-sm font-semibold text-[#062619]">
                        {review.name}{' '}
                        <span className="font-normal text-[#4E5852]">({review.location})</span>
                      </p>
                      <p className="text-xs text-[#9E7828] mt-0.5">{review.service}</p>
                    </div>
                  </article>
                </LuxuryHoverCard>
              </StaggerItem>
            ))}
          </StaggerGroup>

          <EditorialReveal delay={0.1} className="mt-10 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onOpenBooking()}
              className="metallic-gold-btn luxury-gold-cta min-h-[48px] px-7 py-3 rounded-sm text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer group"
            >
              <CalendarCheck className="w-4 h-4 shrink-0" />
              <span>{isTa ? 'உங்கள் நேரத்தை முன்பதிவு செய்க' : 'BOOK YOUR VISIT'}</span>
              <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onNavigate('gallery')}
              className="min-h-[48px] px-7 py-3 rounded-sm border border-[#062619] bg-white hover:bg-[#062619] text-[#062619] hover:text-[#E5C158] text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Images className="w-4 h-4 shrink-0" />
              <span>{isTa ? 'படத்தொகுப்பைப் பார்க்க' : 'VIEW LOOKBOOK GALLERY'}</span>
            </motion.button>
          </EditorialReveal>
        </div>
      </section>
    </div>
  );
};
