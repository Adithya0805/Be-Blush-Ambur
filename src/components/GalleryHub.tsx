import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Calendar, Heart, Sparkles } from 'lucide-react';
import type { GalleryLook } from '../data/blushData';
import type { PortalLanguage } from '../onboarding/types';
import { HOME_IMAGES } from '../data/reineHomeData';
import sareeDrapeImg from '../assets/images/saree_temple_jewellery_styling_1797324811710.webp';
import { ResilientImage } from './ResilientImage';
import { GoldShimmerAura, LUXURY_EASE, LUXURY_SPRING } from './EditorialMotion';
import { usePublishedGallery } from '../lib/galleryService';

interface GalleryHubProps {
  lang: PortalLanguage;
  savedLookIds: string[];
  onToggleSave: (id: string) => void;
  onSelectLook: (look: GalleryLook) => void;
  onOpenBooking: (preselectedService?: string, serviceDisplayName?: string) => void;
  onBackHome?: () => void;
}

type LookbookTab = 'all' | 'muhurtham' | 'hydra' | 'saree' | 'academy' | 'saved';

interface LookbookEntry extends GalleryLook {
  lookbookGroup: Exclude<LookbookTab, 'all' | 'saved'>;
}

// 7 distinct, non-duplicate studio photos covering all BE BLUSH specialties
const LOOKBOOK_PORTFOLIO: LookbookEntry[] = [
  {
    id: 'look-muhurtham-kanchipuram',
    title: 'Kanchipuram Muhurtham Bridal',
    kicker: 'Muhurtham Bridal',
    category: 'bridal',
    categoryLabel: 'Muhurtham Bridal',
    lookbookGroup: 'muhurtham',
    description:
      'True-to-tone HD South Indian bridal complexion paired with classic temple gold jewellery, fresh jasmine hair setting, and sweat-resistant 4 AM Muhurtham wear.',
    priceLabel: '₹10,000',
    priceNumeric: 10000,
    priceUnitLabel: 'HD Bridal Package',
    rating: 4.9,
    reviewCount: 48,
    location: 'Krishnapuram, Ambur',
    finishBadge: 'HD Matte-Satin',
    durationOrTier: '3 – 3.5 Hours',
    image: HOME_IMAGES.heroBackdrop,
    imageAlt:
      'South Indian bride in traditional silk saree with temple jewellery and HD bridal makeup at BE BLUSH Ambur',
    inclusions: [
      'Skin-tone matched HD foundation & waterproof eye artistry',
      'Kanchipuram silk saree box-pleating & secure pinning',
      'Temple jewellery & fresh mallipoo jadai setting',
    ],
    inquiryValue: 'mk-hd',
    whatsappText:
      'Hi BE BLUSH Ambur, I loved the Kanchipuram Muhurtham Bridal look (₹10,000) in your lookbook and would like to check availability.',
  },
  {
    id: 'look-gold-silk-bridal',
    title: 'Royal Gold Silk Bridal Glow',
    kicker: 'Signature Couture',
    category: 'bridal',
    categoryLabel: 'Muhurtham Bridal',
    lookbookGroup: 'muhurtham',
    description:
      'Luminous sculpted bridal glam engineered for warm mandapam lighting and 4K wedding portraits with rich gold-bordered silk draping.',
    priceLabel: '₹18,000',
    priceNumeric: 18000,
    priceUnitLabel: 'Signature Bridal',
    rating: 4.9,
    reviewCount: 36,
    location: 'Krishnapuram, Ambur',
    finishBadge: 'Signature Luminous',
    durationOrTier: '3.5 Hours',
    image: HOME_IMAGES.bridalGold,
    imageAlt:
      'South Indian bride in gold Kanchipuram silk saree with luminous bridal makeup at BE BLUSH Ambur',
    inclusions: [
      'Custom Signature bridal skin prep & long-wear complexion',
      'Soft bronzed eye definition & feather-light lashes',
      'Complete gold silk saree draping & antique jewellery placement',
    ],
    inquiryValue: 'mk-signature',
    whatsappText:
      'Hi BE BLUSH Ambur, I would like to book the Royal Gold Silk Bridal Glow (Signature Bridal ₹18,000).',
  },
  {
    id: 'look-airbrush-reception',
    title: 'Pastel Airbrush Reception Luxe',
    kicker: 'Airbrush Couture',
    category: 'bridal',
    categoryLabel: 'Muhurtham Bridal',
    lookbookGroup: 'muhurtham',
    description:
      'Feather-light silicone-free airbrush bridal finish crafted for evening receptions, soft pastel couture, and 14-hour flash photography.',
    priceLabel: '₹30,000',
    priceNumeric: 30000,
    priceUnitLabel: 'Airbrush Bridal',
    rating: 5.0,
    reviewCount: 29,
    location: 'Krishnapuram, Ambur',
    finishBadge: '14-Hr Airbrush',
    durationOrTier: '3.5 – 4 Hours',
    image: HOME_IMAGES.pastelBridal,
    imageAlt:
      'Bride in pastel reception couture with soft airbrush makeup finish at BE BLUSH Ambur',
    inclusions: [
      'Transfer-proof airbrush foundation misted for glass-skin finish',
      'Soft romantic eye glam & bespoke lip blending',
      'Reception veil/dupatta setting & textured hair styling',
    ],
    inquiryValue: 'mk-airbrush',
    whatsappText:
      'Hi BE BLUSH Ambur, I am interested in the Pastel Airbrush Reception Luxe look (₹30,000).',
  },
  {
    id: 'look-korean-hydra-glow',
    title: 'Korean Glass-Skin HydraFacial',
    kicker: 'Clinical Radiance',
    category: 'skincare',
    categoryLabel: 'Korean Hydra Glow',
    lookbookGroup: 'hydra',
    description:
      'Multi-step vacuum exfoliation, soothing hydration infusion, and Korean radiance serums for instantly plumper, camera-ready pre-bridal skin.',
    priceLabel: '₹3,000',
    priceNumeric: 3000,
    priceUnitLabel: 'Korean Glass Facial',
    rating: 4.9,
    reviewCount: 54,
    location: 'Private Suite, Ambur',
    finishBadge: 'Glass-Skin Glow',
    durationOrTier: '75 – 90 Mins',
    image: HOME_IMAGES.hydraSpa,
    imageAlt:
      'Korean Glass-Skin and HydraFacial spa treatment in private BE BLUSH Ambur skin suite',
    inclusions: [
      'Deep pore cleansing, gentle exfoliation & hydration serum infusion',
      'Calming lymphatic massage for lifted bridal glow',
      'Zero downtime — ideal 5–7 days before weddings or functions',
    ],
    inquiryValue: 'sk-korean-glass',
    whatsappText:
      'Hi BE BLUSH Ambur, I would like to book the Korean Glass-Skin HydraFacial ritual.',
  },
  {
    id: 'look-saree-temple-drape',
    title: 'Kanchipuram Pre-Pleating & Temple Styling',
    kicker: 'Saree Draping',
    category: 'transformations',
    categoryLabel: 'Saree Draping',
    lookbookGroup: 'saree',
    description:
      'Precision steam-ironed box folding, slim waist pleats, and balanced temple jewellery alignment so heavy silk sarees drape effortlessly.',
    priceLabel: '₹600',
    priceNumeric: 600,
    priceUnitLabel: 'Full Pre-Pleating',
    rating: 4.9,
    reviewCount: 62,
    location: 'Krishnapuram, Ambur',
    finishBadge: 'Crisp Box-Fold',
    durationOrTier: '30 – 45 Mins',
    image: sareeDrapeImg,
    imageAlt:
      'Crisp Kanchipuram saree pre-pleating and antique temple jewellery styling at BE BLUSH Ambur',
    inclusions: [
      'Full silk-safe steam ironing & custom shoulder-width box pleating',
      'Numbered folds ready to drape in under 5 minutes',
      'Optional studio draping (₹500) & fluffy bridal pleats (₹800)',
    ],
    inquiryValue: 'sr-prepleating',
    whatsappText:
      'Hi BE BLUSH Ambur, I would like to book Kanchipuram Saree Pre-Pleating & Draping (₹500–₹600).',
  },
  {
    id: 'look-floral-bridal-bun',
    title: 'Floral Reception Bun & Hair Styling',
    kicker: 'Bridal Hair & Draping',
    category: 'hair',
    categoryLabel: 'Saree Draping',
    lookbookGroup: 'saree',
    description:
      'Textured low bridal bun woven with fresh blooms, secure volume padding, and neat silk pallu pinning designed to stay comfortable all evening.',
    priceLabel: '₹2,500',
    priceNumeric: 2500,
    priceUnitLabel: 'Advanced Hair Do',
    rating: 4.8,
    reviewCount: 31,
    location: 'Krishnapuram, Ambur',
    finishBadge: 'Fresh Floral Updo',
    durationOrTier: '60 – 75 Mins',
    image: HOME_IMAGES.floralBun,
    imageAlt:
      'Textured South Indian reception floral bridal bun crafted at BE BLUSH Ambur',
    inclusions: [
      'Custom bun sculpting with heat-protected textured waves',
      'Fresh flower weaving & lightweight invisible pinning',
      'Humidity-proof hold spray for dance & reception lighting',
    ],
    inquiryValue: 'hd-advanced',
    whatsappText:
      'Hi BE BLUSH Ambur, I would like to book the Floral Reception Bun & Bridal Hair Styling (₹2,500).',
  },
  {
    id: 'look-academy-studio',
    title: 'Live Model Bridal Academy Mentorship',
    kicker: 'Academy Studio',
    category: 'salon',
    categoryLabel: 'Academy Studio',
    lookbookGroup: 'academy',
    description:
      'Hands-on live model bridal demonstrations and supervised student practice inside our Krishnapuram academy floor with ISO certification.',
    priceLabel: '₹18,000+',
    priceNumeric: 18000,
    priceUnitLabel: 'Certified Courses',
    rating: 5.0,
    reviewCount: 41,
    location: 'BE BLUSH Academy, Ambur',
    finishBadge: '100% Practical',
    durationOrTier: '7 / 16 / 30 Days',
    image: HOME_IMAGES.academyStudio,
    imageAlt:
      'BE BLUSH Beauty Academy live model bridal artistry training session in Ambur',
    inclusions: [
      'Direct mentorship from 17+ year bridal & cosmetology educator',
      '100% live model practice across HD, Airbrush & Saree Draping',
      'ISO certificate, portfolio guidance & Easy EMI options',
    ],
    inquiryValue: 'academy-counseling',
    whatsappText:
      'Hi BE BLUSH Academy Ambur, I saw your Academy Studio portfolio and want details on upcoming batches & fees.',
  },
];

