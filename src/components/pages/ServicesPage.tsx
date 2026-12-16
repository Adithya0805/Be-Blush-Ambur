import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  Clock,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import type { PortalLanguage } from '../../onboarding/types';
import {
  EnrichedMenuServiceItem,
  WaxingVariantId,
  formatEstimatedDuration,
} from '../../data/serviceMenuData';
import {
  formatServicePriceLocalized,
  getLocalizedServiceBenefit,
  getLocalizedServiceName,
  usePublishedServicesCatalog,
} from '../../lib/servicesCatalog';
import { EditorialReveal, GoldShimmerAura, LUXURY_EASE, LUXURY_SPRING } from '../EditorialMotion';

interface ServicesPageProps {
  lang: PortalLanguage;
  onBackHome: () => void;
  selectedBagIds: string[];
  onToggleBagItem: (id: string) => void;
  onOpenBag: () => void;
}

type MobileMenuTab =
  | 'all'
  | 'threading-wax'
  | 'facials'
  | 'hair'
  | 'saree'
  | 'hands-nails'
  | 'bridal-combos';

interface CategoryGroupDef {
  id: Exclude<MobileMenuTab, 'all'>;
  enTitle: string;
  taTitle: string;
  enSubtitle: string;
  taSubtitle: string;
}

const CATEGORY_GROUPS: CategoryGroupDef[] = [
  {
    id: 'threading-wax',
    enTitle: 'Threading & Waxing',
    taTitle: 'த்ரெடிங் & வாக்ஸிங்',
    enSubtitle: 'Precision brow shaping, facial threading, hot wax, flavour wax & roll-on',
    taSubtitle: 'புருவம் வடிவமைப்பு, ஹாட் வாக்ஸ், ஃபிளேவர் & ரோல்-ஆன் வாக்ஸ்',
  },
  {
    id: 'facials',
    enTitle: 'Facials, Clean-Ups & Korean Hydra Glow',
    taTitle: 'ஃபேஷியல், கிளீன்-அப் & கொரியன் ஹைட்ரா',
    enSubtitle: 'Glass-skin clinical rituals, D-tan, whitening & bridal radiance facials',
    taSubtitle: 'கிளாஸ்-ஸ்கின் ஃபேஷியல், டி-டான் & மணப்பெண் முகப் பொலிவு சிகிச்சைகள்',
  },
  {
    id: 'hair',
    enTitle: 'Hair Cuts, Spa & Keratin Care',
    taTitle: 'முடி வெட்டுதல், ஸ்பா & கெராட்டின்',
    enSubtitle: 'Layer cuts, deep nourishing spas, smoothing, Botox & Keratin rituals',
    taSubtitle: 'ஹேர்கட், ஹேர் ஸ்பா, ஸ்மூத்தனிங் & கெராட்டின் சிகிச்சைகள்',
  },
  {
    id: 'saree',
    enTitle: 'Saree Pre-Pleating & Draping',
    taTitle: 'புடவை ப்ரீ-ப்ளீட்டிங் & கட்டுதல்',
    enSubtitle: 'Kanchipuram silk box-folding, steam ironing & bridal draping',
    taSubtitle: 'காஞ்சிபுரம் பட்டுப் புடவை பாக்ஸ்-ப்ளீட்டிங் & மணப்பெண் டிராப்பிங்',
  },
  {
    id: 'hands-nails',
    enTitle: 'Manicure, Pedicure & Nail Art',
    taTitle: 'கை, கால் பராமரிப்பு & நெயில் ஆர்ட்',
    enSubtitle: 'Spa manicure, crystal pedicure, gel polish & bridal nail extensions',
    taSubtitle: 'ஸ்பா மெனிக்யூர், பெடிக்யூர் & மணப்பெண் நெயில் ஆர்ட்',
  },
  {
    id: 'bridal-combos',
    enTitle: 'Bridal Makeup & Studio Add-Ons',
    taTitle: 'மணப்பெண் அலங்காரம் & சிறப்பு சேவைகள்',
    enSubtitle: 'Classic, HD, Signature, Dewy, Airbrush bridal & styling add-ons',
    taSubtitle: 'கிளாசிக், HD, சிக்னேச்சர் & ஏர்பிரஷ் மணப்பெண் அலங்காரம்',
  },
];

