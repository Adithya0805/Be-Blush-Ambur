import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Clock,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { PortalLanguage } from '../../onboarding/types';
import {
  ALL_MENU_SERVICES,
  EnrichedMenuServiceItem,
  WaxingVariantId,
  formatEstimatedDuration,
} from '../../data/serviceMenuData';
import type { SelectedMenuPayload } from '../SalonRateCard';
import { BookingBagSheet } from '../menu/BookingBagSheet';
import { calculateRequiredSlots } from '../../lib/bookingService';
import { GoldShimmerAura, LUXURY_EASE, LUXURY_SPRING } from '../EditorialMotion';

interface ServicesPageProps {
  lang: PortalLanguage;
  onBackHome: () => void;
  onOpenBooking: (preselectedService?: string, serviceDisplayName?: string) => void;
  onBookSelectedServices: (payload: SelectedMenuPayload) => void;
}

type MobileMenuTab =
  | 'all'
  | 'threading-wax'
  | 'facials'
  | 'hair'
  | 'saree'
  | 'hands-nails'
  | 'bridal-combos';

const QUICK_ADDON_PRIORITY_IDS = [
  'th-eyebrow',
  'th-upperlips',
  'dt-feet',
  'hf-cutfile',
  'wx-hot-underarms',
  'ad-blastdry',
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

function matchesMenuTab(item: EnrichedMenuServiceItem, tab: MobileMenuTab): boolean {
  if (tab === 'all') return true;
  const subLower = item.subgroupTitle.toLowerCase();
  const isWax = Boolean(item.waxingVariant) || subLower.includes('wax');
  const isSaree = item.id.startsWith('sr-') || subLower.includes('saree');
  const isHairDo = item.id.startsWith('hd-') || subLower.includes('hair do');

  switch (tab) {
    case 'threading-wax':
      return item.categoryId === 'threading' || isWax;
    case 'facials':
      return item.categoryId === 'skincare' && !isWax;
    case 'hair':
      return item.categoryId === 'hair' || item.categoryId === 'spa' || isHairDo;
    case 'saree':
      return isSaree;
    case 'hands-nails':
      return item.categoryId === 'handfoot' || item.categoryId === 'nailart';
    case 'bridal-combos':
      return (
        (item.categoryId === 'makeup' && !isSaree && !isHairDo) ||
        item.categoryId === 'additional'
      );
    default:
      return true;
  }
}

export const ServicesPage: React.FC<ServicesPageProps> = ({
  lang,
  onOpenBooking,
  onBookSelectedServices,
}) => {
  const isTa = lang === 'ta';
  const [activeTab, setActiveTab] = useState<MobileMenuTab>('all');
  const [waxVariant, setWaxVariant] = useState<'all' | WaxingVariantId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBagIds, setSelectedBagIds] = useState<string[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const tabs: Array<{ id: MobileMenuTab; label: string }> = useMemo(
    () => [
      { id: 'all', label: isTa ? 'அனைத்தும்' : 'All' },
      { id: 'threading-wax', label: isTa ? 'த்ரெடிங் & வாக்ஸ்' : 'Threading & Wax' },
      { id: 'facials', label: isTa ? 'ஃபேஷியல் & ஹைட்ரா' : 'Facials & Hydra' },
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
    return ALL_MENU_SERVICES.filter((item) => {
      if (!q && !matchesMenuTab(item, activeTab)) {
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
        item.subgroupTitle.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q) ||
        (item.qualifier && item.qualifier.toLowerCase().includes(q)) ||
        item.priceDisplay.toLowerCase().includes(q)
      );
    });
  }, [activeTab, waxVariant, searchQuery]);

  const selectedItems = useMemo(() => {
    const byId = new Map(ALL_MENU_SERVICES.map((item) => [item.id, item]));
    return selectedBagIds
      .map((id) => byId.get(id))
      .filter((item): item is EnrichedMenuServiceItem => Boolean(item));
  }, [selectedBagIds]);

  const estimatedTotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.price, 0),
    [selectedItems]
  );

  const totalMinutes = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.estimatedMinutes, 0),
    [selectedItems]
  );

  const hasOnwardsItem = useMemo(
    () => selectedItems.some((item) => item.isOnwards),
    [selectedItems]
  );

  const quickAddOns = useMemo(() => {
    return QUICK_ADDON_PRIORITY_IDS.filter((id) => !selectedBagIds.includes(id))
      .map((id) => ALL_MENU_SERVICES.find((item) => item.id === id))
      .filter((item): item is EnrichedMenuServiceItem => Boolean(item))
      .slice(0, 3);
  }, [selectedBagIds]);

  const whatsappMessage = useMemo(() => {
    if (selectedItems.length === 0) return '';
    const lines = selectedItems.map(
      (item, index) => `${index + 1}. ${item.name} (${item.priceDisplay})`
    );
    return [
      'Hi BE BLUSH Ambur, I would like to book the following services:',
      ...lines,
      `Estimated Total: ${formatInr(estimatedTotal)}${hasOnwardsItem ? ' onwards' : ''} (~${formatEstimatedDuration(totalMinutes)})`,
    ].join('\n');
  }, [selectedItems, estimatedTotal, hasOnwardsItem, totalMinutes]);

  const handleToggleBagItem = (id: string) => {
    setSelectedBagIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleProceedBagBooking = () => {
    if (selectedItems.length === 0) return;
    const primary = selectedItems[0];
    const summaryTitle =
      selectedItems.length === 1
        ? primary.name
        : `${primary.name} + ${selectedItems.length - 1} more`;
    const notesLines = selectedItems.map(
      (item) => `${item.name} (${item.priceDisplay})`
    );
    const slots = calculateRequiredSlots(totalMinutes);
    onBookSelectedServices({
      primaryServiceId: primary.id,
      notesSummary: `Selected Menu Services (${slots} slot${slots > 1 ? 's' : ''}): ${notesLines.join(', ')}`,
      estimatedMinutes: totalMinutes,
      selectedCount: selectedItems.length,
      estimatedTotalLabel: `${formatInr(estimatedTotal)}${hasOnwardsItem ? ' onwards' : ''}`,
      summaryTitle,
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#13221B] pb-28 md:pb-16">
      {/* Compact Deep Forest Emerald Hero Header with Shimmer Aura */}
      <section className="relative overflow-hidden emerald-sparkle-banner pt-[104px] sm:pt-[112px] md:pt-[124px] pb-8 md:pb-10 px-4 sm:px-6 lg:px-8 border-b border-[#D4AF37]/25">
        <GoldShimmerAura />
        <div className="relative z-10 max-w-6xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-4">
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
                ? '115+ சேவைகள் • சுகாதாரமான தனி அறைகள் • மறைமுக கட்டணங்கள் இல்லை'
                : '115+ treatments • Hygienic private suites • No hidden charges'}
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
                ? 'நேரடியாக 1-தட்டில் புக் செய்யவும் அல்லது + மூலம் சேர்க்கவும்'
                : 'Tap Book directly, or tap + to bundle multiple services'}
            </span>
          </motion.div>
        </div>
      </section>

      {/* Sticky Search & Category Filter Bar — Calibrated Exactly to Responsive Header Height */}
      <div className="sticky top-[68px] sm:top-[74px] md:top-[82px] z-30 bg-[#FAF8F4]/96 backdrop-blur-md border-b border-[#E2D7C5]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 space-y-3">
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

          {/* Horizontal Scrollable Category Tabs with Sliding Gold Highlight */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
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
                  className={`relative min-h-[38px] px-3.5 py-1.5 rounded-sm text-xs font-semibold tracking-[0.06em] whitespace-nowrap transition-colors cursor-pointer border overflow-hidden ${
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

          {/* Compact Waxing Variant Sub-Filter when Threading & Wax is active */}
          {activeTab === 'threading-wax' && !searchQuery.trim() && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: LUXURY_EASE }}
              className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-0.5"
            >
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6B7670] shrink-0">
                {isTa ? 'வாக்ஸ் வகை:' : 'Waxing:'}
              </span>
              {waxTabs.map((wt) => {
                const active = waxVariant === wt.id;
                return (
                  <button
                    key={wt.id}
                    type="button"
                    onClick={() => setWaxVariant(wt.id)}
                    className={`min-h-[32px] px-3 py-1 rounded-sm text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                      active
                        ? 'bg-[#062619] text-[#E5C158] border-[#062619]'
                        : 'bg-[#F4EFE6] text-[#4E5852] border-[#E2D7C5] hover:border-[#062619]'
                    }`}
                  >
                    {wt.label}
                  </button>
                );
              })}
            </motion.div>
          )}
        </div>
      </div>

      {/* Results Count + Animated Service Cards Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 md:pt-8">
        <div className="flex items-center justify-between gap-3 mb-4">
          <p className="text-xs font-medium text-[#4E5852] tabular-nums">
            {isTa
              ? `${filteredServices.length} சேவைகள் காட்டப்படுகின்றன`
              : `Showing ${filteredServices.length} ${
                  filteredServices.length === 1 ? 'treatment' : 'treatments'
                }`}
            {searchQuery.trim() ? ` for “${searchQuery.trim()}”` : ''}
          </p>

          {selectedBagIds.length > 0 && (
            <button
              type="button"
              onClick={() => setBagOpen(true)}
              className="text-xs font-semibold text-[#062619] underline decoration-[#D4AF37] underline-offset-4 cursor-pointer"
            >
              {isTa
                ? `பையில் உள்ளவை (${selectedBagIds.length})`
                : `View Bag (${selectedBagIds.length})`}
            </button>
          )}
        </div>

        {filteredServices.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white border border-[#E2D7C5] rounded-sm p-10 text-center"
          >
            <p className="font-editorial text-2xl font-semibold text-[#13221B] mb-2">
              {isTa ? 'சேவைகள் எதுவும் கிடைக்கவில்லை' : 'No matching treatments found'}
            </p>
            <p className="text-sm text-[#4E5852] mb-5">
              {isTa
                ? 'வேறு வார்த்தையை முயற்சிக்கவும் அல்லது முழு பட்டியலைப் பார்க்கவும்.'
                : 'Try another search term or browse the complete 115+ service menu.'}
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-3.5">
            {filteredServices.map((item) => {
              const inBag = selectedBagIds.includes(item.id);
              return (
                <motion.div
                  key={item.id}
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.18, ease: LUXURY_EASE }}
                  className={`bg-white border rounded-sm px-4 py-3.5 flex flex-col gap-3 transition-all ${
                    inBag
                      ? 'border-[#D4AF37] ring-1 ring-[#D4AF37]/30 shadow-[0_10px_24px_-16px_rgba(6,38,25,0.22)]'
                      : 'border-[#E2D7C5] hover:border-[#C59A38] hover:shadow-[0_10px_24px_-18px_rgba(6,38,25,0.18)]'
                  }`}
                >
                  {/* Row 1: Full Unclipped Service Heading + Exact INR Price */}
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-[15px] sm:text-base font-semibold text-[#13221B] leading-snug break-words flex-1 min-w-0">
                      {item.name}
                    </h2>
                    <span className="font-editorial text-lg sm:text-xl font-bold text-[#062619] tabular-nums whitespace-nowrap shrink-0">
                      {item.priceDisplay}
                    </span>
                  </div>

                  {/* Row 2: Duration / Qualifier + Bag Toggle + Direct 1-Tap Book CTA */}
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

                    <div className="flex items-center gap-2 shrink-0">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.86 }}
                        onClick={() => handleToggleBagItem(item.id)}
                        aria-label={
                          inBag
                            ? `Remove ${item.name} from booking bag`
                            : `Add ${item.name} to multi-service bag`
                        }
                        title={inBag ? 'Added to bag' : 'Add to multi-service bag'}
                        className={`h-10 px-2.5 rounded-sm border inline-flex items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer shrink-0 ${
                          inBag
                            ? 'bg-[#062619] border-[#062619] text-[#E5C158]'
                            : 'bg-[#FAF8F4] border-[#D9CEBC] text-[#13221B] hover:border-[#062619]'
                        }`}
                      >
                        {inBag ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                        <span className="hidden sm:inline">{inBag ? (isTa ? 'சேர்க்கப்பட்டது' : 'In Bag') : (isTa ? 'பை' : 'Bag')}</span>
                      </motion.button>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        onClick={() => onOpenBooking(item.id, item.name)}
                        className="metallic-gold-btn luxury-gold-cta min-h-[40px] px-4 py-2 rounded-sm text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <span>{isTa ? 'புக்' : 'Book'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* Portaled Multi-Service Bag Floating Dock & Review Sheet */}
      <BookingBagSheet
        selectedItems={selectedItems}
        quickAddOns={quickAddOns}
        estimatedTotal={estimatedTotal}
        totalMinutes={totalMinutes}
        hasOnwardsItem={hasOnwardsItem}
        whatsappMessage={whatsappMessage}
        bagOpen={bagOpen}
        onSetBagOpen={setBagOpen}
        onToggleItem={handleToggleBagItem}
        onClearAll={() => setSelectedBagIds([])}
        onProceedBooking={handleProceedBagBooking}
      />
    </div>
  );
};