export const GalleryHub: React.FC<GalleryHubProps> = ({
  lang,
  savedLookIds,
  onToggleSave,
  onSelectLook,
  onOpenBooking,
  onBackHome,
}) => {
  const isTa = lang === 'ta';
  const [activeTab, setActiveTab] = useState<LookbookTab>('all');

  const tabs: Array<{ id: LookbookTab; label: string }> = useMemo(() => {
    const base: Array<{ id: LookbookTab; label: string }> = [
      { id: 'all', label: isTa ? 'அனைத்து தோற்றங்கள்' : 'All Looks' },
      { id: 'muhurtham', label: isTa ? 'முகூர்த்த மணப்பெண்' : 'Muhurtham Bridal' },
      { id: 'hydra', label: isTa ? 'கொரியன் ஹைட்ரா' : 'Korean Hydra Glow' },
      { id: 'saree', label: isTa ? 'புடவை & சிகை' : 'Saree Draping' },
      { id: 'academy', label: isTa ? 'அகாடமி ஸ்டுடியோ' : 'Academy Studio' },
    ];
    if (savedLookIds.length > 0) {
      base.push({
        id: 'saved',
        label: isTa
          ? `சேமித்தவை (${savedLookIds.length})`
          : `Saved (${savedLookIds.length})`,
      });
    }
    return base;
  }, [isTa, savedLookIds.length]);

  const liveGallery = usePublishedGallery();

  const allLooks = useMemo<LookbookEntry[]>(() => {
    const uploaded: LookbookEntry[] = liveGallery
      .filter((g) => Boolean(g.imageUrl))
      .map((g) => ({
        id: g.id,
        title: g.title,
        kicker: g.kicker || g.categoryLabel || 'Studio Look',
        category: g.category,
        categoryLabel: g.categoryLabel || g.category,
        lookbookGroup:
          g.category === 'skincare'
            ? 'hydra'
            : g.category === 'hair'
            ? 'saree'
            : g.category === 'salon'
            ? 'academy'
            : 'muhurtham',
        description: g.description || g.title,
        priceLabel: g.priceLabel || 'Book Studio',
        priceNumeric: 0,
        priceUnitLabel: 'BE BLUSH Studio',
        rating: 4.9,
        reviewCount: 1,
        location: 'Krishnapuram, Ambur',
        finishBadge: 'Studio Signature',
        durationOrTier: 'By Appointment',
        image: g.imageUrl,
        imageAlt: g.imageAlt || g.title,
        inclusions: ['Customized at BE BLUSH Studio, Ambur'],
        inquiryValue: 'mk-hd',
        whatsappText: `Hi BE BLUSH Ambur, I loved "${g.title}" in your gallery and would like to book.`,
      }));
    return [...uploaded, ...LOOKBOOK_PORTFOLIO];
  }, [liveGallery]);

  const filteredLooks = useMemo(() => {
    if (activeTab === 'all') return allLooks;
    if (activeTab === 'saved') {
      return allLooks.filter((look) => savedLookIds.includes(look.id));
    }
    return allLooks.filter((look) => look.lookbookGroup === activeTab);
  }, [activeTab, savedLookIds, allLooks]);

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#13221B] pb-28 md:pb-16">
      {/* Deep Forest Emerald Compact Lookbook Header */}
      <section className="relative overflow-hidden emerald-sparkle-banner pt-[96px] sm:pt-[104px] md:pt-[116px] pb-8 md:pb-10 px-4 sm:px-6 lg:px-8 border-b border-[#D4AF37]/25">
        <GoldShimmerAura />
        <div className="relative z-10 max-w-6xl mx-auto">
          {onBackHome && (
            <motion.button
              type="button"
              whileHover={{ x: -2 }}
              whileTap={{ scale: 0.96 }}
              onClick={onBackHome}
              className="mb-4 inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-sm border border-[#D4AF37]/45 bg-[#062619]/80 hover:bg-[#0B3524] text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E5C158] hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>{isTa ? 'முகப்புக்குத் திரும்பு' : 'Back to Home'}</span>
            </motion.button>
          )}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: LUXURY_EASE }}
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#E5C158] mb-2">
              {isTa ? 'ஸ்டுடியோ தொகுப்பு • ஆம்பூர்' : 'LOOKBOOK PORTFOLIO • AMBUR'}
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl md:text-5xl font-semibold text-white leading-tight">
              {isTa ? 'BE BLUSH அழகுத் தொகுப்பு' : 'The BE BLUSH Lookbook'}
            </h1>
            <p className="text-sm text-[#D8E2DC] mt-2 max-w-xl">
              {isTa
                ? 'எந்தப் படத்தையும் தட்டி விவரங்களைப் பார்க்கவும் மற்றும் அதே சேவையை உடனே முன்பதிவு செய்யவும்.'
                : 'Tap any look to inspect inclusions and reserve the exact service in one tap.'}
            </p>
          </motion.div>

          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onOpenBooking('mk-hd', 'HD Bridal Makeup')}
            className="metallic-gold-btn luxury-gold-cta min-h-[44px] px-5 py-2.5 rounded-sm text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 self-start md:self-auto cursor-pointer"
          >
            <Calendar className="w-4 h-4" />
            <span>{isTa ? 'ஸ்லாட் முன்பதிவு' : 'Book A Consultation'}</span>
          </motion.button>
          </div>
        </div>
      </section>

      {/* Sticky 5-Tab Horizontal Filter Bar — Calibrated to Header Height */}
      <div className="sticky top-[68px] sm:top-[74px] md:top-[82px] z-30 bg-[#FAF8F4]/96 backdrop-blur-md border-b border-[#E2D7C5]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative min-h-[38px] px-3.5 py-1.5 rounded-sm text-xs font-semibold tracking-[0.05em] whitespace-nowrap transition-colors cursor-pointer border overflow-hidden ${
                  active
                    ? 'border-[#D4AF37] text-[#062619]'
                    : 'bg-white text-[#13221B] border-[#E2D7C5] hover:border-[#D4AF37]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="gallery-tab-pill"
                    transition={LUXURY_SPRING}
                    className="absolute inset-0 metallic-gold-btn"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Responsive 2-Column Mobile / 3-Column Desktop Lookbook Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 md:pt-8">
        <AnimatePresence mode="wait">
          {filteredLooks.length === 0 ? (
            <motion.div
              key="gallery-empty"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: LUXURY_EASE }}
              className="bg-white border border-[#E2D7C5] rounded-sm p-10 text-center"
            >
              <p className="font-editorial text-2xl font-semibold text-[#13221B] mb-2">
                {isTa ? 'சேமித்த தோற்றங்கள் எதுவும் இல்லை' : 'No saved looks yet'}
              </p>
              <p className="text-sm text-[#4E5852] mb-5">
                {isTa
                  ? 'உங்களுக்குப் பிடித்த தோற்றங்களில் இதயக் குறியைத் தட்டி சேமிக்கவும்.'
                  : 'Tap the heart icon on any look to shortlist it for your appointment.'}
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className="metallic-gold-btn min-h-[42px] px-5 py-2 rounded-sm text-xs font-bold uppercase tracking-[0.14em] cursor-pointer"
              >
                {isTa ? 'அனைத்தையும் பார்க்க' : 'View All Looks'}
              </button>
            </motion.div>
          ) : (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: LUXURY_EASE }}
              className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5"
            >
              {filteredLooks.map((look, idx) => {
              const saved = savedLookIds.includes(look.id);
              return (
                <motion.article
                  key={look.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.36,
                    delay: idx * 0.04,
                    ease: LUXURY_EASE,
                  }}
                  whileHover={{ y: -4 }}
                  className="bg-white border border-[#E2D7C5] hover:border-[#D4AF37] hover:shadow-[0_16px_36px_-22px_rgba(6,38,25,0.24)] rounded-sm overflow-hidden flex flex-col justify-between transition-all group"
                >
                  {/* Tap-to-Open Image Tile */}
                  <div className="relative aspect-[3/4] bg-[#062619] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => onSelectLook(look)}
                      aria-label={`Inspect ${look.title}`}
                      className="w-full h-full block text-left cursor-pointer"
                    >
                      <ResilientImage
                        src={look.image || ''}
                        alt={look.imageAlt}
                        fallbackTitle={look.title}
                        className="w-full h-full object-cover object-top group-hover:scale-[1.05] transition-transform duration-700 ease-out"
                      />
                    </button>

                    {/* Category Micro-Tag */}
                    <span className="absolute bottom-2.5 left-2.5 px-2 py-1 bg-[#062619]/90 border border-[#D4AF37]/40 rounded-sm text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E5C158] pointer-events-none">
                      {look.finishBadge}
                    </span>

                    {/* Heart Save Button with Spring Pop */}
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.08 }}
                      whileTap={{ scale: 0.8 }}
                      onClick={() => onToggleSave(look.id)}
                      aria-label={saved ? `Remove ${look.title} from saved` : `Save ${look.title}`}
                      className="absolute top-2.5 right-2.5 w-9 h-9 rounded-sm bg-[#062619]/85 border border-[#D4AF37]/40 flex items-center justify-center text-white hover:border-[#E5C158] transition-colors cursor-pointer"
                    >
                      <Heart
                        className={`w-4 h-4 transition-colors ${
                          saved ? 'fill-[#E5C158] text-[#E5C158]' : 'text-white'
                        }`}
                      />
                    </motion.button>
                  </div>

                  {/* Clean Card Footer */}
                  <div className="p-3 sm:p-4 flex flex-col justify-between flex-1">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9E7828] truncate">
                        {look.kicker}
                      </p>
                      <button
                        type="button"
                        onClick={() => onSelectLook(look)}
                        className="text-left font-editorial text-base sm:text-xl font-semibold text-[#13221B] hover:text-[#9E7828] leading-snug mt-0.5 line-clamp-2 cursor-pointer"
                      >
                        {look.title}
                      </button>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-[#EFE8DC] flex items-center justify-between gap-2">
                      <span className="font-editorial text-base sm:text-lg font-bold text-[#062619] tabular-nums">
                        {look.priceLabel}
                      </span>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => onOpenBooking(look.inquiryValue, look.title)}
                        className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#062619] hover:text-[#9E7828] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <span>{isTa ? 'புக்' : 'Book'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </motion.button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Concise Studio Authenticity Strip */}
        <div className="mt-8 px-4 py-3.5 bg-white border border-[#E2D7C5] rounded-sm flex items-center gap-2.5 text-xs text-[#4E5852]">
          <Sparkles className="w-4 h-4 text-[#9E7828] shrink-0" />
          <span>
            {isTa
              ? 'ஆம்பூர் BE BLUSH ஸ்டுடியோவின் மணப்பெண், சருமம் & அகாடமி தோற்றங்கள் — ஒவ்வொரு தோற்றமும் உங்கள் சரும நிறத்திற்கு ஏற்றவாறு தனிப்பயனாக்கப்படும்.'
              : 'Every look at BE BLUSH Ambur is customised to your undertone, silk saree palette, and Muhurtham lighting.'}
          </span>
        </div>
      </section>
    </div>
  );
};
