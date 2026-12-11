import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Clock, MessageCircle, PhoneCall } from 'lucide-react';
import type { PortalLanguage } from '../../onboarding/types';
import { SITE_COPY } from '../../data/siteI18n';
import { HOME_IMAGES } from '../../data/reineHomeData';
import { ResilientImage } from '../ResilientImage';
import {
  EditorialImageReveal,
  EditorialReveal,
  EditorialSubPageHero,
  GoldHairlineRule,
  LUXURY_EASE,
  LUXURY_SPRING,
  ParallaxMediaFrame,
  StaggerGroup,
  StaggerItem,
} from '../EditorialMotion';

interface BridalPageProps {
  lang: PortalLanguage;
  onBackHome: () => void;
  onOpenBooking: (preselectedService?: string) => void;
  onOpenServices: () => void;
}

const BRIDAL_PACKAGES = [
  {
    id: 'classic-bridal',
    name: 'Classic Makeup',
    price: '₹5,000',
    duration: 'Service length 2 hrs',
    note: 'Clean, radiant engagement & pre-wedding finish',
    inquiryValue: 'hd-bridal',
  },
  {
    id: 'hd-bridal',
    name: 'HD Bridal Makeup',
    price: '₹10,000',
    duration: 'Service length 3 hrs',
    note: 'Camera-ready high-definition Muhurtham complexion',
    inquiryValue: 'hd-bridal',
  },
  {
    id: 'goddess-bridal',
    name: 'Goddess / Glassy Bridal',
    price: '₹15,000',
    duration: 'Service length 3 hrs',
    note: 'Sculpted luminous bridal radiance with refined eye artistry',
    inquiryValue: 'hd-bridal',
  },
  {
    id: 'signature-bridal',
    name: 'Signature Bridal Makeup',
    price: '₹18,000',
    duration: 'Service length 3 hrs',
    note: 'Customised South Indian bridal styling & undertone balance',
    inquiryValue: 'hd-bridal',
  },
  {
    id: 'dewy-bridal',
    name: 'Dewy Finish Bridal Makeup',
    price: '₹25,000',
    duration: 'Service length 3.5 hrs',
    note: 'Hydrated glass-skin bridal glow for reception & Muhurtham',
    inquiryValue: 'hd-bridal',
  },
  {
    id: 'airbrush-bridal',
    name: 'Airbrush Bridal Makeup',
    price: '₹30,000',
    duration: 'Service length 3.5 hrs',
    note: 'Featherlight, 14-hour sweat-resistant airbrush luxury finish',
    inquiryValue: 'hd-bridal',
  },
];

const BRIDAL_ADDONS = [
  {
    id: 'addon-draping',
    name: 'Kanchipuram Silk Saree Draping',
    price: '₹500',
    duration: '30 mins · Crisp shoulder pinning',
  },
  {
    id: 'addon-prepleat',
    name: 'Saree Pre-Pleating & Steam Box-Fold',
    price: '₹600',
    duration: '45 mins · Drop off 2 days prior',
  },
  {
    id: 'addon-hairdo-simple',
    name: 'Bridal Hair Do (Classic / Jada)',
    price: '₹1,500',
    duration: '60 mins · Fresh flower anchoring',
  },
  {
    id: 'addon-hairdo-adv',
    name: 'Advanced Reception Floral Bun',
    price: '₹2,500',
    duration: '90 mins · Humidity-resistant hold',
  },
];

const BRIDAL_TRANSFORMATIONS = [
  {
    id: 'bt-1',
    title: 'Muhurtham Silk Saree & Temple Jewellery',
    prepImage: HOME_IMAGES.hydraSpa,
    afterImage: HOME_IMAGES.bridalGold,
    prepSummary:
      'Hydrating skin preparation, undertone matching & steam-pressed Kanchipuram saree pre-pleating.',
    afterSummary:
      'Luminous HD bridal complexion, balanced temple jewellery placement & fresh jasmine hair setting.',
  },
  {
    id: 'bt-2',
    title: 'Contemporary Reception Glam & Floral Bun',
    prepImage: HOME_IMAGES.floralBun,
    afterImage: HOME_IMAGES.pastelBridal,
    prepSummary:
      'Structured low bun anchoring, fresh pastel flower weaving & soft eye contouring.',
    afterSummary:
      'Flash-ready pastel reception look with featherlight airbrush complexion glow.',
  },
];

