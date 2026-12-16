import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Play,
  Star,
  X,
} from 'lucide-react';
import type { AppRoute } from '../../data/blushData';
import {
  HOME_IMAGES,
  type HomeJournalArticle,
  type ReineHomeCopy,
} from '../../data/reineHomeData';
import { getActivePrimaryOffer, useStudioSettings } from '../../lib/studioSettings';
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

interface HomeLowerSectionsProps {
  content: ReineHomeCopy;
  onNavigate: (route: AppRoute) => void;
  onOpenBooking: (preselectedService?: string) => void;
}

export const HomeLowerSections: React.FC<HomeLowerSectionsProps> = ({
  content,
  onNavigate,
  onOpenBooking,
}) => {
  const studioSettings = useStudioSettings();
  const activeOffer = getActivePrimaryOffer(studioSettings);
  const [reviewPage, setReviewPage] = useState<number>(0);
  const [activeArticle, setActiveArticle] = useState<HomeJournalArticle | null>(null);
  const [vipInput, setVipInput] = useState<string>('');
  const [vipError, setVipError] = useState<string>('');
  const [vipSubmitted, setVipSubmitted] = useState<boolean>(false);

  const reviewPagesCount = Math.ceil(content.reviews.items.length / 3);
  const visibleReviews = content.reviews.items.slice(reviewPage * 3, reviewPage * 3 + 3);

  useEffect(() => {
    if (!activeArticle) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveArticle(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeArticle]);

  const handleVipSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = vipInput.trim();
    const digits = cleaned.replace(/\D/g, '');
    const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned);
    const isValidPhone = digits.length >= 10 && digits.length <= 13;

    if (!isValidEmail && !isValidPhone) {
      setVipError(content.vipBanner.errorInvalid);
      return;
    }

    setVipError('');
    setVipSubmitted(true);
  };

  return (
    <>
      {/* =====================================================================
       * 9. FIVE STUDIO SPECIALISATION SEALS STRIP (REINE PAGE 4)
       * ===================================================================== */}
      <section className="w-full porcelain-canvas py-12 sm:py-16 border-y border-outline-variant/45">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-8 lg:px-10">
          <StaggerGroup
            staggerDelay={0.055}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 sm:gap-8 items-center text-center"
          >
            {content.seals.map((seal) => (
              <StaggerItem
                key={seal.main}
                className="flex flex-col items-center justify-center py-2 opacity-80 hover:opacity-100 transition-opacity"
              >
                <span className="text-[9px] sm:text-[10px] uppercase tracking-[0.26em] text-on-surface-variant font-medium">
                  {seal.top}
                </span>
                <span className="font-editorial text-2xl sm:text-[1.7rem] italic font-medium text-primary leading-tight my-1">
                  {seal.main}
                </span>
                <span className="text-[9px] uppercase tracking-[0.22em] text-tertiary font-semibold">
                  {seal.bottom}
                </span>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      {/* =====================================================================
       * 10. ASYMMETRIC 6-PHOTO FIGMA MASONRY COLLAGE ("REDEFINE YOUR BEAUTY" — PAGE 4)
       * ===================================================================== */}
      <section className="w-full porcelain-canvas py-20 sm:py-24 lg:py-32 overflow-hidden">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 lg:px-10">
          <EditorialReveal className="text-center max-w-2xl mx-auto mb-14 sm:mb-16">
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-tertiary font-semibold mb-3">
              {content.collage.kicker}
            </p>
            <h2 className="font-editorial text-[clamp(2.1rem,4.5vw,3.4rem)] leading-[1.1] font-medium text-on-surface text-balance">
              {content.collage.title}
            </h2>
          </EditorialReveal>

          {/* 12-Column Staggered Editorial Collage matching REINE Page 4 */}
          <div className="grid grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5 lg:gap-6 items-start mb-14">
            {/* Far Left Offset Accent */}
            <div className="col-span-1 lg:col-span-2 lg:mt-20">
              <ParallaxMediaFrame offset={16}>
                <EditorialImageReveal className="group relative aspect-[3/4] overflow-hidden bg-surface-container cursor-pointer">
                  <button
                    type="button"
                    onClick={() => onNavigate('gallery')}
                    className="w-full h-full block text-left cursor-pointer"
                    aria-label={content.collage.captions[0]}
                  >
                    <ResilientImage
                      src={HOME_IMAGES.heroBackdrop}
                      alt={content.collage.captions[0]}
                      fallbackTitle={content.collage.captions[0]}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#00221e]/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-3">
                      <span className="text-[11px] font-medium text-white tracking-wide">
                        {content.collage.captions[0]}
                      </span>
                    </div>
                  </button>
                </EditorialImageReveal>
              </ParallaxMediaFrame>
            </div>

            {/* Center-Left Monumental Tall Portrait */}
            <div className="col-span-1 lg:col-span-4">
              <ParallaxMediaFrame offset={-12}>
                <EditorialImageReveal
                  delay={0.05}
                  className="group relative aspect-[3/4] lg:aspect-[4/5.4] overflow-hidden bg-surface-container shadow-[0_24px_54px_-28px_rgba(0,40,35,0.28)]"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate('gallery')}
                    className="w-full h-full block text-left cursor-pointer"
                    aria-label={content.collage.captions[1]}
                  >
                    <ResilientImage
                      src={HOME_IMAGES.bridalGold}
                      alt={content.collage.captions[1]}
                      fallbackTitle={content.collage.captions[1]}
                      className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#00221e]/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-5">
                      <span className="text-xs font-medium text-white tracking-wide">
                        {content.collage.captions[1]}
                      </span>
                    </div>
                  </button>
                </EditorialImageReveal>
              </ParallaxMediaFrame>
            </div>

            {/* Center-Right Stacked Pair */}
            <div className="col-span-2 lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-4 sm:gap-5 lg:gap-6 lg:mt-6">
              <ParallaxMediaFrame offset={12}>
                <EditorialImageReveal
                  delay={0.09}
                  className="group relative aspect-[4/3] overflow-hidden bg-surface-container"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate('gallery')}
                    className="w-full h-full block text-left cursor-pointer"
                    aria-label={content.collage.captions[2]}
                  >
                    <ResilientImage
                      src={HOME_IMAGES.hydraSpa}
                      alt={content.collage.captions[2]}
                      fallbackTitle={content.collage.captions[2]}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#00221e]/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
                      <span className="text-xs font-medium text-white tracking-wide">
                        {content.collage.captions[2]}
                      </span>
                    </div>
                  </button>
                </EditorialImageReveal>
              </ParallaxMediaFrame>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                <ParallaxMediaFrame offset={-10}>
                  <EditorialImageReveal
                    delay={0.13}
                    className="group relative aspect-square overflow-hidden bg-surface-container"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate('gallery')}
                      className="w-full h-full block text-left cursor-pointer"
                      aria-label={content.collage.captions[3]}
                    >
                      <ResilientImage
                        src={HOME_IMAGES.pastelBridal}
                        alt={content.collage.captions[3]}
                        fallbackTitle={content.collage.captions[3]}
                        className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                      />
                    </button>
                  </EditorialImageReveal>
                </ParallaxMediaFrame>

                <ParallaxMediaFrame offset={14}>
                  <EditorialImageReveal
                    delay={0.16}
                    className="group relative aspect-square overflow-hidden bg-surface-container"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate('gallery')}
                      className="w-full h-full block text-left cursor-pointer"
                      aria-label={content.collage.captions[4]}
                    >
                      <ResilientImage
                        src={HOME_IMAGES.floralBun}
                        alt={content.collage.captions[4]}
                        fallbackTitle={content.collage.captions[4]}
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                      />
                    </button>
                  </EditorialImageReveal>
                </ParallaxMediaFrame>
              </div>
            </div>

            {/* Far Right Offset Accent */}
            <div className="hidden lg:block lg:col-span-2 lg:mt-14">
              <ParallaxMediaFrame offset={-16}>
                <EditorialImageReveal
                  delay={0.18}
                  className="group relative aspect-[3/4.2] overflow-hidden bg-surface-container"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate('gallery')}
                    className="w-full h-full block text-left cursor-pointer"
                    aria-label={content.collage.captions[5]}
                  >
                    <ResilientImage
                      src={HOME_IMAGES.academyStudio}
                      alt={content.collage.captions[5]}
                      fallbackTitle={content.collage.captions[5]}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#00221e]/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-3">
                      <span className="text-[11px] font-medium text-white tracking-wide">
                        {content.collage.captions[5]}
                      </span>
                    </div>
                  </button>
                </EditorialImageReveal>
              </ParallaxMediaFrame>
            </div>
          </div>

          <EditorialReveal className="flex justify-center">
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.18, ease: LUXURY_EASE }}
              onClick={() => onNavigate('gallery')}
              className="editorial-btn-outline min-h-[50px] px-10 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2.5 whitespace-nowrap cursor-pointer"
            >
              <span>{content.collage.cta}</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </EditorialReveal>
        </div>
      </section>

      {/* =====================================================================
       * 11. FULL-WIDTH SEASONAL BRIDAL OFFER BANNER (REINE PAGE 4–5)
       * ===================================================================== */}
      <section className="relative w-full py-24 sm:py-32 lg:py-36 overflow-hidden bg-[#002823] text-white">
        <div className="absolute inset-0">
          <ParallaxMediaFrame offset={24} className="w-full h-[120%] -mt-[5%]">
            <ResilientImage
              src={HOME_IMAGES.bridalGold}
              alt="BE BLUSH Ambur bridal and festive beauty offer backdrop"
              fallbackTitle="BE BLUSH Bridal Offers"
              className="w-full h-full object-cover object-center"
            />
          </ParallaxMediaFrame>
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[#00211d]/76 backdrop-blur-[1px] pointer-events-none"
        />

        <div className="relative z-10 max-w-[920px] mx-auto px-5 sm:px-8 text-center">
          <EditorialReveal>
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.24em] text-[#e6c770] font-semibold mb-4">
              {activeOffer ? activeOffer.kickerEn || content.offerBanner.kicker : content.offerBanner.kicker}
            </p>
            <h2 className="font-editorial text-[clamp(2.3rem,5.4vw,4.15rem)] leading-[1.06] font-medium text-white text-balance mb-3">
              {activeOffer ? activeOffer.titleEn || content.offerBanner.title : content.offerBanner.title}
            </h2>
            <p className="font-editorial italic text-2xl sm:text-3xl text-[#f7eccd] mb-5">
              {activeOffer ? activeOffer.highlightEn || content.offerBanner.highlight : content.offerBanner.highlight}
            </p>
            <p className="text-sm sm:text-base text-[#f8f5ec]/85 leading-relaxed max-w-xl mx-auto mb-9">
              {activeOffer ? activeOffer.subtitleEn || content.offerBanner.subtitle : content.offerBanner.subtitle}
            </p>
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.18, ease: LUXURY_EASE }}
              onClick={() => onOpenBooking(activeOffer?.bookingServiceId || 'hd-bridal')}
              className="editorial-btn-outline-light min-h-[50px] px-10 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2.5 whitespace-nowrap cursor-pointer"
            >
              <span>{activeOffer ? activeOffer.ctaEn || content.offerBanner.cta : content.offerBanner.cta}</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </EditorialReveal>
        </div>
      </section>

      {/* =====================================================================
       * 12. INTERACTIVE 3-COLUMN TESTIMONIALS CAROUSEL (REINE PAGE 5)
       * ===================================================================== */}
      <section className="w-full porcelain-canvas py-20 sm:py-24 lg:py-32">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-8 lg:px-10">
          <EditorialReveal className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-tertiary font-semibold mb-3">
              {content.reviews.kicker}
            </p>
            <h2 className="font-editorial text-[clamp(2rem,4.2vw,3.25rem)] leading-[1.1] font-medium text-on-surface text-balance">
              {content.reviews.title}
            </h2>
          </EditorialReveal>

          <AnimatePresence mode="wait">
            <motion.div
              key={reviewPage}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.36, ease: LUXURY_EASE }}
              className="grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-9"
            >
              {visibleReviews.map((review) => (
                <article
                  key={review.id}
                  className="bg-white border border-outline-variant/45 p-7 sm:p-8 flex flex-col justify-between shadow-[0_14px_34px_-24px_rgba(0,40,35,0.16)]"
                >
                  <div>
                    <div
                      className="flex items-center gap-1 text-[#d6ad45] mb-5"
                      aria-label="5 out of 5 stars"
                    >
                      {Array.from({ length: 5 }).map((_, starIdx) => (
                        <Star
                          key={starIdx}
                          className="w-3.5 h-3.5 fill-[#d6ad45] text-[#d6ad45]"
                        />
                      ))}
                    </div>
                    <p className="text-sm sm:text-[15px] text-on-surface-variant leading-[1.8] mb-7">
                      “{review.quote}”
                    </p>
                  </div>

                  <div className="pt-4 border-t border-outline-variant/45">
                    <p className="font-editorial text-lg font-semibold text-on-surface">
                      {review.name}
                    </p>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      {review.service} · {review.location}
                    </p>
                  </div>
                </article>
              ))}
            </motion.div>
          </AnimatePresence>

          {/* Interactive Carousel Pagination Controls */}
          <div className="mt-10 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() =>
                setReviewPage((prev) => (prev - 1 + reviewPagesCount) % reviewPagesCount)
              }
              aria-label="Previous testimonials"
              className="w-10 h-10 border border-outline-variant/70 hover:border-primary text-primary flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5">
              {Array.from({ length: reviewPagesCount }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setReviewPage(idx)}
                  aria-label={`View testimonials page ${idx + 1}`}
                  aria-current={reviewPage === idx ? 'true' : undefined}
                  className={`h-2 transition-all duration-300 cursor-pointer ${
                    reviewPage === idx
                      ? 'w-7 bg-primary'
                      : 'w-2 bg-outline-variant hover:bg-primary/50'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setReviewPage((prev) => (prev + 1) % reviewPagesCount)}
              aria-label="Next testimonials"
              className="w-10 h-10 border border-outline-variant/70 hover:border-primary text-primary flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* =====================================================================
       * 13. REVERSED OVERLAPPING WHITE CARD ("YOU ARE BEAUTIFUL" — REINE PAGE 5)
       * ===================================================================== */}
      <section className="w-full porcelain-canvas pb-20 sm:pb-24 lg:pb-32">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="relative grid grid-cols-1 lg:grid-cols-12 items-center">
            {/* Pure White Elevated Editorial Panel Left */}
            <EditorialReveal className="relative z-20 lg:col-span-7 order-2 lg:order-1 bg-white shadow-[0_24px_64px_-28px_rgba(0,40,35,0.16)] border border-outline-variant/35 px-6 py-10 sm:px-11 sm:py-14 lg:pl-14 lg:pr-20 lg:py-16 -mt-6 mx-3 sm:mx-6 lg:mt-0 lg:mx-0">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-tertiary font-semibold mb-3.5">
                {content.academyOverlap.kicker}
              </p>
              <h2 className="font-editorial text-[clamp(1.85rem,3.6vw,2.75rem)] leading-[1.15] font-medium text-on-surface text-balance mb-6">
                {content.academyOverlap.title}
              </h2>
              <GoldHairlineRule className="w-20 mb-6" />

              <ul className="space-y-4 mb-9">
                {content.academyOverlap.points.map((point, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 text-sm sm:text-[15px] text-on-surface-variant leading-relaxed"
                  >
                    <span className="mt-2 w-1.5 h-1.5 bg-[#d6ad45] shrink-0" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-3.5">
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.18, ease: LUXURY_EASE }}
                  onClick={() => onNavigate('academy')}
                  className="editorial-btn-outline min-h-[48px] px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <span>{content.academyOverlap.primaryCta}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.18, ease: LUXURY_EASE }}
                  onClick={() => onNavigate('services')}
                  className="min-h-[48px] px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-primary hover:text-tertiary transition-colors whitespace-nowrap cursor-pointer"
                >
                  {content.academyOverlap.secondaryCta}
                </motion.button>
              </div>
            </EditorialReveal>

            {/* Protruding Right Portrait */}
            <div className="lg:col-span-5 order-1 lg:order-2 relative z-10 lg:-ml-12">
              <ParallaxMediaFrame offset={-12}>
                <EditorialImageReveal className="aspect-[4/5] w-full overflow-hidden bg-surface-container shadow-[0_26px_55px_-28px_rgba(0,40,35,0.34)]">
                  <ResilientImage
                    src={HOME_IMAGES.academyStudio}
                    alt="BE BLUSH Pro Beauty Academy live bridal training studio in Ambur"
                    fallbackTitle="BE BLUSH Academy"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out hover:scale-[1.03]"
                  />
                </EditorialImageReveal>
              </ParallaxMediaFrame>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
       * 14. DUAL FLAGSHIP SPACES ("WELCOME TO BE BLUSH" — REINE PAGE 6)
       * ===================================================================== */}
      <section className="w-full bg-white py-20 sm:py-24 lg:py-28 border-y border-outline-variant/45">
        <div className="max-w-[1160px] mx-auto px-5 sm:px-8 lg:px-10">
          <EditorialReveal className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-tertiary font-semibold mb-3">
              {content.spaces.kicker}
            </p>
            <h2 className="font-editorial text-[clamp(2rem,4.2vw,3.25rem)] leading-[1.1] font-medium text-on-surface text-balance">
              {content.spaces.title}
            </h2>
          </EditorialReveal>

          <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
            {content.spaces.cards.map((card) => (
              <StaggerItem key={card.id}>
                <article className="group flex flex-col items-center text-center">
                  <EditorialImageReveal className="w-full aspect-[4/3] overflow-hidden bg-surface-container mb-7">
                    <ResilientImage
                      src={card.image}
                      alt={card.imageAlt}
                      fallbackTitle={card.title}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                  </EditorialImageReveal>
                  <h3 className="font-editorial text-2xl sm:text-[1.75rem] font-semibold text-on-surface mb-2">
                    {card.title}
                  </h3>
                  <p className="text-sm font-medium text-primary mb-1">{card.address}</p>
                  <p className="text-xs sm:text-sm text-on-surface-variant max-w-md mb-5">
                    {card.subline}
                  </p>
                  <div className="flex items-center justify-center gap-4 text-xs font-semibold uppercase tracking-[0.16em]">
                    <button
                      type="button"
                      onClick={() => onNavigate(card.primaryRoute)}
                      className="text-primary hover:text-tertiary underline underline-offset-4 transition-colors cursor-pointer"
                    >
                      {card.primaryLabel}
                    </button>
                    <span className="text-outline-variant" aria-hidden="true">
                      |
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        card.secondaryAction === 'booking'
                          ? onOpenBooking()
                          : onNavigate('contact')
                      }
                      className="text-primary hover:text-tertiary underline underline-offset-4 transition-colors cursor-pointer"
                    >
                      {card.secondaryLabel}
                    </button>
                  </div>
                </article>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      {/* =====================================================================
       * 15. 3-CARD BEAUTY JOURNAL & TAMIL NADU CARE GUIDES (REINE PAGE 6)
       * ===================================================================== */}
      <section className="w-full porcelain-canvas py-20 sm:py-24 lg:py-32">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-8 lg:px-10">
          <EditorialReveal className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-tertiary font-semibold mb-3">
              {content.journal.kicker}
            </p>
            <h2 className="font-editorial text-[clamp(2rem,4.2vw,3.25rem)] leading-[1.1] font-medium text-on-surface text-balance">
              {content.journal.title}
            </h2>
          </EditorialReveal>

          <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-8">
            {content.journal.articles.map((article) => (
              <StaggerItem key={article.id}>
                <motion.article
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.24, ease: LUXURY_EASE }}
                  onClick={() => setActiveArticle(article)}
                  className="group h-full bg-white border border-outline-variant/45 flex flex-col cursor-pointer luxury-card-surface"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-surface-container">
                    <ResilientImage
                      src={article.image}
                      alt={article.imageAlt}
                      fallbackTitle={article.title}
                      className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.045]"
                    />
                  </div>
                  <div className="p-6 sm:p-7 flex flex-col flex-1">
                    <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-tertiary font-semibold mb-3">
                      <span>{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-on-surface-variant">{article.dateLabel}</span>
                    </div>
                    <h3 className="font-editorial text-xl sm:text-[1.45rem] leading-[1.22] font-semibold text-on-surface group-hover:text-primary transition-colors mb-3">
                      {article.title}
                    </h3>
                    <p className="text-sm text-on-surface-variant leading-relaxed mb-6 flex-1">
                      {article.excerpt}
                    </p>
                    <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary group-hover:text-tertiary transition-colors">
                      <span>{content.journal.readMore}</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                    </span>
                  </div>
                </motion.article>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      {/* =====================================================================
       * 16. DARK ATMOSPHERIC VIP WHATSAPP / OFFERS BANNER (REINE PAGE 7)
       * ===================================================================== */}
      <section className="w-full porcelain-canvas pb-20 sm:pb-24">
        <div className="max-w-[1160px] mx-auto px-5 sm:px-8 lg:px-10">
          <EditorialReveal>
            <div className="relative overflow-hidden bg-[#002823] text-white px-6 py-14 sm:px-12 sm:py-16 lg:py-20 text-center shadow-[0_28px_60px_-30px_rgba(0,24,20,0.5)]">
              <div className="absolute inset-0 opacity-30">
                <ResilientImage
                  src={HOME_IMAGES.floralBun}
                  alt="BE BLUSH VIP glow alerts backdrop"
                  fallbackTitle="BE BLUSH Glow List"
                  className="w-full h-full object-cover"
                />
              </div>
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-b from-[#00221e]/85 via-[#002d28]/82 to-[#001d19]/92 pointer-events-none"
              />

              <div className="relative z-10 max-w-xl mx-auto">
                <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#e6c770] font-semibold mb-3">
                  {content.vipBanner.kicker}
                </p>
                <h2 className="font-editorial text-[clamp(2rem,4vw,3.1rem)] leading-[1.1] font-medium text-white mb-3">
                  {content.vipBanner.title}
                </h2>
                <p className="text-sm sm:text-[15px] text-[#f8f5ec]/82 leading-relaxed mb-8">
                  {content.vipBanner.subtitle}
                </p>

                {vipSubmitted ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: LUXURY_EASE }}
                    className="bg-white/10 border border-[#d6ad45]/45 p-6 text-center"
                  >
                    <div className="w-10 h-10 mx-auto mb-3 rounded-full bg-[#d6ad45] text-[#002b26] flex items-center justify-center">
                      <Check className="w-5 h-5" />
                    </div>
                    <p className="font-editorial text-2xl font-medium text-white mb-1.5">
                      {content.vipBanner.successTitle}
                    </p>
                    <p className="text-xs sm:text-sm text-[#f8f5ec]/85 mb-5">
                      {content.vipBanner.successBody}
                    </p>
                    <a
                      href={`https://wa.me/${studioSettings.whatsappNumber}?text=${encodeURIComponent(
                        `Hi BE BLUSH Ambur, please add me (${vipInput.trim()}) to seasonal glow & bridal offers.`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="editorial-btn-outline-light inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em]"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>{content.vipBanner.whatsappCta}</span>
                    </a>
                  </motion.div>
                ) : (
                  <form onSubmit={handleVipSubmit} noValidate className="max-w-lg mx-auto">
                    <div className="flex flex-col sm:flex-row items-stretch gap-3">
                      <input
                        type="text"
                        value={vipInput}
                        onChange={(e) => {
                          setVipInput(e.target.value);
                          if (vipError) setVipError('');
                        }}
                        placeholder={content.vipBanner.placeholder}
                        aria-label={content.vipBanner.placeholder}
                        className="flex-1 min-h-[50px] px-4 py-3 bg-white/10 border border-white/30 focus:border-[#d6ad45] text-sm text-white placeholder:text-white/60 outline-none transition-colors"
                      />
                      <motion.button
                        type="submit"
                        whileTap={{ scale: 0.98 }}
                        className="luxury-gold-cta min-h-[50px] px-7 py-3 bg-[#d6ad45] hover:bg-[#c59b34] text-[#002b26] text-xs font-semibold uppercase tracking-[0.16em] whitespace-nowrap cursor-pointer"
                      >
                        <span>{content.vipBanner.cta}</span>
                      </motion.button>
                    </div>
                    {vipError ? (
                      <p role="alert" className="mt-2.5 text-xs text-[#ffd0d0] text-left">
                        {vipError}
                      </p>
                    ) : (
                      <p className="mt-3 text-[11px] text-[#f8f5ec]/65">
                        {content.vipBanner.privacyNote}
                      </p>
                    )}
                  </form>
                )}
              </div>
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* =====================================================================
       * 17. FOLLOW @BEBLUSH_AMBUR 6-TILE SQUARE MOSAIC (REINE PAGE 7)
       * ===================================================================== */}
      <section className="w-full bg-white py-16 sm:py-20 border-t border-outline-variant/45">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 lg:px-10">
          <EditorialReveal className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-10">
            <div className="text-center sm:text-left">
              <p className="text-[11px] uppercase tracking-[0.22em] text-tertiary font-semibold mb-1">
                {content.instagram.kicker}
              </p>
              <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-on-surface">
                Follow:{' '}
                <a
                  href={studioSettings.instagramUrl || 'https://www.instagram.com/beblush_ambur/'}
                  target="_blank"
                  rel="noreferrer"
                  className="italic text-primary hover:text-tertiary underline-offset-4 hover:underline transition-colors"
                >
                  {studioSettings.instagramHandle || content.instagram.handle}
                </a>
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('gallery')}
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary hover:text-tertiary transition-colors cursor-pointer group"
            >
              <span>{content.instagram.viewGallery}</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </EditorialReveal>

          <StaggerGroup
            staggerDelay={0.045}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4"
          >
            {content.instagram.tiles.map((tile) => (
              <StaggerItem key={tile.id}>
                <button
                  type="button"
                  onClick={() => onNavigate('gallery')}
                  className="group relative w-full aspect-square overflow-hidden bg-surface-container block cursor-pointer"
                  aria-label={tile.label}
                >
                  <ResilientImage
                    src={tile.image}
                    alt={tile.alt}
                    fallbackTitle={tile.label}
                    className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                  />
                  <div className="absolute inset-0 bg-[#002420]/0 group-hover:bg-[#002420]/45 transition-colors duration-300 flex items-end p-3">
                    <span className="text-[11px] font-medium text-white opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300">
                      {tile.label}
                    </span>
                  </div>
                  {tile.isReel && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center pointer-events-none"
                    >
                      <span className="w-10 h-10 rounded-full bg-white/85 text-primary flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-300">
                        <Play className="w-4 h-4 fill-primary ml-0.5" />
                      </span>
                    </span>
                  )}
                </button>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      {/* =====================================================================
       * BEAUTY JOURNAL ARTICLE READER MODAL (ESCAPE-DISMISSIBLE)
       * ===================================================================== */}
      <AnimatePresence>
        {activeArticle && (
          <motion.div
            key={activeArticle.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setActiveArticle(null)}
            role="dialog"
            aria-modal="true"
            aria-label={activeArticle.title}
            className="fixed inset-0 z-50 bg-[#001a17]/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{ duration: 0.28, ease: LUXURY_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white text-on-surface max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-[#d6ad45]/30"
            >
              <div className="relative aspect-[16/8] overflow-hidden bg-surface-container">
                <ResilientImage
                  src={activeArticle.image}
                  alt={activeArticle.imageAlt}
                  fallbackTitle={activeArticle.title}
                  className="w-full h-full object-cover object-top"
                />
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  aria-label={content.journal.closeLabel}
                  className="absolute top-4 right-4 w-10 h-10 bg-[#002823]/80 hover:bg-[#002823] text-white flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 sm:p-9">
                <p className="text-[11px] uppercase tracking-[0.18em] text-tertiary font-semibold mb-2">
                  {activeArticle.category} · {activeArticle.dateLabel}
                </p>
                <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-on-surface leading-tight mb-5">
                  {activeArticle.title}
                </h3>

                <div className="space-y-4 text-sm sm:text-[15px] text-on-surface-variant leading-relaxed mb-6">
                  {activeArticle.bodyParagraphs.map((paragraph, pIdx) => (
                    <p key={pIdx}>{paragraph}</p>
                  ))}
                </div>

                <div className="bg-surface p-5 border border-outline-variant/50 mb-7">
                  <ul className="space-y-2.5 text-sm text-on-surface">
                    {activeArticle.takeaways.map((tip, tIdx) => (
                      <li key={tIdx} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveArticle(null)}
                    className="min-h-[44px] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-on-surface-variant hover:text-primary cursor-pointer"
                  >
                    {content.journal.closeLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const svc = activeArticle.bookingServiceId;
                      setActiveArticle(null);
                      onOpenBooking(svc);
                    }}
                    className="editorial-btn-solid min-h-[46px] px-7 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>{content.journal.bookRitualLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
