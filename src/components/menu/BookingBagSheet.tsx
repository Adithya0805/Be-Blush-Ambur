import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ShoppingBag,
  X,
  Clock,
  Plus,
  CalendarCheck,
  MessageCircle,
  ChevronUp,
  Trash2,
  Sparkles,
} from 'lucide-react';
import {
  EnrichedMenuServiceItem,
  formatEstimatedDuration,
} from '../../data/serviceMenuData';
import {
  formatServicePriceLocalized,
  getLocalizedCategoryLabel,
  getLocalizedServiceName,
} from '../../lib/servicesCatalog';
import { calculateRequiredSlots, validateBookingDurationMinutes } from '../../lib/bookingService';
import { useStudioSettings } from '../../lib/studioSettings';
import type { PortalLanguage } from '../../onboarding/types';
import { GoldShimmerAura, LUXURY_EASE } from '../EditorialMotion';

interface BookingBagSheetProps {
  lang?: PortalLanguage;
  selectedItems: EnrichedMenuServiceItem[];
  quickAddOns: EnrichedMenuServiceItem[];
  estimatedTotal: number;
  totalMinutes: number;
  hasOnwardsItem: boolean;
  whatsappMessage: string;
  bagOpen: boolean;
  isOnBookingPage?: boolean;
  onSetBagOpen: (open: boolean) => void;
  onToggleItem: (id: string) => void;
  onClearAll: () => void;
  onProceedBooking: () => void;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export const BookingBagSheet: React.FC<BookingBagSheetProps> = ({
  lang = 'en',
  selectedItems,
  quickAddOns,
  estimatedTotal,
  totalMinutes,
  hasOnwardsItem,
  whatsappMessage,
  bagOpen,
  isOnBookingPage = false,
  onSetBagOpen,
  onToggleItem,
  onClearAll,
  onProceedBooking,
}) => {
  const studioSettings = useStudioSettings();
  const durationValidation = validateBookingDurationMinutes(totalMinutes);
  const requiredSlots = calculateRequiredSlots(totalMinutes);

  useEffect(() => {
    if (!bagOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSetBagOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [bagOpen, onSetBagOpen]);

  if (typeof document === 'undefined') return null;

  const dockBottomClass = 'bottom-[max(0.75rem,env(safe-area-inset-bottom))] md:bottom-5';

  const primaryActionLabel = isOnBookingPage
    ? 'Confirm in Step 3'
    : requiredSlots > 1
      ? `Book ${requiredSlots} Slots`
      : 'Book Live Slot';

  return createPortal(
    <>
      {/* Animated Floating Booking Bag Dock — Only shown when bag has items and not on appointment page */}
      <AnimatePresence>
        {selectedItems.length > 0 && !isOnBookingPage && (
          <motion.div
            initial={{ opacity: 0, y: 36, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 340, damping: 28 }}
            aria-live="polite"
            className={`fixed left-3 right-3 sm:left-6 sm:right-6 ${dockBottomClass} z-[60] max-w-[1160px] mx-auto`}
          >
            <div className="bg-[#062619]/98 backdrop-blur-md text-[#FDFBF7] rounded-sm border border-[#D4AF37]/55 shadow-[0_18px_42px_rgba(4,24,16,0.56)] px-3.5 sm:px-5 py-2.5 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
              {/* Left: Animated Count Badge + Live Total, Duration & Auto Slot Count */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => onSetBagOpen(true)}
                className="flex items-center justify-between sm:justify-start gap-3.5 text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <motion.div
                    key={selectedItems.length}
                    initial={{ rotate: -10, scale: 0.9 }}
                    animate={{ rotate: 0, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                    className="relative w-11 h-11 rounded-sm bg-[#0B3524] border border-[#D4AF37]/50 flex items-center justify-center shrink-0 group-hover:border-[#E5C158] transition-colors"
                  >
                    <ShoppingBag className="w-5 h-5 text-[#E5C158]" />
                    <motion.span
                      key={`badge-${selectedItems.length}`}
                      initial={{ scale: 0.5 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 480, damping: 18 }}
                      className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-sm bg-[#D4AF37] text-[#062619] text-[11px] font-bold flex items-center justify-center tabular-nums"
                    >
                      {selectedItems.length}
                    </motion.span>
                  </motion.div>

                  <div>
                    <div className="flex items-baseline gap-2">
                      <motion.span
                        key={estimatedTotal}
                        initial={{ opacity: 0.6, y: -3 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.22, ease: LUXURY_EASE }}
                        className="font-editorial text-xl font-bold text-white tabular-nums"
                      >
                        {formatInr(estimatedTotal)}
                      </motion.span>
                      {hasOnwardsItem && (
                        <span className="text-[11px] text-[#C6D5CC]">onwards</span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#C6D5CC] tabular-nums">
                      <span>
                        {selectedItems.length}{' '}
                        {selectedItems.length === 1 ? 'service' : 'services'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[#E5C158] font-medium">
                        <Clock className="w-3 h-3" />
                        Est. {formatEstimatedDuration(totalMinutes)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <motion.span
                        key={requiredSlots}
                        initial={{ opacity: 0.5, y: -2 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.22, ease: LUXURY_EASE }}
                        className="font-semibold text-white"
                      >
                        {requiredSlots === 1
                          ? '1 slot'
                          : `Auto-holds ${requiredSlots} slots`}
                      </motion.span>
                    </div>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#E5C158] group-hover:text-white transition-colors sm:ml-2 shrink-0">
                  <span>Review Bag</span>
                  <motion.span
                    animate={{ y: [0, -2.5, 0] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <ChevronUp className="w-4 h-4" />
                  </motion.span>
                </span>
              </motion.button>

              {/* Right: High-Visibility Quick WhatsApp + Book Live Slot */}
              <div className="flex items-center gap-2">
                <motion.a
                  whileTap={{ scale: 0.96 }}
                  href={`https://wa.me/${studioSettings.whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[44px] px-3.5 py-2 rounded-sm bg-[#167A4B] hover:bg-[#1A8E58] border border-[#4AD991]/55 text-white text-xs font-bold uppercase tracking-[0.11em] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shadow-sm"
                >
                  <MessageCircle className="w-4 h-4 text-white shrink-0" />
                  <span>WhatsApp</span>
                </motion.a>

                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={onProceedBooking}
                  className="metallic-gold-btn luxury-gold-cta min-h-[44px] flex-1 sm:flex-initial px-4 py-2 rounded-sm text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <CalendarCheck className="w-4 h-4 shrink-0" />
                  <span>{primaryActionLabel}</span>
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full-Screen Animated Booking Bag Review Sheet (100% Full Viewport on Mobile/Tablet, Tall 92% Modal on Desktop) */}
      <AnimatePresence>
        {bagOpen && selectedItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: LUXURY_EASE }}
            onClick={() => onSetBagOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-bag-title"
            className="fixed inset-0 z-[99] w-full h-full bg-[#041810]/85 backdrop-blur-md flex items-stretch md:items-center justify-center p-0 md:p-6"
          >
            <motion.div
              initial={{ opacity: 0, y: 52, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 40, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 320, damping: 30, mass: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full h-full md:h-[92%] md:max-h-[880px] md:max-w-3xl bg-[#FAF8F4] md:rounded-sm border-0 md:border md:border-[#D4AF37]/55 shadow-[0_32px_90px_-20px_rgba(4,24,16,0.75)] overflow-hidden flex flex-col"
            >
              {/* Luxury Emerald Sheet Header with Shimmer */}
              <div className="relative bg-gradient-to-br from-[#062619] via-[#093221] to-[#062619] text-[#FDFBF7] px-5 sm:px-7 py-5 border-b border-[#D4AF37]/35 shrink-0 overflow-hidden">
                <GoldShimmerAura />
                <div className="relative z-10 flex items-start justify-between gap-4">
                  <motion.div
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.35, delay: 0.05, ease: LUXURY_EASE }}
                  >
                    <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[#E5C158] font-semibold">
                      <Sparkles className="w-3 h-3" />
                      <span>BE BLUSH Salon Visit Summary</span>
                    </p>
                    <h3
                      id="booking-bag-title"
                      className="font-editorial text-2xl sm:text-3xl font-semibold text-white mt-0.5"
                    >
                      Your Booking Bag
                    </h3>
                  </motion.div>

                  <motion.button
                    type="button"
                    whileHover={{ rotate: 90, scale: 1.06 }}
                    whileTap={{ scale: 0.88 }}
                    transition={{ duration: 0.2 }}
                    onClick={() => onSetBagOpen(false)}
                    aria-label="Close booking bag"
                    className="w-10 h-10 rounded-sm border border-[#D4AF37]/40 hover:border-[#E5C158] bg-[#0B3524]/70 hover:bg-[#0B3524] flex items-center justify-center text-[#FDFBF7] hover:text-[#E5C158] cursor-pointer transition-colors shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </motion.button>
                </div>

                <div className="relative z-10 mt-4 pt-3.5 border-t border-[#D4AF37]/25 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm tabular-nums">
                  <span className="text-[#C6D5CC]">
                    {selectedItems.length}{' '}
                    {selectedItems.length === 1 ? 'selected service' : 'selected services'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#E5C158] font-medium">
                    <Clock className="w-4 h-4" />
                    <span>
                      Est. {formatEstimatedDuration(totalMinutes)} ·{' '}
                      <strong className="text-white">
                        {requiredSlots === 1
                          ? '1 hourly slot'
                          : `${requiredSlots} consecutive slots`}
                      </strong>
                    </span>
                  </span>
                </div>
              </div>

              {/* Full-Height Scrollable Selected Items & Add-On Suggestions */}
              <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-7 py-5 space-y-5">
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.08, ease: LUXURY_EASE }}
                  className={`rounded-sm px-4 py-3 border text-xs leading-relaxed ${
                    requiredSlots > 1
                      ? 'bg-[#FAF4E4] border-[#D4AF37]/65 text-[#062619]'
                      : 'bg-white border-[#E2D7C5] text-[#4E5852]'
                  }`}
                >
                  {requiredSlots > 1 ? (
                    <span>
                      <strong className="font-semibold">Automatic Multi-Slot Hold:</strong> Your
                      selected services total{' '}
                      <strong className="tabular-nums">{formatEstimatedDuration(totalMinutes)}</strong>,
                      so picking any start hour will automatically reserve{' '}
                      <strong className="tabular-nums">{requiredSlots} back-to-back hours</strong>{' '}
                      for an unhurried visit.
                    </span>
                  ) : (
                    <span>
                      <strong className="text-[#13221B] font-semibold">Single-Slot Fit:</strong>{' '}
                      Fits comfortably inside <strong className="text-[#13221B]">1 hourly slot</strong>.
                    </span>
                  )}
                </motion.div>

                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#4E5852]">
                      Chosen Services
                    </span>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => {
                        onClearAll();
                        onSetBagOpen(false);
                      }}
                      className="text-xs font-semibold text-[#A62626] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear Bag</span>
                    </motion.button>
                  </div>

                  <ul className="bg-white rounded-sm border border-[#E2D7C5] divide-y divide-[#EFE8DC] overflow-hidden">
                    <AnimatePresence initial={false}>
                      {selectedItems.map((item, idx) => (
                        <motion.li
                          key={item.id}
                          layout
                          initial={{ opacity: 0, x: -12 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 24, height: 0 }}
                          transition={{
                            duration: 0.24,
                            delay: Math.min(idx * 0.035, 0.2),
                            ease: LUXURY_EASE,
                          }}
                          className="px-4 py-3.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-[#13221B] leading-snug">
                              {getLocalizedServiceName(item, lang)}
                            </p>
                            <p className="text-xs text-[#4E5852] mt-0.5 tabular-nums">
                              {[
                                item.qualifier,
                                getLocalizedCategoryLabel(item.categoryId, item.categoryLabel, lang),
                                lang === 'ta' ? `சுமார் ${item.estimatedMinutes} நிமி.` : `Est. ${item.estimatedMinutes} min`,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-editorial text-lg font-bold text-[#062619] tabular-nums">
                              {formatServicePriceLocalized(item.price, Boolean(item.isOnwards), lang)}
                            </span>
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.85 }}
                              onClick={() => onToggleItem(item.id)}
                              aria-label={`Remove ${getLocalizedServiceName(item, lang)}`}
                              className="w-9 h-9 rounded-sm hover:bg-[#FEF2F2] text-[#4E5852] hover:text-[#A62626] flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </motion.button>
                          </div>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                </div>

                {quickAddOns.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.32, delay: 0.14, ease: LUXURY_EASE }}
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9E7828] mb-2.5">
                      Quick Low-Cost Add-Ons (Optional)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {quickAddOns.map((addon) => (
                        <motion.button
                          key={addon.id}
                          type="button"
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.96 }}
                          onClick={() => onToggleItem(addon.id)}
                          className="text-left p-3 rounded-sm bg-white border border-[#E2D7C5] hover:border-[#D4AF37] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#13221B] truncate">
                              {getLocalizedServiceName(addon, lang)}
                            </p>
                            <p className="text-[11px] text-[#4E5852] tabular-nums mt-0.5">
                              {formatServicePriceLocalized(addon.price, Boolean(addon.isOnwards), lang)} · ~{addon.estimatedMinutes}m
                            </p>
                          </div>
                          <span className="w-7 h-7 rounded-sm bg-[#FAF8F4] border border-[#E2D7C5] text-[#062619] flex items-center justify-center shrink-0">
                            <Plus className="w-3.5 h-3.5" />
                          </span>
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Sheet Sticky Footer Actions */}
              {!durationValidation.valid && durationValidation.reason === 'exceeds_max_duration' && (
                <div className="mx-5 sm:mx-7 mb-2 rounded-sm border border-[#D4AF37]/60 bg-[#FFF9EB] px-3.5 py-2.5 text-xs text-[#6B4E16]">
                  {lang === 'ta' ? durationValidation.messageTa : durationValidation.messageEn}
                </div>
              )}
              <div className="bg-white border-t border-[#E2D7C5] px-5 sm:px-7 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
                <div>
                  <span className="text-xs text-[#4E5852] block tabular-nums">
                    Estimated Total ({formatEstimatedDuration(totalMinutes)} ·{' '}
                    <strong className="text-[#13221B]">
                      {requiredSlots === 1 ? '1 slot' : `${requiredSlots} consecutive slots`}
                    </strong>
                    )
                  </span>
                  <motion.span
                    key={estimatedTotal}
                    initial={{ opacity: 0.6, y: -3 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, ease: LUXURY_EASE }}
                    className="font-editorial text-2xl font-bold text-[#062619] tabular-nums inline-block"
                  >
                    {formatInr(estimatedTotal)}
                    {hasOnwardsItem && (
                      <span className="text-xs font-sans font-normal text-[#4E5852] ml-1.5">
                        onwards
                      </span>
                    )}
                  </motion.span>
                </div>

                <div className="flex items-center gap-2.5">
                  <motion.a
                    whileTap={{ scale: 0.96 }}
                    href={`https://wa.me/${studioSettings.whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[48px] px-4 py-2.5 rounded-sm bg-[#167A4B] hover:bg-[#1A8E58] text-white text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shadow-sm"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>WhatsApp List</span>
                  </motion.a>

                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      onSetBagOpen(false);
                      onProceedBooking();
                    }}
                    className="metallic-gold-btn luxury-gold-cta min-h-[48px] flex-1 sm:flex-initial px-6 py-2.5 rounded-sm text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <CalendarCheck className="w-4 h-4 shrink-0" />
                    <span>{primaryActionLabel}</span>
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>,
    document.body
  );
};