export const BridalPage: React.FC<BridalPageProps> = ({
  lang,
  onBackHome,
  onOpenBooking,
  onOpenServices,
}) => {
  const copy = SITE_COPY[lang];
  const [transformationStage, setTransformationStage] = useState<'before' | 'after'>('after');

  return (
    <div className="w-full porcelain-canvas min-h-screen">
      <EditorialSubPageHero
        kicker={copy.bridal.kicker}
        title={copy.bridal.title}
        subtitle={copy.bridal.subtitle}
        imageSrc={HOME_IMAGES.bridalGold}
        imageAlt="South Indian Muhurtham bride in Kanchipuram gold silk saree styled at BE BLUSH Ambur"
        backLabel={copy.homeSummary.backToHome}
        onBackHome={onBackHome}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.18, ease: LUXURY_EASE }}
              onClick={() => onOpenBooking('hd-bridal')}
              className="editorial-btn-outline-light min-h-[48px] px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span>{copy.bridal.bookBridalCta}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </motion.button>
            <a
              href="https://wa.me/918825438080?text=Hi%20BE%20BLUSH,%20I%20would%20like%20to%20enquire%20about%20Bridal%20Makeup%20packages."
              target="_blank"
              rel="noreferrer"
              className="min-h-[48px] px-6 py-3 border border-white/35 hover:border-[#d6ad45] text-[#f8f5ec] hover:text-[#d6ad45] text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 text-[#d6ad45]" />
              <span>{copy.bridal.enquireWhatsappCta}</span>
            </a>
          </div>
        }
      />

      {/* Architectural Dotted-Leader Bridal Artistry Ledger */}
      <section className="max-w-[1220px] mx-auto px-5 sm:px-8 lg:px-10 py-20 sm:py-24 lg:py-28">
        <EditorialReveal className="text-center max-w-2xl mx-auto mb-14 sm:mb-16">
          <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-tertiary font-semibold mb-3">
            {lang === 'ta' ? 'மணப்பெண் கட்டணப் பட்டியல்' : 'Transparent Bridal Rate Ledger'}
          </p>
          <h2 className="font-editorial text-[clamp(2rem,4.2vw,3.3rem)] leading-[1.1] font-medium text-on-surface text-balance mb-4">
            {copy.bridal.packagesHeading}
          </h2>
          <p className="text-sm sm:text-[15px] text-on-surface-variant leading-relaxed">
            {lang === 'ta'
              ? 'முகூர்த்தம், நிச்சயதார்த்தம் மற்றும் மாலை வரவேற்பிற்கான அனைத்து ஒப்பனை தொகுப்புகளும் வெளிப்படையான கட்டணத்தில்.'
              : 'Every finish is tailored to Tamil Nadu climate, saree palette, and wedding photography lighting—with early-morning Muhurtham availability from 4:00 AM.'}
          </p>
        </EditorialReveal>

        <div className="bg-white border border-outline-variant/45 shadow-[0_24px_60px_-30px_rgba(0,40,35,0.14)] p-6 sm:p-10 lg:p-14">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-14 gap-y-8">
            <StaggerGroup staggerDelay={0.055} className="flex flex-col gap-6">
              {BRIDAL_PACKAGES.slice(0, 3).map((pkg) => (
                <StaggerItem key={pkg.id}>
                  <button
                    type="button"
                    onClick={() => onOpenBooking(pkg.inquiryValue)}
                    className="group w-full text-left py-1.5 cursor-pointer"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-editorial text-xl sm:text-[1.4rem] font-semibold text-on-surface group-hover:text-primary transition-colors">
                        {pkg.name}
                      </span>
                      <span aria-hidden="true" className="editorial-dotted-leader" />
                      <span className="text-base sm:text-lg font-semibold text-primary tabular-nums shrink-0">
                        {pkg.price}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 mt-1">
                      <span className="text-xs text-on-surface-variant">
                        {pkg.note} · {pkg.duration}
                      </span>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-tertiary opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0">
                        {copy.nav.bookNow} →
                      </span>
                    </div>
                  </button>
                </StaggerItem>
              ))}
            </StaggerGroup>

            <StaggerGroup staggerDelay={0.055} className="flex flex-col gap-6">
              {BRIDAL_PACKAGES.slice(3).map((pkg) => (
                <StaggerItem key={pkg.id}>
                  <button
                    type="button"
                    onClick={() => onOpenBooking(pkg.inquiryValue)}
                    className="group w-full text-left py-1.5 cursor-pointer"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-editorial text-xl sm:text-[1.4rem] font-semibold text-on-surface group-hover:text-primary transition-colors">
                        {pkg.name}
                      </span>
                      <span aria-hidden="true" className="editorial-dotted-leader" />
                      <span className="text-base sm:text-lg font-semibold text-primary tabular-nums shrink-0">
                        {pkg.price}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 mt-1">
                      <span className="text-xs text-on-surface-variant">
                        {pkg.note} · {pkg.duration}
                      </span>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-tertiary opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0">
                        {copy.nav.bookNow} →
                      </span>
                    </div>
                  </button>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </div>

          {/* Saree Draping, Pre-Pleating & Hair Add-Ons Strip */}
          <div className="mt-12 pt-9 border-t border-outline-variant/50">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-tertiary font-semibold mb-1">
                  {lang === 'ta' ? 'புடவை & முடி அலங்காரம்' : 'Saree Draping & Floral Hair Styling'}
                </p>
                <h3 className="font-editorial text-2xl font-semibold text-on-surface">
                  {lang === 'ta'
                    ? 'கூடுதல் மணப்பெண் சேவைகள்'
                    : 'Essential Bridal Styling Add-Ons'}
                </h3>
              </div>
              <button
                type="button"
                onClick={onOpenServices}
                className="text-xs font-semibold uppercase tracking-[0.16em] text-primary hover:text-tertiary inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>{copy.homeSummary.highlights[0].cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-5">
              {BRIDAL_ADDONS.map((addon) => (
                <button
                  key={addon.id}
                  type="button"
                  onClick={() => onOpenBooking('hd-bridal')}
                  className="group w-full text-left py-1 flex flex-col cursor-pointer"
                >
                  <div className="flex items-baseline justify-between gap-2 w-full">
                    <span className="text-sm sm:text-[15px] font-semibold text-on-surface group-hover:text-primary transition-colors">
                      {addon.name}
                    </span>
                    <span aria-hidden="true" className="editorial-dotted-leader" />
                    <span className="text-sm sm:text-base font-semibold text-primary tabular-nums shrink-0">
                      {addon.price}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5 w-full">
                    <span className="text-xs text-on-surface-variant">{addon.duration}</span>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-tertiary opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0">
                      {copy.nav.bookNow} →
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Prep -> Final Look Transformation Showcase */}
      <section className="w-full bg-white py-20 sm:py-24 border-y border-outline-variant/45">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <EditorialReveal>
              <p className="text-[11px] uppercase tracking-[0.22em] text-tertiary font-semibold mb-3">
                {lang === 'ta' ? 'தயாரிப்பு முதல் நிறைவு வரை' : 'Studio Transformation Craft'}
              </p>
              <h2 className="font-editorial text-[clamp(2rem,4vw,3.15rem)] leading-[1.1] font-medium text-on-surface mb-2">
                {copy.bridal.beforeAfterHeading}
              </h2>
              <p className="text-sm sm:text-[15px] text-on-surface-variant max-w-xl">
                {copy.bridal.beforeAfterSubtext}
              </p>
            </EditorialReveal>

            <div
              role="tablist"
              aria-label="Bridal transformation stage"
              className="inline-flex p-1 bg-surface border border-outline-variant/65 self-start md:self-auto"
            >
              {(['before', 'after'] as const).map((stage) => {
                const active = transformationStage === stage;
                const label =
                  stage === 'before' ? copy.bridal.beforeLabel : copy.bridal.afterLabel;
                return (
                  <button
                    key={stage}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTransformationStage(stage)}
                    className={`relative min-h-[42px] px-6 py-2 text-xs font-semibold uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                      active ? 'text-[#f8f5ec]' : 'text-on-surface-variant hover:text-primary'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="bridal-editorial-stage"
                        transition={LUXURY_SPRING}
                        className="absolute inset-0 bg-[#003b35]"
                      />
                    )}
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
            {BRIDAL_TRANSFORMATIONS.map((item) => (
              <article
                key={item.id}
                className="porcelain-canvas border border-outline-variant/45 overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-surface-container">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${item.id}-${transformationStage}`}
                      initial={{ opacity: 0.25, scale: 1.03 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0.25 }}
                      transition={{ duration: 0.34, ease: LUXURY_EASE }}
                      className="w-full h-full"
                    >
                      <ResilientImage
                        src={transformationStage === 'before' ? item.prepImage : item.afterImage}
                        alt={item.title}
                        fallbackTitle={item.title}
                        className="w-full h-full object-cover object-top"
                      />
                    </motion.div>
                  </AnimatePresence>
                  <div className="absolute inset-0 bg-gradient-to-t from-[#00211d]/75 via-transparent to-transparent pointer-events-none" />
                  <span className="absolute bottom-3.5 left-5 text-[11px] uppercase tracking-[0.2em] font-semibold text-[#e6c770]">
                    {transformationStage === 'before'
                      ? copy.bridal.beforeLabel
                      : copy.bridal.afterLabel}
                  </span>
                </div>

                <div className="p-6 sm:p-8 flex-1">
                  <h3 className="font-editorial text-2xl font-semibold text-on-surface mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    {transformationStage === 'before' ? item.prepSummary : item.afterSummary}
                  </p>
                </div>
              </article>
            ))}
          </div>

          <p className="mt-6 text-xs text-on-surface-variant">{copy.bridal.sampleNotice}</p>
        </div>
      </section>

      {/* Early-Morning Muhurtham & Pre-Bridal Assurance Split */}
      <section className="max-w-[1220px] mx-auto px-5 sm:px-8 lg:px-10 py-20 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch bg-[#002823] text-white overflow-hidden shadow-[0_28px_60px_-30px_rgba(0,22,18,0.55)]">
          <EditorialReveal className="lg:col-span-7 p-8 sm:p-12 lg:p-16 flex flex-col justify-center">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#e6c770] font-semibold mb-3.5">
              {lang === 'ta' ? 'அதிகாலை முகூர்த்த உத்தரவாதம்' : 'Early-Morning Muhurtham Promise'}
            </p>
            <h2 className="font-editorial text-[clamp(1.9rem,3.6vw,2.9rem)] leading-[1.12] font-medium text-white text-balance mb-4">
              {lang === 'ta'
                ? 'காலை 4:00 மணி முகூர்த்தம் முதல் மாலை வரவேற்பு வரை அமைதியான அலங்காரம்'
                : 'Ready by 4:00 AM Muhurtham with zero rush and full saree & jewellery support'}
            </h2>
            <GoldHairlineRule className="w-20 mb-5" />
            <p className="text-sm sm:text-[15px] text-[#f8f5ec]/82 leading-relaxed mb-8 max-w-xl">
              {lang === 'ta'
                ? 'உங்கள் திருமண தேதியை முன்பதிவு செய்தவுடன், தேவையான 3+ தொடர் மணிநேர ஸ்லாட்கள் பிரத்யேகமாக உங்களுக்கு ஒதுக்கப்படும்.'
                : 'Reserve your Muhurtham date early to lock dedicated consecutive studio hours, complimentary saree drop-off planning, and personalised pre-bridal HydraFacial timing.'}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.18, ease: LUXURY_EASE }}
                onClick={() => onOpenBooking('hd-bridal')}
                className="editorial-btn-outline-light min-h-[48px] px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2 cursor-pointer"
              >
                <Clock className="w-4 h-4" />
                <span>{copy.bridal.bookBridalCta}</span>
              </motion.button>
              <a
                href="https://wa.me/918825438080?text=Hi%20BE%20BLUSH,%20I%20would%20like%20to%20check%20Muhurtham%20Bridal%20slot%20availability."
                target="_blank"
                rel="noreferrer"
                className="min-h-[48px] px-6 py-3 border border-white/30 hover:border-[#d6ad45] text-[#f8f5ec] hover:text-[#d6ad45] text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 text-[#d6ad45]" />
                <span>{copy.nav.whatsapp}</span>
              </a>
              <a
                href="tel:+918825438080"
                className="min-h-[48px] px-5 py-3 text-[#f8f5ec]/90 hover:text-[#e6c770] text-xs font-semibold tracking-[0.06em] inline-flex items-center gap-2 transition-colors tabular-nums whitespace-nowrap"
              >
                <PhoneCall className="w-4 h-4 text-[#e6c770]" />
                <span>+91 88254 38080</span>
              </a>
            </div>
          </EditorialReveal>

          <div className="lg:col-span-5 relative min-h-[300px] overflow-hidden">
            <ParallaxMediaFrame offset={14} className="w-full h-full">
              <EditorialImageReveal className="w-full h-full">
                <ResilientImage
                  src={HOME_IMAGES.heroBackdrop}
                  alt="Muhurtham temple gold jewellery and jasmine jada styling"
                  fallbackTitle="Muhurtham Bridal"
                  className="w-full h-full object-cover object-top"
                />
              </EditorialImageReveal>
            </ParallaxMediaFrame>
          </div>
        </div>
      </section>
    </div>
  );
};
