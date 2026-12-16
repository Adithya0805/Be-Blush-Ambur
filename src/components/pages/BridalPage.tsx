import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import type { PortalLanguage } from '../../onboarding/types';
import { HOME_IMAGES } from '../../data/reineHomeData';
import sareeDrapeImg from '../../assets/images/saree_temple_jewellery_styling_1797324811710.webp';
import { ResilientImage } from '../ResilientImage';
import { GoldShimmerAura, LUXURY_EASE, LUXURY_SPRING } from '../EditorialMotion';
import {
  formatServicePriceLocalized,
  getLocalizedServiceName,
  useHiddenServiceIds,
  usePublishedServicesCatalog,
} from '../../lib/servicesCatalog';
import { useStudioSettings } from '../../lib/studioSettings';
import { formatHourLabel } from '../../lib/bookingService';

interface BridalPageProps {
  lang: PortalLanguage;
  onBackHome: () => void;
  onOpenBooking: (preselectedService?: string, serviceDisplayName?: string) => void;
  onOpenServices: () => void;
}

type BridalTabId = 'hd-bridal' | 'airbrush-luxe' | 'pre-bridal' | 'saree-prepleat';

interface FeaturedBridalPackage {
  id: BridalTabId;
  tabLabel: string;
  tabPrice: string;
  kicker: string;
  title: string;
  priceDisplay: string;
  duration: string;
  image: string;
  imageAlt: string;
  summary: string;
  inclusions: string[];
  bookingId: string;
  bookingName: string;
  whatsappText: string;
}

interface BridalMakeupTier {
  id: string;
  name: string;
  finishNote: string;
  priceDisplay: string;
  bookingId: string;
}

const ALL_SIX_BRIDAL_TIERS: BridalMakeupTier[] = [
  {
    id: 'mk-classic',
    name: 'Classic Bridal Makeup',
    finishNote: 'Traditional matte finish with classic eye definition & saree pinning',
    priceDisplay: '₹5,000',
    bookingId: 'mk-classic',
  },
  {
    id: 'mk-hd',
    name: 'HD Bridal Makeup',
    finishNote: 'Sweat-resistant high-definition complexion tailored for 4K wedding photography',
    priceDisplay: '₹10,000',
    bookingId: 'mk-hd',
  },
  {
    id: 'mk-goddess',
    name: 'Goddess / Glassy Bridal',
    finishNote: 'Soft-lit satin luminosity with temple jewellery & fresh jasmine styling',
    priceDisplay: '₹15,000',
    bookingId: 'mk-goddess',
  },
  {
    id: 'mk-signature',
    name: 'Signature Bridal Couture',
    finishNote: 'Custom skin-tone sculpting, waterproof wear, and complete Kanchipuram draping',
    priceDisplay: '₹18,000',
    bookingId: 'mk-signature',
  },
  {
    id: 'mk-dewy',
    name: 'Dewy Finish Bridal',
    finishNote: 'Hydrated glass-skin bridal base with ultra-lightweight luxury pigments',
    priceDisplay: '₹25,000',
    bookingId: 'mk-dewy',
  },
  {
    id: 'mk-airbrush',
    name: 'Airbrush Luxe Bridal',
    finishNote: 'Silicone-free misted airbrush foundation built for 14-hour Muhurtham & Reception wear',
    priceDisplay: '₹30,000',
    bookingId: 'mk-airbrush',
  },
];

