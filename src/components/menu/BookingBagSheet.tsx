import React, { useEffect } from 'react';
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
} from 'lucide-react';
import {
  EnrichedMenuServiceItem,
  formatEstimatedDuration,
} from '../../data/serviceMenuData';
import { calculateRequiredSlots } from '../../lib/bookingService';
import { LUXURY_EASE } from '../EditorialMotion';
import { useScrollChromeVisibility } from '../../hooks/useScrollChromeVisibility';

interface BookingBagSheetProps {
  selectedItems: EnrichedMenuServiceItem[];
  quickAddOns: EnrichedMenuServiceItem[];
  estimatedTotal: number;
  totalMinutes: number;
  hasOnwardsItem: boolean;
  whatsappMessage: string;
  bagOpen: boolean;
  onSetBagOpen: (open: boolean) => void;
  onToggleItem: (id: string) => void;
  onClearAll: () => void;
  onProceedBooking: () => void;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export const BookingBagSheet: React.FC<BookingBagSheetProps> = ({
  selectedItems,
  quickAddOns,
  estimatedTotal,
  totalMinutes,
  hasOnwardsItem,
  whatsappMessage,
  bagOpen,
  onSetBagOpen,
  onToggleItem,
  onClearAll,
  onProceedBooking,
}) => {
  const requiredSlots = calculateRequiredSlots(totalMinutes);
  const { chromeVisible } = useScrollChromeVisibility();

  useEffect(() => {
    if (!bagOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSetBagOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bagOpen, onSetBagOpen]);

  return (
    <>
      {/* Animated Floating Booking Bag Dock (Appears when 1+ services selected) */}
      <AnimatePresence>
        {selectedItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 28 }}
            transition={{ duration: 0.28, ease: LUXURY_EASE }}
            aria-live="polite"
            className={`fixed left-3 right-3 sm:left-6 sm:right-6 md:bottom-5 z-40 max-w-[1160px] mx-auto transition-[bottom] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              chromeVisible ? 'bottom-[68px]' : 'bottom-3'
            }`}
          >
            <div className="bg-[#002823]/98 backdrop-blur-md text-[#f8f5ec] border border-[#d6ad45]/50 shadow-[0_18px_42px_rgba(0,22,18,0.45)] px-3.5 sm:px-5 py-2.5 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
              {/* Left: Animated Count Badge + Live Total, Duration & Auto Slot Count */}
              <button
                type="button"
                onClick={() => onSetBagOpen(true)}
                className="flex items-center justify-between sm:justify-start gap-3.5 text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="relative w-11 h-11 rounded-xl bg-[#002b26] border border-[#d6ad45]/40 flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-5 h-5 text-[#d6ad45]" />
                    <motion.span
                      key={selectedItems.length}
                      initial={{ scale: 0.7 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.22, ease: LUXURY_EASE }}
                      className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#d6ad45] text-[#003b35] text-[11px] font-bold flex items-center justify-center tabular-nums"
                    >
                      {selectedItems.length}
                    </motion.span>
                  </div>

                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-serif-display text-lg sm:text-xl font-bold text-white tabular-nums">
                        {formatInr(estimatedTotal)}
                      </span>
                      {hasOnwardsItem && (
                        <span className="text-[11px] text-[#b7c7b5]">onwards</span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#b7c7b5] tabular-nums">
                      <span>
                        {selectedItems.length}{' '}
                        {selectedItems.length === 1 ? 'service' : 'services'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[#d6ad45] font-medium">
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
                          : `Auto-holds ${requiredSlots} consecutive slots`}
                      </motion.span>
                    </div>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#d6ad45] group-hover:text-white transition-colors sm:ml-2 shrink-0">
                  <span>Review Bag</span>
                  <ChevronUp className="w-4 h-4" />
                </span>
              </button>

              {/* Right: Quick WhatsApp + Book Live Slot */}
              <div className="flex items-center gap-2.5">
                <a
                  href={`https://wa.me/918825438080?text=${encodeURIComponent(whatsappMessage)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[44px] px-4 py-2 rounded-full border border-[#b7c7b5]/40 hover:border-[#d6ad45] text-[#f8f5ec] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-[#d6ad45]" />
                  <span>WhatsApp</span>
                </a>

                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onProceedBooking}
                  className="min-h-[44px] flex-1 sm:flex-initial px-5 py-2 rounded-full bg-[#d6ad45] hover:bg-[#c59b34] text-[#003b35] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <CalendarCheck className="w-4 h-4" />
                  <span>
                    {requiredSlots > 1 ? `Book ${requiredSlots} Slots` : 'Book Live Slot'}
                  </span>
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Animated Slide-Up Booking Bag Review Sheet */}
      <AnimatePresence>
        {bagOpen && selectedItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => onSetBagOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-bag-title"
            className="fixed inset-0 z-50 bg-[#002b26]/70 backdrop-blur-xs flex items-end justify-center p-0 sm:p-4"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.34, ease: LUXURY_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-surface rounded-t-3xl sm:rounded-3xl border border-[#d6ad45]/35 shadow-2xl overflow-hidden max-h-[88vh] flex flex-col"
            >
              {/* Luxury Emerald Sheet Header */}
              <div className="bg-[#003b35] text-[#f8f5ec] px-5 sm:px-7 py-5 border-b border-[#d6ad45]/25">
                <div className="w-10 h-1 rounded-full bg-[#d6ad45]/45 mx-auto mb-3 sm:hidden" />
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#d6ad45] font-semibold">
                      BE BLUSH Salon Visit Summary
                    </p>
                    <h3
                      id="booking-bag-title"
                      className="font-serif-display text-2xl font-semibold text-white mt-0.5"
                    >
                      Your Booking Bag
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSetBagOpen(false)}
                    aria-label="Close booking bag"
                    className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-[#f8f5ec] cursor-pointer transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="mt-4 pt-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm tabular-nums">
                  <span className="text-[#b7c7b5]">
                    {selectedItems.length}{' '}
                    {selectedItems.length === 1 ? 'selected service' : 'selected services'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#d6ad45] font-medium">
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

              {/* Scrollable Selected Items & Low-Cost Add-On Suggestions */}
              <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-7 py-5 space-y-5">
                {/* Smart Duration Slot-Allocation Callout */}
                <div
                  className={`rounded-2xl px-4 py-3 border text-xs leading-relaxed ${
                    requiredSlots > 1
                      ? 'bg-[#f7eccd]/75 border-[#d6ad45]/60 text-[#003b35]'
                      : 'bg-surface-container-low border-outline-variant/50 text-on-surface-variant'
                  }`}
                >
                  {requiredSlots > 1 ? (
                    <span>
                      <strong className="font-semibold">Automatic Multi-Slot Hold:</strong> Your
                      selected services total{' '}
                      <strong className="tabular-nums">{formatEstimatedDuration(totalMinutes)}</strong>{' '}
                      (crossing the 1 hr 15 min grace window), so picking any start hour will
                      automatically reserve{' '}
                      <strong className="tabular-nums">{requiredSlots} back-to-back hours</strong>{' '}
                      for an unhurried visit.
                    </span>
                  ) : (
                    <span>
                      <strong className="text-on-surface font-semibold">Single-Slot Fit:</strong>{' '}
                      Fits comfortably inside <strong className="text-on-surface">1 hourly slot</strong>{' '}
                      (visits up to 1 hr 15 min use 1 slot; crossing 1 hr 15 min automatically adds
                      the next consecutive hour).
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-xs font-semibold uppercase tracking-[0.12em] text-on-surface-variant">
                      Chosen Services
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClearAll();
                        onSetBagOpen(false);
                      }}
                      className="text-xs font-semibold text-error hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear Bag</span>
                    </button>
                  </div>

                  <ul className="bg-surface-container-lowest rounded-2xl border border-outline-variant/55 divide-y divide-outline-variant/35 overflow-hidden">
                    {selectedItems.map((item) => (
                      <li
                        key={item.id}
                        className="px-4 py-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-on-surface leading-snug">
                            {item.name}
                          </p>
                          <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                            {[
                              item.qualifier,
                              item.categoryLabel,
                              `Est. ${item.estimatedMinutes} min`,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-sm font-semibold text-primary tabular-nums">
                            {item.priceDisplay}
                          </span>
                          <button
                            type="button"
                            onClick={() => onToggleItem(item.id)}
                            aria-label={`Remove ${item.name}`}
                            className="w-9 h-9 rounded-full hover:bg-error-container text-on-surface-variant hover:text-error flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Optional Low-Cost Everyday Add-On Suggestions */}
                {quickAddOns.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-tertiary mb-2.5">
                      Quick Low-Cost Add-Ons (Optional)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {quickAddOns.map((addon) => (
                        <button
                          key={addon.id}
                          type="button"
                          onClick={() => onToggleItem(addon.id)}
                          className="text-left p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/55 hover:border-[#d6ad45] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-on-surface truncate">
                              {addon.name}
                            </p>
                            <p className="text-[11px] text-on-surface-variant tabular-nums mt-0.5">
                              {addon.priceDisplay} · ~{addon.estimatedMinutes}m
                            </p>
                          </div>
                          <span className="w-7 h-7 rounded-full bg-surface-container-low text-primary flex items-center justify-center shrink-0">
                            <Plus className="w-3.5 h-3.5" />
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Sheet Sticky Footer Actions */}
              <div className="bg-surface-container-lowest border-t border-outline-variant/50 px-5 sm:px-7 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-on-surface-variant block tabular-nums">
                    Estimated Total ({formatEstimatedDuration(totalMinutes)} ·{' '}
                    <strong className="text-on-surface">
                      {requiredSlots === 1 ? '1 slot' : `${requiredSlots} consecutive slots`}
                    </strong>
                    )
                  </span>
                  <span className="font-serif-display text-2xl font-bold text-primary tabular-nums">
                    {formatInr(estimatedTotal)}
                    {hasOnwardsItem && (
                      <span className="text-xs font-sans font-normal text-on-surface-variant ml-1.5">
                        onwards
                      </span>
                    )}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <a
                    href={`https://wa.me/918825438080?text=${encodeURIComponent(whatsappMessage)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[46px] px-4 py-2.5 rounded-full border border-primary/30 hover:border-primary text-primary text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4 text-secondary" />
                    <span>WhatsApp List</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      onSetBagOpen(false);
                      onProceedBooking();
                    }}
                    className="min-h-[46px] flex-1 sm:flex-initial px-6 py-2.5 rounded-full bg-[#d6ad45] hover:bg-[#c59b34] text-[#003b35] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <CalendarCheck className="w-4 h-4" />
                    <span>
                      {requiredSlots > 1 ? `Book ${requiredSlots} Consecutive Slots` : 'Book Live Slot'}
                    </span>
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
