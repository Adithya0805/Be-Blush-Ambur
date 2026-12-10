import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import type { PortalLanguage } from '../../onboarding/types';
import { SITE_COPY } from '../../data/siteI18n';
import { ResilientImage } from '../ResilientImage';
import {
  EditorialReveal,
  LUXURY_EASE,
  StaggerGroup,
  StaggerItem,
  SubPageBanner,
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
    note: 'Clean, radiant event & pre-wedding finish',
    inquiryValue: 'hd-bridal',
  },
  {
    id: 'hd-bridal',
    name: 'HD Makeup',
    price: '₹10,000',
    note: 'Camera-ready high-definition complexion',
    inquiryValue: 'hd-bridal',
  },
  {
    id: 'signature-bridal',
    name: 'Signature Makeup',
    price: '₹18,000',
    note: 'Customised bridal artistry & refined styling',
    inquiryValue: 'hd-bridal',
  },
  {
    id: 'dewy-bridal',
    name: 'Dewy Finish Makeup',
    price: '₹25,000',
    note: 'Luminous hydrated bridal complexion',
    inquiryValue: 'hd-bridal',
  },
  {
    id: 'airbrush-bridal',
    name: 'Airbrush Makeup',
    price: '₹30,000',
    note: 'Featherlight, long-wearing airbrush bridal look',
    inquiryValue: 'hd-bridal',
  },
];