function resolveItemGroup(item: EnrichedMenuServiceItem): Exclude<MobileMenuTab, 'all'> {
  const subLower = item.subgroupTitle.toLowerCase();
  const isWax = Boolean(item.waxingVariant) || subLower.includes('wax');
  const isSaree = item.id.startsWith('sr-') || subLower.includes('saree');
  const isHairDo = item.id.startsWith('hd-') || subLower.includes('hair do');

  if (item.categoryId === 'threading' || isWax) return 'threading-wax';
  if (item.categoryId === 'skincare' && !isWax) return 'facials';
  if (item.categoryId === 'hair' || item.categoryId === 'spa' || isHairDo) return 'hair';
  if (isSaree) return 'saree';
  if (item.categoryId === 'handfoot' || item.categoryId === 'nailart') return 'hands-nails';
  return 'bridal-combos';
}

export const ServicesPage: React.FC<ServicesPageProps> = ({
  lang,
  onBackHome,
  selectedBagIds,
  onToggleBagItem,
  onOpenBag,
}) => {
  const isTa = lang === 'ta';
  const publishedServices = usePublishedServicesCatalog();
  const [activeTab, setActiveTab] = useState<MobileMenuTab>('all');
  const [waxVariant, setWaxVariant] = useState<'all' | WaxingVariantId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const tabs: Array<{ id: MobileMenuTab; label: string }> = useMemo(
    () => [
      { id: 'all', label: isTa ? 'அனைத்து வகைகள்' : 'All Categories' },
      { id: 'threading-wax', label: isTa ? 'த்ரெடிங் & வாக்ஸிங்' : 'Threading & Waxing' },
      { id: 'facials', label: isTa ? 'ஃபேஷியல் & ஹைட்ரா' : 'Facials & Hydra Glow' },
      { id: 'hair', label: isTa ? 'முடி & கெராட்டின்' : 'Hair & Keratin' },
      { id: 'saree', label: isTa ? 'புடவை கட்டுதல்' : 'Saree Draping' },
      { id: 'hands-nails', label: isTa ? 'கை, கால் & நெயில்' : 'Hands, Feet & Nails' },
      { id: 'bridal-combos', label: isTa ? 'மணப்பெண் & காம்போ' : 'Bridal & Combos' },
    ],
    [isTa]
  );

  const waxTabs: Array<{ id: 'all' | WaxingVariantId; label: string }> = useMemo(
    () => [
      { id: 'all', label: isTa ? 'அனைத்து வாக்ஸ்' : 'All Waxing' },
      { id: 'hot', label: isTa ? 'ஹாட் வாக்ஸ்' : 'Hot Wax' },
      { id: 'flavour', label: isTa ? 'ஃபிளேவர் வாக்ஸ்' : 'Flavour Wax' },
      { id: 'rollon', label: isTa ? 'ரோல்-ஆன்' : 'Roll-On' },
    ],
    [isTa]
  );

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedServices.filter((item) => {
      const group = resolveItemGroup(item);
      if (!q && activeTab !== 'all' && group !== activeTab) {
        return false;
      }
      if (
        !q &&
        activeTab === 'threading-wax' &&
        waxVariant !== 'all' &&
        item.waxingVariant &&
        item.waxingVariant !== waxVariant
      ) {
        return false;
      }
      if (
        !q &&
        activeTab === 'threading-wax' &&
        waxVariant !== 'all' &&
        !item.waxingVariant
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.nameTa && item.nameTa.toLowerCase().includes(q)) ||
        item.subgroupTitle.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q) ||
        (item.qualifier && item.qualifier.toLowerCase().includes(q)) ||
        (item.benefitHint && item.benefitHint.toLowerCase().includes(q)) ||
        item.priceDisplay.toLowerCase().includes(q)
      );
    });
  }, [publishedServices, activeTab, waxVariant, searchQuery]);

  // Group filtered services under full, clearly visible Category Headings
  const groupedSections = useMemo(() => {
    const map = new Map<Exclude<MobileMenuTab, 'all'>, EnrichedMenuServiceItem[]>();
    for (const item of filteredServices) {
      const groupId = resolveItemGroup(item);
      const list = map.get(groupId) ?? [];
      list.push(item);
      map.set(groupId, list);
    }
    return CATEGORY_GROUPS.filter((g) => (map.get(g.id)?.length ?? 0) > 0).map((g) => ({
      group: g,
      items: map.get(g.id) ?? [],
    }));
  }, [filteredServices]);

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#13221B] pb-36 md:pb-24">
      {/* Compact Deep Forest Emerald Hero Header with Back Button & Shimmer Aura */}
      <section className="relative overflow-hidden emerald-sparkle-banner pt-[96px] sm:pt-[104px] md:pt-[118px] pb-8 md:pb-10 px-4 sm:px-6 lg:px-8 border-b border-[#D4AF37]/25">
        <GoldShimmerAura />
        <div className="relative z-10 max-w-6xl mx-auto">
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

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: LUXURY_EASE }}
              className="min-w-0"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E5C158] mb-2">
                {isTa
                  ? 'வெளிப்படையான ஆம்பூர் கட்டணப் பட்டியல்'
                  : 'TRANSPARENT AMBUR RATE CARD'}
              </p>
              <h1 className="font-editorial text-[clamp(1.8rem,6.2vw,3rem)] font-semibold text-white leading-[1.14] break-words">
                {isTa ? 'சலூன் & மணப்பெண் சேவைப் பட்டியல்' : 'Salon & Bridal Service Menu'}
              </h1>
              <p className="text-sm text-[#D8E2DC] mt-2 max-w-xl leading-relaxed">
                {isTa
                  ? `${publishedServices.length} சேவைகள் • உங்கள் விருப்ப சேவைகளை பையில் சேர்த்து ஒரே நேரத்தில் முன்பதிவு செய்யுங்கள்`
                  : `${publishedServices.length} treatments • Add your chosen treatments to your Bag and confirm together in Booking`}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12, ease: LUXURY_EASE }}
              className="flex items-center gap-2.5 text-xs text-[#E5C158] shrink-0"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>
                {isTa
                  ? 'சேவைகளைத் தேர்ந்தெடுத்து பையில் (+ Add to Bag) சேர்க்கவும்'
                  : 'Select services with + Add to Bag to see live total & time'}
              </span>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Search & Full-Visibility Category Filter Bar (Wraps cleanly so every Category Name is 100% visible) */}
      <div className="bg-[#FAF8F4] border-b border-[#E2D7C5]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-3.5">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#6B7670] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isTa
                  ? 'ஃபேஷியல், வாக்ஸிங், கெராட்டின், புடவை கட்டுதல் தேடவும்...'
                  : 'Search facial, waxing, keratin, saree draping...'
              }
              aria-label={isTa ? 'சேவைகளைத் தேடுங்கள்' : 'Search salon services'}
              className="w-full h-11 pl-10 pr-10 bg-white border border-[#D9CEBC] focus:border-[#062619] rounded-sm text-sm text-[#13221B] placeholder:text-[#7A847E] outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#6B7670] hover:text-[#062619] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Wrapped Full-Name Category Tabs so NONE are cut off on screen */}
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#9E7828] mb-2">
              {isTa ? 'சேவை வகைகள்' : 'Browse by Category'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id && !searchQuery.trim();
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveTab(tab.id);
                      if (tab.id !== 'threading-wax') setWaxVariant('all');
                    }}
                    className={`relative min-h-[38px] px-3.5 py-1.5 rounded-sm text-xs font-semibold tracking-[0.04em] transition-colors cursor-pointer border overflow-hidden ${
                      isActive
                        ? 'border-[#D4AF37] text-[#062619]'
                        : 'bg-white text-[#13221B] border-[#E2D7C5] hover:border-[#D4AF37]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="services-tab-pill"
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

          {/* Compact Waxing Variant Sub-Filter when Threading & Wax is active */}
          {activeTab === 'threading-wax' && !searchQuery.trim() && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: LUXURY_EASE }}
              className="flex flex-wrap items-center gap-2 pt-1"
            >
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6B7670] shrink-0">
                {isTa ? 'வாக்ஸ் வகை:' : 'Waxing Type:'}
              </span>
              {waxTabs.map((wt) => {
                const active = waxVariant === wt.id;
                return (
                  <button
                    key={wt.id}
                    type="button"
                    onClick={() => setWaxVariant(wt.id)}
                    className={`relative min-h-[32px] px-3 py-1 rounded-sm text-[11px] font-semibold transition-colors cursor-pointer border overflow-hidden ${
                      active
                        ? 'border-[#062619] text-[#E5C158]'
                        : 'bg-[#F4EFE6] text-[#4E5852] border-[#E2D7C5] hover:border-[#062619]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="services-wax-pill"
                        transition={LUXURY_SPRING}
                        className="absolute inset-0 bg-[#062619]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{wt.label}</span>
                  </button>
                );
              })}
            </motion.div>
          )}
        </div>
      </div>

      {/* Results Count + Full Category Heading Sections + Bag-Only Service Cards */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 md:pt-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <p className="text-xs font-medium text-[#4E5852] tabular-nums">
            {isTa
              ? `${filteredServices.length} சேவைகள் காட்டப்படுகின்றன`
              : `Showing ${filteredServices.length} ${
                  filteredServices.length === 1 ? 'treatment' : 'treatments'
                }`}
            {searchQuery.trim() ? ` for “${searchQuery.trim()}”` : ''}
          </p>

          {selectedBagIds.length > 0 && (
            <motion.button
              key={selectedBagIds.length}
              type="button"
              initial={{ scale: 0.94 }}
              animate={{ scale: 1 }}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.95 }}
              transition={LUXURY_SPRING}
              onClick={onOpenBag}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#062619] text-[#E5C158] border border-[#D4AF37]/50 text-xs font-semibold cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>
                {isTa
                  ? `பையைப் பார் (${selectedBagIds.length})`
                  : `View Bag (${selectedBagIds.length})`}
              </span>
            </motion.button>
          )}
        </div>

        <AnimatePresence mode="wait">
          {groupedSections.length === 0 ? (
            <motion.div
              key="services-empty"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: LUXURY_EASE }}
              className="bg-white border border-[#E2D7C5] rounded-sm p-10 text-center"
            >
              <p className="font-editorial text-2xl font-semibold text-[#13221B] mb-2">
                {isTa ? 'சேவைகள் எதுவும் கிடைக்கவில்லை' : 'No matching treatments found'}
              </p>
              <p className="text-sm text-[#4E5852] mb-5">
                {isTa
                  ? 'வேறு வார்த்தையை முயற்சிக்கவும் அல்லது முழு பட்டியலைப் பார்க்கவும்.'
                  : 'Try another search term or browse the complete service menu.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveTab('all');
                  setWaxVariant('all');
                }}
                className="metallic-gold-btn min-h-[44px] px-6 py-2.5 rounded-sm text-xs font-bold uppercase tracking-[0.16em] cursor-pointer"
              >
                {isTa ? 'அனைத்து சேவைகளையும் காட்டு' : 'Show All Services'}
              </button>
            </motion.div>
          ) : (
            <motion.div
              key={`${activeTab}-${waxVariant}-${searchQuery.trim() ? 'search' : 'browse'}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.26, ease: LUXURY_EASE }}
              className="space-y-10"
            >
              {groupedSections.map(({ group, items }) => (
                <div key={group.id} className="space-y-4">
                  {/* Prominent Full Category Heading Banner */}
                  <EditorialReveal y={12} className="border-l-[3px] border-[#D4AF37] pl-3.5 py-0.5 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E2D7C5] pb-3">
                    <div className="min-w-0">
                      <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#062619] leading-tight break-words">
                        {isTa ? group.taTitle : group.enTitle}
                      </h2>
                      <p className="text-xs sm:text-[13px] text-[#4E5852] mt-1 leading-relaxed">
                        {isTa ? group.taSubtitle : group.enSubtitle}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9E7828] tabular-nums shrink-0">
                      {items.length} {items.length === 1 ? (isTa ? 'சேவை' : 'item') : (isTa ? 'சேவைகள்' : 'items')}
                    </span>
                  </EditorialReveal>

                  {/* Service Cards Grid (No Book Button — Clean Add-to-Bag Experience) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-3.5">
                    {items.map((item) => {
                      const inBag = selectedBagIds.includes(item.id);
                      return (
                        <motion.div
                          key={item.id}
                          whileHover={{ y: -2 }}
                          transition={{ duration: 0.18, ease: LUXURY_EASE }}
                          className={`bg-white border rounded-sm px-4 py-3.5 flex flex-col gap-3 transition-all ${
                            inBag
                              ? 'border-[#D4AF37] ring-1 ring-[#D4AF37]/35 bg-[#FFFDF8] shadow-[0_10px_24px_-16px_rgba(6,38,25,0.22)]'
                              : 'border-[#E2D7C5] hover:border-[#C59A38] hover:shadow-[0_10px_24px_-18px_rgba(6,38,25,0.18)]'
                          }`}
                        >
                          {/* Row 1: Full Unclipped Service Heading + Exact INR Price */}
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <h3 className="text-[15px] sm:text-base font-semibold text-[#13221B] leading-snug break-words">
                                {getLocalizedServiceName(item, lang)}
                              </h3>
                              {getLocalizedServiceBenefit(item, lang) && (
                                <p className="text-xs text-[#6B7670] mt-0.5 leading-snug">
                                  {getLocalizedServiceBenefit(item, lang)}
                                </p>
                              )}
                            </div>
                            <span className="font-editorial text-lg sm:text-xl font-bold text-[#062619] tabular-nums whitespace-nowrap shrink-0">
                              {formatServicePriceLocalized(
                                item.price,
                                Boolean(item.isOnwards),
                                lang
                              )}
                            </span>
                          </div>

                          {/* Row 2: Duration / Qualifier + Add to Bag Button (No Book CTA in list) */}
                          <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#F2ECE1]">
                            <div className="min-w-0 flex-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#4E5852]">
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Clock className="w-3.5 h-3.5 text-[#9E7828] shrink-0" />
                                {formatEstimatedDuration(item.estimatedMinutes)}
                              </span>
                              {item.qualifier && (
                                <>
                                  <span aria-hidden="true">•</span>
                                  <span className="break-words">{item.qualifier}</span>
                                </>
                              )}
                            </div>

                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.92 }}
                              onClick={() => onToggleBagItem(item.id)}
                              aria-pressed={inBag}
                              className={`min-h-[40px] px-4 py-2 rounded-sm border inline-flex items-center justify-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                                inBag
                                  ? 'bg-[#062619] border-[#062619] text-[#E5C158]'
                                  : 'metallic-gold-btn luxury-gold-cta border-[#D4AF37]'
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
                                    <Check className="w-4 h-4 shrink-0" />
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
                                    <Plus className="w-4 h-4 shrink-0" />
                                  </motion.span>
                                )}
                              </AnimatePresence>
                              <span>
                                {inBag
                                  ? isTa
                                    ? 'பையில் உள்ளது'
                                    : 'Added to Bag'
                                  : isTa
                                    ? 'பையில் சேர்'
                                    : 'Add to Bag'}
                              </span>
                            </motion.button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
};