export const BridalPage: React.FC<BridalPageProps> = ({
  lang,
  onBackHome,
  onOpenBooking,
  onOpenServices,
}) => {
  const isTa = lang === 'ta';
  const studioSettings = useStudioSettings();
  const publishedServices = usePublishedServicesCatalog();
  const hiddenServiceIds = useHiddenServiceIds();
  const [activeTabId, setActiveTabId] = useState<BridalTabId>('hd-bridal');
  const [showAllTiers, setShowAllTiers] = useState(false);

  const serviceById = useMemo(
    () => new Map(publishedServices.map((item) => [item.id, item])),
    [publishedServices]
  );

  const visibleBridalTiers = useMemo(() => {
    return ALL_SIX_BRIDAL_TIERS.filter((tier) => !hiddenServiceIds.has(tier.id)).map((tier) => {
      const liveSvc = serviceById.get(tier.id);
      if (!liveSvc) return tier;
      return {
        ...tier,
        name: getLocalizedServiceName(liveSvc, lang),
        priceDisplay: formatServicePriceLocalized(liveSvc.price, Boolean(liveSvc.isOnwards), lang),
      };
    });
  }, [hiddenServiceIds, lang, serviceById]);

  const bridalTierRange = useMemo(() => {
    const prices = ALL_SIX_BRIDAL_TIERS.filter((tier) => !hiddenServiceIds.has(tier.id))
      .map((tier) => serviceById.get(tier.id)?.price)
      .filter((p): p is number => typeof p === 'number' && Number.isFinite(p));
    if (prices.length === 0) return '₹5,000 – ₹30,000';
    const min = Math.min(...prices).toLocaleString('en-IN');
    const max = Math.max(...prices).toLocaleString('en-IN');
    return min === max ? `₹${min}` : `₹${min} – ₹${max}`;
  }, [hiddenServiceIds, serviceById]);

  const featuredPackages: FeaturedBridalPackage[] = useMemo(() => {
    const hdSvc = serviceById.get('mk-hd');
    const airSvc = serviceById.get('mk-airbrush');
    const preBridalSvc = serviceById.get('sk-bridal-facial');
    const sareeSvc = serviceById.get('sr-prepleating');

    const hdPrice = hdSvc
      ? formatServicePriceLocalized(hdSvc.price, Boolean(hdSvc.isOnwards), lang)
      : '₹10,000';
    const airPrice = airSvc
      ? formatServicePriceLocalized(airSvc.price, Boolean(airSvc.isOnwards), lang)
      : '₹30,000';
    const preBridalPrice = preBridalSvc
      ? formatServicePriceLocalized(preBridalSvc.price, true, lang)
      : isTa
        ? '₹1,750 முதல்'
        : 'From ₹1,750';
    const sareePrice = sareeSvc
      ? formatServicePriceLocalized(sareeSvc.price, Boolean(sareeSvc.isOnwards), lang)
      : '₹500 – ₹600';

    return [
      {
        id: 'hd-bridal',
        tabLabel: isTa ? 'HD மணப்பெண்' : 'HD Bridal',
        tabPrice: hdPrice,
        kicker: isTa ? 'ஆம்பூரின் மிகவும் விரும்பப்படும் தொகுப்பு' : 'MOST REQUESTED IN AMBUR',
        title: hdSvc
          ? getLocalizedServiceName(hdSvc, lang)
          : isTa
            ? 'HD முகூர்த்த மணப்பெண் அலங்காரம்'
            : 'HD Muhurtham Bridal Makeup',
        priceDisplay: hdPrice,
        duration: isTa ? '3 – 3.5 மணி நேரம்' : '3 – 3.5 Hours',
        image: HOME_IMAGES.heroBackdrop,
        imageAlt:
          'South Indian bride in traditional Kanchipuram silk saree with HD bridal makeup at BE BLUSH Ambur',
        summary: isTa
          ? 'வெயில் மற்றும் வியர்வையில் கலையாத இயற்கையான HD மணப்பெண் அலங்காரம், காஞ்சிபுரம் பட்டுப் புடவை மற்றும் நகை அலங்காரத்துடன்.'
          : 'True-to-tone, sweat-resistant HD complexion crafted for early morning Muhurtham rituals and 4K wedding photography.',
        inclusions: isTa
          ? [
              'மணப்பெண் சருமத்திற்கு ஏற்ற HD பேஸ் & வாட்டர்ப்ரூஃப் கண் அலங்காரம்',
              'காஞ்சிபுரம் பட்டுப் புடவை பாக்ஸ்-ப்ளீட்டிங் & பாதுகாப்பான பின்னிங்',
              'பாரம்பரிய கோவில் நகை மற்றும் ஒட்டியாணம் பொருத்துதல்',
              'மல்லிகைப் பூ ஜடை / பூ கொண்டை அலங்காரம்',
            ]
          : [
              'Skin-tone matched HD base & waterproof eye artistry',
              'Kanchipuram silk saree box-pleating & full-day pinning',
              'Temple jewellery, oddiyanam & bridal accessory setting',
              'Traditional floral jadai or reception hair styling',
            ],
        bookingId: 'mk-hd',
        bookingName: hdSvc?.name || 'HD Bridal Makeup',
        whatsappText: `Hi BE BLUSH Ambur, I would like to enquire about ${hdSvc?.name || 'HD Bridal Makeup'} (${hdPrice}) and check Muhurtham date availability.`,
      },
      {
        id: 'airbrush-luxe',
        tabLabel: isTa ? 'ஏர்பிரஷ் லக்ஸ்' : 'Airbrush Luxe',
        tabPrice: airPrice,
        kicker: isTa ? '14 மணி நேர நீடித்த பிரீமியம் அலங்காரம்' : '14-HOUR WATERPROOF COUTURE',
        title: airSvc
          ? getLocalizedServiceName(airSvc, lang)
          : isTa
            ? 'ஏர்பிரஷ் லக்ஸ் மணப்பெண் அலங்காரம்'
            : 'Airbrush Luxe Bridal Couture',
        priceDisplay: airPrice,
        duration: isTa ? '3.5 – 4 மணி நேரம்' : '3.5 – 4 Hours',
        image: HOME_IMAGES.pastelBridal,
        imageAlt: 'Luxury Airbrush Bridal Makeup for South Indian Reception and Muhurtham',
        summary: isTa
          ? 'அதிகாலை முகூர்த்தம் முதல் மாலை வரவேற்பு வரை ஒரே போல ஒளிரும் எடை குறைந்த ஏர்பிரஷ் மணப்பெண் அலங்காரம்.'
          : 'Feather-light, transfer-proof airbrush artistry designed to stay flawless through humid mandapam lights, rituals, and reception portraits.',
        inclusions: isTa
          ? [
              'பிரத்யேக மணப்பெண் முன்னோட்ட ஆலோசனை (Bridal Consultation)',
              'வாட்டர்ப்ரூஃப் & ஸ்வெட்-ப்ரூஃப் ஏர்பிரஷ் ஃபவுண்டேஷன்',
              'இரு அடுக்கு கண் இமைகள் & மென்மையான லக்ஸ் ஹைலைட்',
              'முழு புடவை ப்ரீ-ப்ளீட்டிங், நகை & பூ ஜடை அமைப்பு',
            ]
          : [
              'Dedicated bridal skin & shade consultation prior to wedding day',
              'Feather-light waterproof & tear-resistant airbrush base',
              'Soft-glam sculpted eyes, faux-mink lashes & satin glow',
              'Complete Kanchipuram box-pleating, temple jewellery & floral jadai',
            ],
        bookingId: 'mk-airbrush',
        bookingName: airSvc?.name || 'Airbrush Luxe Bridal',
        whatsappText: `Hi BE BLUSH Ambur, I would like to enquire about ${airSvc?.name || 'Airbrush Luxe Bridal Couture'} (${airPrice}) for my wedding date.`,
      },
      {
        id: 'pre-bridal',
        tabLabel: isTa ? 'ப்ரீ-பிரைடல்' : 'Pre-Bridal Glow',
        tabPrice: preBridalPrice,
        kicker: isTa ? 'திருமணத்திற்கு முந்தைய சரும பராமரிப்பு' : 'PRE-WEDDING SKIN & BODY PREP',
        title: preBridalSvc
          ? getLocalizedServiceName(preBridalSvc, lang)
          : isTa
            ? 'ப்ரீ-பிரைடல் க்ளோ & கொரியன் ஹைட்ரா'
            : 'Pre-Bridal Glow & Glass-Skin Prep',
        priceDisplay: preBridalPrice,
        duration: isTa ? '90 நிமிடங்கள் – 2 மணி நேரம்' : '90 Mins – 2 Hours',
        image: HOME_IMAGES.hydraSpa,
        imageAlt: 'Korean Glass Skin and HydraFacial Pre-Bridal ritual at BE BLUSH Ambur',
        summary: isTa
          ? 'திருமணத்திற்கு 7–15 நாட்களுக்கு முன் சருமத்தை பளபளப்பாகவும் மென்மையாகவும் மாற்றும் கொரியன் ஹைட்ரா மற்றும் டி-டான் சிகிச்சை.'
          : 'Prepare your skin 7–15 days ahead of the wedding with Korean glass-skin hydration, full-body de-tan, and soothing spa grooming.',
        inclusions: isTa
          ? [
              'கொரியன் கிளாஸ் ஸ்கின் / ஹைட்ரா ஃபேஷியல் சிகிச்சை',
              'முகம், கழுத்து & கைகளுக்கான டி-டான் பளபளப்பு',
              'த்ரெடிங், மென்மையான ரோல்-ஆன் வாக்ஸ் & பெடிக்யூர் தேர்வு',
              'திருமண நாளுக்கான தனிப்பட்ட சரும பராமரிப்பு வழிகாட்டி',
            ]
          : [
              'Korean Glass-Skin / HydraFacial deep radiance treatment',
              'Face, neck & arms brightening de-tan therapy',
              'Hygienic Roll-On waxing, brow shaping & spa pedicure options',
              'Custom bridal skin-prep timeline before Muhurtham',
            ],
        bookingId: 'sk-bridal-facial',
        bookingName: preBridalSvc?.name || 'Pre-Bridal Glow Facial',
        whatsappText: `Hi BE BLUSH Ambur, I would like to book ${preBridalSvc?.name || 'Pre-Bridal Glow & Skin Prep'} (${preBridalPrice}).`,
      },
      {
        id: 'saree-prepleat',
        tabLabel: isTa ? 'புடவை ப்ரீ-ப்ளீட்' : 'Saree Pre-Pleating',
        tabPrice: sareePrice,
        kicker: isTa ? 'காஞ்சிபுரம் பட்டுப் புடவை நிபுணத்துவம்' : 'KANCHIPURAM DRAPING STUDIO',
        title: sareeSvc
          ? getLocalizedServiceName(sareeSvc, lang)
          : isTa
            ? 'பட்டுப் புடவை ப்ரீ-ப்ளீட்டிங் & டிராப்பிங்'
            : 'Saree Pre-Pleating & Box-Folding',
        priceDisplay: sareePrice,
        duration: isTa ? '30 – 45 நிமிடங்கள்' : '30 – 45 Mins',
        image: sareeDrapeImg,
        imageAlt: 'Crisp South Indian Kanchipuram saree pre-pleating and temple jewellery styling',
        summary: isTa
          ? 'திருமண நாளில் 5 நிமிடத்தில் நேர்த்தியாக அணியும் வகையில் காஞ்சிபுரம் பட்டுப் புடவைகளை ஸ்டீம் அயர்னிங் & பாக்ஸ்-ஃபோல்டிங் செய்கிறோம்.'
          : 'Crisp steam-ironed box-folding and slim waist pleating for heavy Kanchipuram silks so you drape effortlessly in under 5 minutes.',
        inclusions: isTa
          ? [
              'புடவை டிராப்பிங் | முழு ப்ரீ-ப்ளீட்டிங் & அயர்னிங்',
              'பட்டுப் புடவை ஃப்ளஃபி ப்ளீட்ஸ் & மடிப்பு',
              'மணப்பெண் மற்றும் குடும்ப உறுப்பினர்களுக்கான மொத்த ஆர்டர்கள்',
              'பாதுகாப்பான பட்டுப் பாதுகாப்பு & துல்லியமான மடிப்பு',
            ]
          : [
              'Studio Saree Draping & Full Pre-Pleating & Ironing',
              'Fluffy Bridal Saree Pleats & compact travel fold',
              'Ideal for brides, mothers, sisters & bridesmaid groups',
              'Silk-safe steam pressing for crisp, photo-ready pallu pleats',
            ],
        bookingId: 'sr-prepleating',
        bookingName: sareeSvc?.name || 'Saree Pre-Pleating',
        whatsappText: `Hi BE BLUSH Ambur, I would like to book ${sareeSvc?.name || 'Saree Pre-Pleating & Draping'} (${sareePrice}).`,
      },
    ];
  }, [isTa, lang, serviceById]);

  const activePackage =
    featuredPackages.find((pkg) => pkg.id === activeTabId) ?? featuredPackages[0];

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#13221B] pb-28 md:pb-16">
      {/* Deep Forest Emerald Bridal Hero with Shimmer Aura */}
      <section className="relative overflow-hidden emerald-sparkle-banner pt-[96px] sm:pt-[104px] md:pt-[116px] pb-10 md:pb-12 px-4 sm:px-6 lg:px-8 border-b border-[#D4AF37]/25">
        <GoldShimmerAura />
        <div className="relative z-10 max-w-5xl mx-auto">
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
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: LUXURY_EASE }}
            className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#E5C158] mb-2.5"
          >
            {isTa
              ? 'தென்னிந்திய மணப்பெண் அலங்கார நிலையம் • ஆம்பூர்'
              : 'SOUTH INDIAN BRIDAL ATELIER • AMBUR'}
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.06, ease: LUXURY_EASE }}
            className="font-editorial text-3xl sm:text-4xl md:text-5xl font-semibold text-white leading-tight max-w-2xl"
          >
            {isTa
              ? 'பாரம்பரிய முகூர்த்தம் & வரவேற்பு மணப்பெண் அலங்காரம்'
              : 'Timeless Muhurtham & Reception Artistry'}
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.14, ease: LUXURY_EASE }}
            className="mt-5 inline-flex flex-wrap items-center gap-2.5 px-4 py-2.5 bg-[#0A3122]/90 border border-[#D4AF37]/40 rounded-sm text-xs text-[#F4EFE6]"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#E5C158] shrink-0" />
            <span>
              {isTa
                ? `${formatHourLabel(studioSettings.bridalOpenHour)} முதல் முகூர்த்த ஸ்லாட்கள் • வியர்வை கலையாத HD & Airbrush அலங்காரம்`
                : `Early Morning Muhurtham Slots From ${formatHourLabel(studioSettings.bridalOpenHour)} • Sweat-Resistant HD & Airbrush`}
            </span>
          </motion.div>
        </div>
      </section>

      {/* Interactive 4-Tab Bridal Package Selector */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 md:pt-10">
        {/* Scrollable Package Tabs with Sliding Gold Fill */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
          {featuredPackages.map((pkg) => {
            const isActive = pkg.id === activePackage.id;
            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() => setActiveTabId(pkg.id)}
                className={`relative min-h-[46px] px-4 py-2 rounded-sm text-left transition-colors cursor-pointer border shrink-0 overflow-hidden ${
                  isActive
                    ? 'border-[#D4AF37] text-[#062619]'
                    : 'bg-white text-[#13221B] border-[#E2D7C5] hover:border-[#D4AF37]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="bridal-tab-pill"
                    transition={LUXURY_SPRING}
                    className="absolute inset-0 metallic-gold-btn"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 block text-xs font-bold tracking-[0.04em] whitespace-nowrap">
                  {pkg.tabLabel}
                </span>
                <span
                  className={`relative z-10 block text-[11px] tabular-nums mt-0.5 ${
                    isActive ? 'text-[#062619]/85 font-semibold' : 'text-[#6B7670]'
                  }`}
                >
                  {pkg.tabPrice}
                </span>
              </button>
            );
          })}
        </div>

        {/* Animated Package Showcase Card Transition */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activePackage.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: LUXURY_EASE }}
            className="mt-4 bg-white border border-[#E2D7C5] rounded-sm overflow-hidden grid grid-cols-1 md:grid-cols-12 shadow-[0_18px_42px_-28px_rgba(6,38,25,0.2)]"
          >
            {/* Portrait Image */}
            <div className="md:col-span-5 relative aspect-[4/3] md:aspect-auto md:min-h-[420px] bg-[#062619] overflow-hidden">
              <ResilientImage
                src={activePackage.image}
                alt={activePackage.imageAlt}
                fallbackTitle={activePackage.title}
                className="w-full h-full object-cover object-top transition-transform duration-700 ease-out hover:scale-[1.04]"
              />
              <div className="absolute bottom-3 left-3 bg-[#062619]/92 border border-[#D4AF37]/45 px-3 py-1.5 rounded-sm text-[11px] font-semibold text-[#E5C158] inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>{activePackage.duration}</span>
              </div>
            </div>

            {/* Package Details */}
            <div className="md:col-span-7 p-5 sm:p-7 flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9E7828] mb-1.5">
                  {activePackage.kicker}
                </p>
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#13221B] leading-tight">
                    {activePackage.title}
                  </h2>
                  <span className="font-editorial text-2xl sm:text-3xl font-bold text-[#062619] tabular-nums">
                    {activePackage.priceDisplay}
                  </span>
                </div>

                <p className="text-sm text-[#4E5852] leading-relaxed mb-5">
                  {activePackage.summary}
                </p>

                <ul className="space-y-2.5 mb-6">
                  {activePackage.inclusions.map((point, idx) => (
                    <motion.li
                      key={point}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.25, delay: 0.06 + idx * 0.045, ease: LUXURY_EASE }}
                      className="flex items-start gap-2.5 text-sm text-[#13221B]"
                    >
                      <Check className="w-4 h-4 text-[#9E7828] shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>

              {/* Dual Bridal CTAs */}
              <div className="pt-4 border-t border-[#EAE2D4] flex flex-col sm:flex-row gap-2.5">
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() =>
                    onOpenBooking(activePackage.bookingId, activePackage.bookingName)
                  }
                  className="metallic-gold-btn luxury-gold-cta min-h-[46px] flex-1 px-5 py-2.5 rounded-sm text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Calendar className="w-4 h-4" />
                  <span>{isTa ? 'மணப்பெண் ஸ்லாட் புக் செய்க' : 'BOOK BRIDAL SLOT'}</span>
                  <ArrowRight className="w-4 h-4" />
                </motion.button>

                <motion.a
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  href={`https://wa.me/${studioSettings.whatsappNumber}?text=${encodeURIComponent(
                    activePackage.whatsappText
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[46px] px-5 py-2.5 rounded-sm border border-[#062619] text-[#062619] hover:bg-[#062619] hover:text-[#E5C158] text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{isTa ? 'வாட்ஸ்அப்பில் கேட்க' : 'ASK ON WHATSAPP'}</span>
                </motion.a>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Smoothly Animated Expandable Full 6-Tier Bridal Makeup Drawer */}
        <div className="mt-6 bg-white border border-[#E2D7C5] rounded-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAllTiers((prev) => !prev)}
            aria-expanded={showAllTiers}
            className="w-full min-h-[56px] px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#FAF8F4] transition-colors cursor-pointer"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9E7828]">
                {isTa ? 'முழு மணப்பெண் பட்டியல்' : 'COMPLETE BRIDAL MENU'}
              </p>
              <p className="font-editorial text-xl font-semibold text-[#13221B] mt-0.5">
                {isTa
                  ? `அனைத்து ${visibleBridalTiers.length} மணப்பெண் அலங்கார நிலைகளையும் பார்க்கவும் (${bridalTierRange})`
                  : `View All ${visibleBridalTiers.length} Bridal Makeup Tiers (${bridalTierRange})`}
              </p>
            </div>
            <motion.span
              animate={{ rotate: showAllTiers ? 180 : 0 }}
              transition={{ duration: 0.24, ease: LUXURY_EASE }}
              className="w-9 h-9 rounded-sm bg-[#FAF8F4] border border-[#E2D7C5] flex items-center justify-center text-[#062619] shrink-0"
            >
              <ChevronDown className="w-4 h-4" />
            </motion.span>
          </button>

          <AnimatePresence initial={false}>
            {showAllTiers && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: LUXURY_EASE }}
                className="overflow-hidden border-t border-[#E2D7C5]"
              >
                <div className="divide-y divide-[#EFE8DC]">
                  {visibleBridalTiers.map((tier) => (
                    <div
                      key={tier.id}
                      className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF8F4]/70 transition-colors"
                    >
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#13221B]">{tier.name}</h3>
                        <p className="text-xs text-[#4E5852] mt-0.5">{tier.finishNote}</p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <span className="font-editorial text-xl font-bold text-[#062619] tabular-nums">
                          {tier.priceDisplay}
                        </span>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          onClick={() => onOpenBooking(tier.bookingId, tier.name)}
                          className="metallic-gold-btn min-h-[38px] px-3.5 py-1.5 rounded-sm text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>{isTa ? 'புக்' : 'Book'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </motion.button>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Subtle Secondary Link to Full 115+ Services Menu */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-4 bg-[#F4EFE6] border border-[#E2D7C5] rounded-sm">
          <p className="text-xs sm:text-sm text-[#4E5852] text-center sm:text-left">
            {isTa
              ? `குடும்ப உறுப்பினர்களுக்கான பார்ட்டி மேக்கப், ஹேர் ஸ்டைலிங் & ${publishedServices.length}+ சலூன் சேவைகளைப் பார்க்கவா?`
              : 'Need party makeup, guest saree draping, or pre-wedding salon grooming?'}
          </p>
          <button
            type="button"
            onClick={onOpenServices}
            className="text-xs font-bold uppercase tracking-[0.14em] text-[#062619] hover:text-[#9E7828] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <span>
              {isTa
                ? `${publishedServices.length}+ சேவைகளைப் பார்க்க`
                : `Explore ${publishedServices.length}+ Services`}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
};