const BRIDAL_TRANSFORMATIONS = [
  {
    id: 'bt-1',
    title: 'Muhurtham Silk Saree & Temple Jewellery',
    prepImage: '/src/assets/images/korean_hydrafacial_spa_1796104926601.jpg',
    afterImage: '/src/assets/images/bridal_gold_silk_saree_1796104924799.jpg',
    prepSummary: 'Hydrating skin preparation, undertone matching & silk saree pre-pleating.',
    afterSummary: 'Luminous HD bridal complexion, temple jewellery placement & jasmine hair setting.',
  },
  {
    id: 'bt-2',
    title: 'Contemporary Reception Glam & Floral Bun',
    prepImage: '/src/assets/images/reception_floral_bun_1796104927102.jpg',
    afterImage: '/src/assets/images/bridal_pastel_christian_1796104925420.jpg',
    prepSummary: 'Structured reception hair prep, floral bun anchoring & eye contouring.',
    afterSummary: 'Soft pastel reception look with balanced studio lighting finish.',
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
    <div className="w-full bg-[#003b35] text-[#f8f5ec] min-h-screen">
      <SubPageBanner
        kicker={copy.bridal.kicker}
        title={copy.bridal.title}
        subtitle={copy.bridal.subtitle}
        backLabel={copy.homeSummary.backToHome}
        onBackHome={onBackHome}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenBooking('hd-bridal')}
              className="min-h-[46px] px-6 py-3 rounded-full bg-[#d6ad45] hover:bg-[#c59b34] text-[#003b35] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{copy.bridal.bookBridalCta}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href="https://wa.me/918825438080?text=Hi%20BE%20BLUSH,%20I%20would%20like%20to%20enquire%20about%20Bridal%20Makeup%20packages."
              target="_blank"
              rel="noreferrer"
              className="min-h-[46px] px-5 py-3 rounded-full border border-[#b7c7b5]/50 hover:border-[#d6ad45] text-[#f8f5ec] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 text-[#d6ad45]" />
              <span>{copy.bridal.enquireWhatsappCta}</span>
            </a>
          </div>
        }
      />

      <section className="max-w-[1440px] mx-auto px-5 lg:px-12 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Exact-Priced Bridal Packages */}
          <EditorialReveal className="lg:col-span-5 bg-[#002b26] rounded-2xl border border-[#d6ad45]/25 p-6 sm:p-8">
            <h2 className="font-serif-display text-2xl font-semibold text-[#d6ad45] mb-6">
              {copy.bridal.packagesHeading}
            </h2>

            <StaggerGroup className="divide-y divide-white/10">
              {BRIDAL_PACKAGES.map((pkg) => (
                <StaggerItem key={pkg.id}>
                  <div className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm sm:text-base font-semibold text-white">{pkg.name}</p>
                      <p className="text-xs text-[#b7c7b5] mt-0.5">{pkg.note}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-serif-display text-base sm:text-lg font-semibold text-[#d6ad45] tabular-nums">
                        {pkg.price}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenBooking(pkg.inquiryValue)}
                        className="min-h-[38px] px-4 py-1.5 rounded-full border border-[#d6ad45]/50 hover:bg-[#d6ad45] hover:text-[#003b35] text-[#f8f5ec] text-xs font-semibold transition-colors cursor-pointer"
                      >
                        {copy.nav.bookNow}
                      </button>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGroup>

            <div className="mt-6 pt-5 border-t border-white/10 flex flex-col gap-3">
              <p className="text-xs text-[#b7c7b5] leading-relaxed">
                Saree Draping (₹500), Saree Pre-Pleating (₹600), and Bridal Hair Styling (₹1,500 –
                ₹2,500) are also available in our complete salon service menu.
              </p>
              <button
                type="button"
                onClick={onOpenServices}
                className="self-start text-xs font-semibold text-[#d6ad45] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{copy.homeSummary.highlights[0].cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </EditorialReveal>

          {/* Interactive Before & After Reference Showcase */}
          <EditorialReveal
            delay={0.1}
            className="lg:col-span-7 bg-[#002b26] rounded-2xl border border-[#d6ad45]/25 p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-serif-display text-2xl font-semibold text-white">
                  {copy.bridal.beforeAfterHeading}
                </h2>
                <p className="text-xs sm:text-sm text-[#b7c7b5] mt-1">
                  {copy.bridal.beforeAfterSubtext}
                </p>
              </div>

              <div className="inline-flex p-1 rounded-full bg-[#003b35] border border-[#d6ad45]/30">
                <button
                  type="button"
                  onClick={() => setTransformationStage('before')}
                  className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    transformationStage === 'before'
                      ? 'bg-[#d6ad45] text-[#003b35]'
                      : 'text-[#f8f5ec]/80 hover:text-white'
                  }`}
                >
                  {copy.bridal.beforeLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setTransformationStage('after')}
                  className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    transformationStage === 'after'
                      ? 'bg-[#d6ad45] text-[#003b35]'
                      : 'text-[#f8f5ec]/80 hover:text-white'
                  }`}
                >
                  {copy.bridal.afterLabel}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {BRIDAL_TRANSFORMATIONS.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl overflow-hidden bg-[#003b35] border border-white/10"
                >
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={`${item.id}-${transformationStage}`}
                        initial={{ opacity: 0.25, scale: 1.02 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0.25 }}
                        transition={{ duration: 0.32, ease: LUXURY_EASE }}
                        className="w-full h-full"
                      >
                        <ResilientImage
                          src={transformationStage === 'before' ? item.prepImage : item.afterImage}
                          alt={item.title}
                          fallbackTitle={item.title}
                          className="w-full h-full object-cover"
                        />
                      </motion.div>
                    </AnimatePresence>
                    <div className="absolute inset-0 bg-gradient-to-t from-[#002b26]/80 via-transparent to-transparent pointer-events-none" />
                    <span className="absolute bottom-2.5 left-3.5 text-[11px] font-semibold text-[#d6ad45]">
                      {transformationStage === 'before'
                        ? copy.bridal.beforeLabel
                        : copy.bridal.afterLabel}
                    </span>
                  </div>
                  <div className="p-4 sm:p-5">
                    <h3 className="font-serif-display text-base font-semibold text-white">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#b7c7b5] mt-1.5 leading-relaxed">
                      {transformationStage === 'before' ? item.prepSummary : item.afterSummary}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-5 text-[11px] text-[#b7c7b5]/90 leading-relaxed">
              {copy.bridal.sampleNotice}
            </p>
          </EditorialReveal>
        </div>
      </section>
    </div>
  );
};
