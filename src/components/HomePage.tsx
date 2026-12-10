import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Images, MapPin, CalendarCheck } from 'lucide-react';
import { AppRoute, HERO_IMAGE } from '../data/blushData';
import type { PortalLanguage } from '../onboarding/types';
import { SITE_COPY } from '../data/siteI18n';
import { BrandLogo } from './BrandLogo';
import { ResilientImage } from './ResilientImage';
import {
  EditorialReveal,
  LUXURY_EASE,
  StaggerGroup,
  StaggerItem,
} from './EditorialMotion';

interface HomePageProps {
  lang: PortalLanguage;
  onNavigate: (route: AppRoute) => void;
  onOpenBooking: (preselectedService?: string) => void;
}

const HIGHLIGHT_IMAGES: Record<'services' | 'bridal' | 'academy', { src: string; alt: string }> = {
  services: {
    src: '/src/assets/images/korean_hydrafacial_spa_1796104926601.jpg',
    alt: 'Calm luxury salon facial and skin care ritual at BE BLUSH Ambur',
  },
  bridal: {
    src: '/src/assets/images/bridal_gold_silk_saree_1796104924799.jpg',
    alt: 'Traditional South Indian bride styled in silk saree and temple jewellery',
  },
  academy: {
    src: '/src/assets/images/academy_bridal_mentorship_1796104926756.jpg',
    alt: 'BE BLUSH Beauty Academy practical mentorship and studio training reference',
  },
};

