import React, { useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import { ArrowDown, ArrowRight, Clock, MapPin, MessageCircle, Minus, Phone, Plus } from 'lucide-react';
import type { AppRoute } from '../../data/blushData';
import { HOME_IMAGES, type ReineHomeCopy } from '../../data/reineHomeData';
import { formatHourLabel } from '../../lib/bookingRules';
import { formatChairWindowLabel, toTelHref, useStudioSettings } from '../../lib/studioSettings';
import { ResilientImage } from '../ResilientImage';
import {
  EditorialImageReveal,
  EditorialReveal,
  GoldHairlineRule,
  LUXURY_EASE,
  ParallaxMediaFrame,
  StaggerGroup,
  StaggerItem,
} from '../EditorialMotion';
import { EditorialRitualIcon } from './EditorialRitualIcons';

interface HomeUpperSectionsProps {
  content: ReineHomeCopy;
  onNavigate: (route: AppRoute) => void;
  onOpenBooking: (preselectedService?: string) => void;
}

export const HomeUpperSections: React.FC<HomeUpperSectionsProps> = ({
  content,
  onNavigate,
  onOpenBooking,
}) => {
  const studioSettings = useStudioSettings();
  const [openAccordionId, setOpenAccordionId] = useState<string>(
    content.accordionSplit.items[0]?.id ?? 'artists'
  );

  // Hero background scroll parallax
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImageY = useTransform(heroScroll, [0, 1], ['0%', '8%']);
  const heroImageScale = useTransform(heroScroll, [0, 1], [1, 1.05]);
  const heroContentOpacity = useTransform(heroScroll, [0, 0.85], [1, 0.25]);

  return (
    <>
      {/* =====================================================================
       * 1. FULL-BLEED EDITORIAL HERO — SEAMLESS EDGE-TO-EDGE EMERALD & GOLD
       * ===================================================================== */}
      <section
        ref={heroRef}
        className="relative w-full min-h-[94svh] sm:min-h-[92vh] lg:min-h-[92vh] flex items-end lg:items-center overflow-hidden bg-[#011a10] text-white"
      >
        {/* MOBILE & TABLET: Full-Bleed Edge-to-Edge Portrait (< lg) */}
        <motion.div
          style={{ y: heroImageY, scale: heroImageScale }}
          className="absolute inset-0 lg:hidden will-change-transform"
        >
          <ResilientImage
            src={HOME_IMAGES.heroGirlMobile}
            alt="BE BLUSH signature glamorous portrait in emerald and gold"
            fallbackTitle="BE BLUSH Luxury Studio"
            className="w-full h-full object-cover object-[58%_22%]"
          />
          {/* Subtle lower-half contrast scrim for crisp mobile typography; top sparkles & portrait stay 100% vibrant */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[52%] pointer-events-none bg-gradient-to-t from-[#01150c]/78 via-[#01150c]/32 to-transparent"
          />
        </motion.div>

        {/* LAPTOP & DESKTOP: Full-Bleed Edge-to-Edge Hero (>= lg) */}
        <motion.div
          style={{ y: heroImageY, scale: heroImageScale }}
          className="hidden lg:block absolute inset-0 will-change-transform"
        >
          <ResilientImage
            src={HOME_IMAGES.heroGirlDesktop}
            alt="BE BLUSH signature glamorous portrait in emerald and gold"
            fallbackTitle="BE BLUSH Luxury Studio"
            className="w-full h-full object-cover object-[70%_center]"
          />
          {/* Soft localized contrast behind middle-left text only, keeping top/left golden waves & right portrait untouched */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse 52% 62% at 24% 52%, rgba(1, 21, 12, 0.46) 0%, rgba(1, 21, 12, 0) 76%)',
            }}
          />
        </motion.div>

        {/* HERO FOREGROUND: CLEAN LEFT-ALIGNED EDITORIAL COPY + CTAs (NO CENTER LOGO) */}
        <motion.div
          style={{ opacity: heroContentOpacity }}
          className="relative z-10 w-full max-w-[1320px] mx-auto px-5 sm:px-8 lg:px-12 pt-[46vh] pb-14 sm:pt-[48vh] sm:pb-16 lg:py-28 flex flex-col justify-end lg:justify-center items-start text-left"
        >
          <div className="w-full max-w-xl flex flex-col items-start">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: LUXURY_EASE }}
              className="text-[11px] sm:text-xs tracking-[0.22em] uppercase text-[#e6c770] font-semibold mb-3.5"
            >
              {content.hero.kicker}
            </motion.p>

            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.12, ease: LUXURY_EASE }}
              style={{ transformOrigin: '0% 50%' }}
              className="w-16 h-px bg-[#d6ad45]/85 mb-4 sm:mb-5"
            />

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.16, ease: LUXURY_EASE }}
              className="font-editorial text-[clamp(2.25rem,6.5vw,4.35rem)] leading-[1.05] tracking-[0.015em] font-medium text-white text-balance mb-4 sm:mb-5"
            >
              <span className="block">{content.hero.headlineLine1}</span>
              <span className="block italic text-[#f7ecd0] font-normal">
                {content.hero.headlineLine2}
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.62, delay: 0.22, ease: LUXURY_EASE }}
              className="text-sm sm:text-[15px] lg:text-base text-[#f8f5ec]/90 leading-relaxed max-w-lg mb-7 sm:mb-8"
            >
              {content.hero.subtitle}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.28, ease: LUXURY_EASE }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 sm:gap-4 w-full sm:w-auto"
            >
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.18, ease: LUXURY_EASE }}
                onClick={() => onOpenBooking()}
                className="editorial-btn-outline-light min-h-[50px] px-8 py-3.5 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2.5 whitespace-nowrap cursor-pointer"
              >
                <span>{content.hero.primaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.18, ease: LUXURY_EASE }}
                onClick={() => onNavigate('services')}
                className="min-h-[50px] px-7 py-3.5 text-xs sm:text-[13px] font-medium uppercase tracking-[0.16em] text-[#f8f5ec]/92 hover:text-[#d6ad45] border border-white/25 hover:border-[#d6ad45]/60 bg-[#011c13]/45 backdrop-blur-sm transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>{content.hero.secondaryCta}</span>
              </motion.button>
            </motion.div>
          </div>
        </motion.div>

        {/* Quiet Editorial Scroll Indicator (Button — avoids resetting hash router) */}
        <motion.button
          type="button"
          onClick={() => {
            document.getElementById('mind-body-radiance')?.scrollIntoView({ behavior: 'smooth' });
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.65 }}
          className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 hidden sm:flex flex-col items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-[#f8f5ec]/75 hover:text-[#d6ad45] transition-colors cursor-pointer"
        >
          <span>{content.hero.scrollLabel}</span>
          <motion.span
            animate={{ y: [0, 5, 0] }}
            transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </motion.span>
        </motion.button>
      </section>

      {/* Direct Studio Essentials & 1-Tap Lead Strip (Mobile & Desktop Scannability) */}
      <div className="w-full bg-white border-b border-outline-variant/50">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-8 lg:px-10 py-3.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5 text-xs text-on-surface-variant">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <a
              href={studioSettings.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-on-surface hover:text-primary font-medium transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-tertiary shrink-0" />
              <span>{studioSettings.cityShort}</span>
            </a>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="w-3.5 h-3.5 text-tertiary shrink-0" />
              <span>
                {formatChairWindowLabel(
                  studioSettings.salonOpenHour,
                  studioSettings.salonCloseHour
                )}{' '}
                · Muhurtham from {formatHourLabel(studioSettings.bridalOpenHour)}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-4 tabular-nums">
            <a
              href={toTelHref(studioSettings.phonePrimary)}
              className="inline-flex items-center gap-1.5 font-semibold text-primary hover:text-tertiary transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-tertiary shrink-0" />
              <span>{studioSettings.phonePrimary}</span>
            </a>
            <span aria-hidden="true" className="text-outline-variant">
              |
            </span>
            <a
              href={`https://wa.me/${studioSettings.whatsappNumber}?text=Hi%20BE%20BLUSH%20Ambur,%20I%20would%20like%20to%20enquire%20about%20services%20or%20book%20an%20appointment.`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-primary hover:text-tertiary transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-tertiary shrink-0" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      {/* =====================================================================
       * 2. ASYMMETRIC SPLIT ABOUT ("MIND, BODY & RADIANCE" — REINE PAGE 1)
       * ===================================================================== */}
      <section
        id="mind-body-radiance"
        className="w-full porcelain-canvas py-20 sm:py-24 lg:py-32"
      >
        <div className="max-w-[1220px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <EditorialReveal className="lg:col-span-6 lg:pr-6">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-tertiary font-semibold mb-4">
                {content.aboutSplit.kicker}
              </p>
              <h2 className="font-editorial text-[clamp(2rem,4vw,3.15rem)] leading-[1.12] font-medium text-on-surface text-balance mb-5">
                {content.aboutSplit.title}
              </h2>
              <GoldHairlineRule className="w-20 mb-6" />
              <p className="text-[15px] sm:text-base text-on-surface-variant leading-[1.8] mb-9 max-w-xl">
                {content.aboutSplit.body}
              </p>
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.18, ease: LUXURY_EASE }}
                onClick={() => onNavigate('about')}
                className="editorial-btn-outline min-h-[48px] px-8 py-3 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2.5 whitespace-nowrap cursor-pointer"
              >
                <span>{content.aboutSplit.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </motion.button>
            </EditorialReveal>

            <div className="lg:col-span-6">
              <ParallaxMediaFrame offset={14}>
                <EditorialImageReveal className="relative aspect-[4/5] sm:aspect-[5/6] max-w-[490px] mx-auto lg:ml-auto overflow-hidden bg-surface-container shadow-[0_28px_60px_-30px_rgba(0,40,35,0.28)]">
                  <ResilientImage
                    src={HOME_IMAGES.bridalGold}
                    alt="Traditional Tamil Nadu silk saree bride at BE BLUSH Ambur"
                    fallbackTitle="BE BLUSH Bridal Craft"
                    className="w-full h-full object-cover object-top transition-transform duration-700 ease-out hover:scale-[1.03]"
                  />
                </EditorialImageReveal>
              </ParallaxMediaFrame>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
       * 3. 4-ICON EDITORIAL RITUAL STRIP ("YOUR SANCTUARY OF BEAUTY" — PAGE 1–2)
       * ===================================================================== */}
      <section className="w-full porcelain-canvas pb-20 sm:pb-28 lg:pb-32 border-b border-outline-variant/45">
        <div className="max-w-[1160px] mx-auto px-5 sm:px-8 lg:px-10">
          <EditorialReveal className="text-center max-w-2xl mx-auto mb-14 sm:mb-16">
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-tertiary font-semibold mb-3">
              {content.rituals.kicker}
            </p>
            <h2 className="font-editorial text-[clamp(2rem,4.2vw,3.2rem)] leading-[1.12] font-medium text-on-surface text-balance mb-4">
              {content.rituals.title}
            </h2>
            <p className="text-sm sm:text-[15px] text-on-surface-variant leading-relaxed">
              {content.rituals.subtitle}
            </p>
          </EditorialReveal>

          <StaggerGroup
            staggerDelay={0.075}
            className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 lg:gap-10"
          >
            {content.rituals.items.map((pillar) => (
              <StaggerItem key={pillar.id}>
                <motion.button
                  type="button"
                  whileHover={{ y: -5 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.22, ease: LUXURY_EASE }}
                  onClick={() => onNavigate(pillar.targetRoute)}
                  className="group w-full flex flex-col items-center text-center py-7 px-4 border border-transparent hover:border-outline-variant/70 hover:bg-white/80 transition-all duration-300 cursor-pointer"
                >
                  <span className="text-primary group-hover:text-tertiary transition-colors duration-300 mb-5">
                    <EditorialRitualIcon kind={pillar.id} className="w-14 h-14 sm:w-16 sm:h-16" />
                  </span>
                  <h3 className="font-editorial text-xl sm:text-[1.4rem] font-semibold text-on-surface group-hover:text-primary transition-colors mb-1.5">
                    {pillar.title}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-on-surface-variant leading-snug">
                    {pillar.subtitle}
                  </p>
                  <span
                    aria-hidden="true"
                    className="mt-4 w-8 h-px bg-[#d6ad45] scale-x-0 group-hover:scale-x-100 transition-transform duration-300"
                  />
                </motion.button>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      {/* =====================================================================
       * 4. OVERLAPPING WHITE FLOATING CARD + ACCORDION ("NATURALLY YOU" — PAGE 2)
       * ===================================================================== */}
      <section className="w-full porcelain-canvas py-20 sm:py-24 lg:py-32">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="relative grid grid-cols-1 lg:grid-cols-12 items-center">
            {/* Protruding Left Portrait */}
            <div className="lg:col-span-5 relative z-10 lg:-mr-12">
              <ParallaxMediaFrame offset={12}>
                <EditorialImageReveal className="aspect-[4/5] w-full overflow-hidden bg-surface-container shadow-[0_26px_55px_-28px_rgba(0,40,35,0.34)]">
                  <ResilientImage
                    src={HOME_IMAGES.hydraSpa}
                    alt="Soothing Korean HydraFacial skin glow ritual at BE BLUSH Ambur"
                    fallbackTitle="BE BLUSH Skin Therapy"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out hover:scale-[1.03]"
                  />
                </EditorialImageReveal>
              </ParallaxMediaFrame>
            </div>

            {/* Pure White Elevated Editorial Panel */}
            <EditorialReveal
              delay={0.08}
              className="relative z-20 lg:col-span-7 bg-white shadow-[0_24px_64px_-28px_rgba(0,40,35,0.16)] border border-outline-variant/35 px-6 py-10 sm:px-11 sm:py-14 lg:pl-20 lg:pr-14 lg:py-16 -mt-6 mx-3 sm:mx-6 lg:mt-0 lg:mx-0"
            >
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-tertiary font-semibold mb-3.5">
                {content.accordionSplit.kicker}
              </p>
              <h2 className="font-editorial text-[clamp(1.85rem,3.6vw,2.75rem)] leading-[1.15] font-medium text-on-surface text-balance mb-7">
                {content.accordionSplit.title}
              </h2>

              <div className="divide-y divide-outline-variant/55 border-t border-b border-outline-variant/55">
                {content.accordionSplit.items.map((item) => {
                  const isOpen = openAccordionId === item.id;
                  return (
                    <div key={item.id} className="py-4 sm:py-5">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenAccordionId(isOpen ? '' : item.id)}
                        className="w-full flex items-center justify-between gap-4 text-left cursor-pointer group"
                      >
                        <span className="font-editorial text-lg sm:text-[1.3rem] font-semibold text-on-surface group-hover:text-primary transition-colors">
                          {item.title}
                        </span>
                        <span className="w-8 h-8 shrink-0 flex items-center justify-center text-primary/75 group-hover:text-tertiary transition-colors">
                          {isOpen ? (
                            <Minus className="w-4 h-4" />
                          ) : (
                            <Plus className="w-4 h-4" />
                          )}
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
        </div>
      </section>

      {/* =====================================================================
       * 5. TIME SCHEDULE / WORKING HOURS SPLIT TABLE (REINE PAGE 2)
       * ===================================================================== */}
      <section className="w-full porcelain-canvas py-16 sm:py-22 lg:py-26">
        <div className="max-w-[1160px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <EditorialReveal className="lg:col-span-5">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-tertiary font-semibold mb-3.5">
                {content.workingHours.kicker}
              </p>
              <h2 className="font-editorial text-[clamp(2rem,4vw,3.1rem)] leading-[1.12] font-medium text-on-surface mb-4">
                {content.workingHours.title}
              </h2>
              <p className="text-sm sm:text-[15px] text-on-surface-variant leading-relaxed mb-6">
                {content.workingHours.body}
              </p>
              <button
                type="button"
                onClick={() => onOpenBooking()}
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary hover:text-tertiary transition-colors cursor-pointer group"
              >
                <span>{content.workingHours.bookHint}</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </button>
            </EditorialReveal>

            <EditorialReveal delay={0.08} className="lg:col-span-7">
              <div className="border-t border-outline-variant/60 divide-y divide-outline-variant/60">
                {content.workingHours.rows.map((row) => (
                  <div
                    key={row.day}
                    className="py-5 sm:py-6 flex items-center justify-between gap-4"
                  >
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
        </div>
      </section>

      {/* =====================================================================
       * 6. FULL-WIDTH PARALLAX EDITORIAL PHOTO BREAK (REINE PAGE 2–3)
       * ===================================================================== */}
      <section className="relative w-full h-[280px] sm:h-[380px] lg:h-[480px] overflow-hidden bg-[#002823]">
        <ParallaxMediaFrame offset={34} className="w-full h-[124%] -mt-[6%]">
          <ResilientImage
            src={HOME_IMAGES.floralBun}
            alt="BE BLUSH fresh floral bridal hair artistry in Ambur"
            fallbackTitle="BE BLUSH Hair Artistry"
            className="w-full h-full object-cover object-center"
          />
        </ParallaxMediaFrame>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#001e1a]/25 via-transparent to-[#001e1a]/30 pointer-events-none"
        />
      </section>

      {/* =====================================================================
       * 7. FOCUS ON BEAUTY / 2-COLUMN DOTTED-LEADER SERVICE MENU (REINE PAGE 3)
       * ===================================================================== */}
      <section className="w-full porcelain-canvas py-20 sm:py-24 lg:py-32">
        <div className="max-w-[1160px] mx-auto px-5 sm:px-8 lg:px-10">
          <EditorialReveal className="text-center max-w-2xl mx-auto mb-14 sm:mb-16">
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-tertiary font-semibold mb-3">
              {content.menuLedger.kicker}
            </p>
            <h2 className="font-editorial text-[clamp(2rem,4.2vw,3.3rem)] leading-[1.1] font-medium text-on-surface text-balance mb-4">
              {content.menuLedger.title}
            </h2>
            <p className="text-sm sm:text-[15px] text-on-surface-variant leading-relaxed">
              {content.menuLedger.subtitle}
            </p>
          </EditorialReveal>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-14 gap-y-8 mb-14">
            {[content.menuLedger.leftColumn, content.menuLedger.rightColumn].map(
              (column, colIndex) => (
                <StaggerGroup key={colIndex} staggerDelay={0.055} className="flex flex-col gap-6">
                  {column.map((item) => (
                    <StaggerItem key={item.id}>
                      <button
                        type="button"
                        onClick={() => onOpenBooking(item.bookingServiceId)}
                        className="group w-full text-left py-1.5 cursor-pointer"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-editorial text-xl sm:text-[1.35rem] font-semibold text-on-surface group-hover:text-primary transition-colors">
                            {item.name}
                          </span>
                          <span aria-hidden="true" className="editorial-dotted-leader" />
                          <span className="text-base sm:text-[17px] font-semibold text-primary tabular-nums shrink-0">
                            {item.price}
                          </span>
                        </div>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-xs text-on-surface-variant">
                            {item.duration}
                          </span>
                          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-tertiary opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200 inline-flex items-center gap-1">
                            <span>{content.menuLedger.bookItemLabel}</span>
                            <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </button>
                    </StaggerItem>
                  ))}
                </StaggerGroup>
              )
            )}
          </div>

          <EditorialReveal className="flex justify-center">
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.18, ease: LUXURY_EASE }}
              onClick={() => onNavigate('services')}
              className="editorial-btn-outline min-h-[50px] px-10 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2.5 whitespace-nowrap cursor-pointer"
            >
              <span>{content.menuLedger.cta}</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </EditorialReveal>
        </div>
      </section>

      {/* =====================================================================
       * 8. 50/50 SPLIT PEACEFUL SALON SANCTUARY CARD (REINE PAGE 3)
       * ===================================================================== */}
      <section className="w-full porcelain-canvas pb-20 sm:pb-24 lg:pb-28">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch bg-white shadow-[0_24px_60px_-28px_rgba(0,40,35,0.16)] border border-outline-variant/40 overflow-hidden">
            <EditorialReveal className="lg:col-span-6 p-8 sm:p-12 lg:p-16 flex flex-col justify-center">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-tertiary font-semibold mb-4">
                {content.peacefulSplit.kicker}
              </p>
              <h2 className="font-editorial text-[clamp(1.9rem,3.8vw,2.9rem)] leading-[1.12] font-medium text-on-surface text-balance mb-5">
                {content.peacefulSplit.title}
              </h2>
              <p className="text-sm sm:text-[15px] text-on-surface-variant leading-[1.8] mb-9">
                {content.peacefulSplit.body}
              </p>
              <div>
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.18, ease: LUXURY_EASE }}
                  onClick={() => onOpenBooking()}
                  className="editorial-btn-solid min-h-[50px] px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2.5 whitespace-nowrap cursor-pointer"
                >
                  <span>{content.peacefulSplit.cta}</span>
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              </div>
            </EditorialReveal>

            <div className="lg:col-span-6 relative min-h-[320px] sm:min-h-[420px] lg:min-h-full overflow-hidden bg-surface-container">
              <EditorialImageReveal className="w-full h-full">
                <ResilientImage
                  src={HOME_IMAGES.pastelBridal}
                  alt="Peaceful bridal makeover portrait at BE BLUSH Ambur"
                  fallbackTitle="BE BLUSH Sanctuary"
                  className="w-full h-full object-cover object-top transition-transform duration-700 ease-out hover:scale-[1.03]"
                />
              </EditorialImageReveal>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