export const HomePage: React.FC<HomePageProps> = ({
  lang,
  onNavigate,
  onOpenBooking,
}) => {
  const copy = SITE_COPY[lang];
  const summary = copy.homeSummary;

  return (
    <div className="flex flex-col w-full">
      {/* =====================================================================
       * 1. LUXURY EMERALD HERO SECTION
       * ===================================================================== */}
      <section className="relative w-full emerald-luxury-surface text-[#f8f5ec] overflow-hidden border-b border-[#d6ad45]/25">
        <div className="max-w-[1440px] mx-auto px-5 lg:px-12 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Left Editorial Column */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: LUXURY_EASE }}
              className="lg:col-span-7 flex flex-col items-start"
            >
              <div className="mb-7">
                <BrandLogo variant="hero" />
              </div>

              <p className="text-xs sm:text-sm tracking-[0.14em] uppercase text-[#d6ad45] font-medium mb-3.5">
                {copy.hero.locationLine}
              </p>

              <h1 className="font-serif-display text-[clamp(2.4rem,4.6vw,4rem)] leading-[1.08] tracking-tight font-semibold text-white text-balance mb-5 max-w-2xl">
                {copy.hero.headline}
              </h1>

              <p className="text-base sm:text-lg text-[#f8f5ec]/88 leading-relaxed max-w-xl mb-9">
                {copy.hero.supportingText}
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 w-full sm:w-auto">
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.18, ease: LUXURY_EASE }}
                  onClick={() => onOpenBooking('hd-bridal')}
                  className="min-h-[50px] px-8 py-3.5 rounded-full bg-[#d6ad45] hover:bg-[#c59b34] text-[#003b35] text-sm font-semibold tracking-wide inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer shadow-sm"
                >
                  <span>{copy.hero.primaryCta}</span>
                  <ArrowRight className="w-4 h-4" />
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.18, ease: LUXURY_EASE }}
                  onClick={() => onNavigate('services')}
                  className="min-h-[50px] px-7 py-3.5 rounded-full bg-transparent border border-[#f8f5ec]/45 hover:border-[#d6ad45] text-[#f8f5ec] hover:text-[#d6ad45] text-sm font-semibold tracking-wide inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>{copy.hero.secondaryCta}</span>
                </motion.button>
              </div>
            </motion.div>

            {/* Right Editorial Bridal Portrait */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.72, delay: 0.12, ease: LUXURY_EASE }}
              className="lg:col-span-5 flex justify-center lg:justify-end"
            >
              <figure className="w-full max-w-[400px]">
                <div className="relative aspect-[4/5] rounded-t-[13rem] rounded-b-2xl overflow-hidden border border-[#d6ad45]/45 bg-[#002b26] p-2">
                  <div className="w-full h-full rounded-t-[12.5rem] rounded-b-xl overflow-hidden relative group">
                    <ResilientImage
                      src={HERO_IMAGE.src}
                      alt={HERO_IMAGE.alt}
                      fallbackTitle="BE BLUSH Bridal Artistry"
                      className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#002b26]/55 via-transparent to-transparent pointer-events-none" />
                  </div>
                </div>
                <figcaption className="mt-3.5 text-center text-xs text-[#b7c7b5] tracking-wide">
                  {copy.hero.portraitCaption}
                </figcaption>
              </figure>
            </motion.div>
          </div>
        </div>
      </section>

      {/* =====================================================================
       * 2. THREE SIGNATURE HIGHLIGHTS (GATEWAY TO DEDICATED SUB-PAGES)
       * ===================================================================== */}
      <section className="w-full bg-surface py-20 lg:py-28 border-b border-outline-variant/45">
        <div className="max-w-[1440px] mx-auto px-5 lg:px-12">
          <EditorialReveal className="max-w-2xl mb-12 lg:mb-14">
            <p className="text-xs uppercase tracking-[0.16em] text-tertiary font-semibold mb-2.5">
              {summary.highlightsKicker}
            </p>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-on-surface text-balance leading-tight mb-3.5">
              {summary.highlightsTitle}
            </h2>
            <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
              {summary.highlightsSubtitle}
            </p>
          </EditorialReveal>

          <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-8">
            {summary.highlights.map((item, idx) => {
              const media = HIGHLIGHT_IMAGES[item.key];
              return (
                <StaggerItem key={item.key}>
                  <motion.article
                    whileHover={{ y: -4 }}
                    transition={{ duration: 0.22, ease: LUXURY_EASE }}
                    onClick={() => onNavigate(item.key)}
                    className="group h-full bg-surface-container-lowest rounded-2xl border border-outline-variant/55 hover:border-[#d6ad45] overflow-hidden flex flex-col cursor-pointer transition-colors"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-surface-container">
                      <ResilientImage
                        src={media.src}
                        alt={media.alt}
                        fallbackTitle={item.title}
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#002b26]/60 via-transparent to-transparent pointer-events-none" />
                      <span className="absolute bottom-3.5 left-4 text-xs font-medium text-[#f8f5ec] tracking-wide">
                        0{idx + 1} · {item.tag}
                      </span>
                    </div>

                    <div className="p-6 sm:p-7 flex flex-col flex-1">
                      <p className="text-xs text-tertiary font-medium mb-2">{item.meta}</p>
                      <h3 className="font-serif-display text-2xl font-semibold text-on-surface group-hover:text-primary transition-colors mb-2.5">
                        {item.title}
                      </h3>
                      <p className="text-sm text-on-surface-variant leading-relaxed mb-6 flex-1">
                        {item.summary}
                      </p>

                      <div className="pt-4 border-t border-outline-variant/40 flex items-center justify-between text-sm font-semibold text-primary">
                        <span>{item.cta}</span>
                        <ArrowRight className="w-4 h-4 text-[#9e781f] transition-transform duration-200 group-hover:translate-x-1" />
                      </div>
                    </div>
                  </motion.article>
                </StaggerItem>
              );
            })}
          </StaggerGroup>
        </div>
      </section>

      {/* =====================================================================
       * 3. CONCISE BRIDAL PREVIEW SPOTLIGHT (DEEP EMERALD)
       * ===================================================================== */}
      <section className="w-full bg-[#003b35] text-[#f8f5ec] py-20 lg:py-24 border-b border-[#d6ad45]/25">
        <div className="max-w-[1440px] mx-auto px-5 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <EditorialReveal className="lg:col-span-6 order-2 lg:order-1">
              <p className="text-xs uppercase tracking-[0.16em] text-[#d6ad45] font-semibold mb-3">
                {summary.bridalPreviewKicker}
              </p>
              <h2 className="font-serif-display text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold text-white text-balance leading-[1.14] mb-5">
                {summary.bridalPreviewTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#f8f5ec]/85 leading-relaxed max-w-xl mb-8">
                {summary.bridalPreviewBody}
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.18, ease: LUXURY_EASE }}
                  onClick={() => onNavigate('bridal')}
                  className="min-h-[48px] px-7 py-3 rounded-full bg-[#d6ad45] hover:bg-[#c59b34] text-[#003b35] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>{summary.bridalPreviewCta}</span>
                  <ArrowRight className="w-4 h-4" />
                </motion.button>

                <button
                  type="button"
                  onClick={() => onOpenBooking('hd-bridal')}
                  className="min-h-[48px] px-6 py-3 rounded-full border border-[#b7c7b5]/45 hover:border-[#d6ad45] text-[#f8f5ec] hover:text-[#d6ad45] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>{summary.bridalPreviewSecondary}</span>
                </button>
              </div>
            </EditorialReveal>

            <EditorialReveal delay={0.1} className="lg:col-span-6 order-1 lg:order-2">
              <div className="grid grid-cols-2 gap-4 sm:gap-5">
                <div className="rounded-2xl overflow-hidden border border-[#d6ad45]/30 aspect-[4/5] bg-[#002b26] group">
                  <ResilientImage
                    src="/src/assets/images/bridal_gold_silk_saree_1796104924799.jpg"
                    alt="Traditional South Indian bridal artistry"
                    fallbackTitle="Muhurtham Bridal"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="rounded-2xl overflow-hidden border border-[#d6ad45]/30 aspect-[4/5] bg-[#002b26] mt-6 sm:mt-10 group">
                  <ResilientImage
                    src="/src/assets/images/bridal_pastel_christian_1796104925420.jpg"
                    alt="Contemporary pastel reception bridal look"
                    fallbackTitle="Reception Glam"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                </div>
              </div>
            </EditorialReveal>
          </div>
        </div>
      </section>

      {/* =====================================================================
       * 4. FINAL BOOKING CTA STRIP (WARM IVORY EDITORIAL CLOSING)
       * ===================================================================== */}
      <section className="w-full bg-surface py-20 lg:py-24">
        <div className="max-w-[1120px] mx-auto px-5 lg:px-12">
          <EditorialReveal>
            <div className="rounded-3xl bg-surface-container-lowest border border-outline-variant/60 px-6 py-12 sm:px-12 sm:py-16 text-center">
              <p className="text-xs uppercase tracking-[0.16em] text-tertiary font-semibold mb-3">
                {summary.finalCtaKicker}
              </p>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-on-surface text-balance mb-4 max-w-2xl mx-auto">
                {summary.finalCtaTitle}
              </h2>
              <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed max-w-xl mx-auto mb-9">
                {summary.finalCtaSubtitle}
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.18, ease: LUXURY_EASE }}
                  onClick={() => onOpenBooking('hd-bridal')}
                  className="w-full sm:w-auto min-h-[50px] px-8 py-3.5 rounded-full bg-[#d6ad45] hover:bg-[#c59b34] text-[#003b35] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <CalendarCheck className="w-4 h-4" />
                  <span>{copy.hero.primaryCta}</span>
                </motion.button>

                <button
                  type="button"
                  onClick={() => onNavigate('gallery')}
                  className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-full border border-primary/30 hover:border-primary text-primary text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Images className="w-4 h-4" />
                  <span>{summary.finalCtaGallery}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-full text-on-surface-variant hover:text-primary text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <MapPin className="w-4 h-4 text-tertiary" />
                  <span>{summary.finalCtaContact}</span>
                </button>
              </div>
            </div>
          </EditorialReveal>
        </div>
      </section>
    </div>
  );
};
