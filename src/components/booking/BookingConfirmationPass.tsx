import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircle,
  PhoneCall,
} from 'lucide-react';
import {
  BookingRecord,
  buildClientHoldWhatsAppUrl,
  formatDurationCompact,
  formatPrettyDate,
  formatReminderTimestamp,
  formatSlotRange,
  getBookingSlotCount,
  getChairLabel,
  PublicBookingWhatsAppResult,
} from '../../lib/bookingService';
import { LUXURY_EASE } from '../EditorialMotion';
import type { PortalLanguage } from '../../onboarding/types';
import { SITE_COPY } from '../../data/siteI18n';

interface BookingConfirmationPassProps {
  lang: PortalLanguage;
  booking: BookingRecord;
  whatsappResult: PublicBookingWhatsAppResult | null;
  onBookAnother: () => void;
  onOpenManageBooking?: (prefillRef: string, prefillPhone: string) => void;
}

export const BookingConfirmationPass: React.FC<BookingConfirmationPassProps> = ({
  lang,
  booking,
  whatsappResult,
  onBookAnother,
  onOpenManageBooking,
}) => {
  const copy = SITE_COPY[lang];
  const [copied, setCopied] = useState(false);

  const ticketSlots = getBookingSlotCount(booking);
  const chairLabel = getChairLabel(booking.chairId, lang);
  const whatsappUrl =
    whatsappResult?.whatsappUrl ||
    buildClientHoldWhatsAppUrl({
      referenceCode: booking.referenceCode,
      customerName: booking.customerName,
      customerPhone: booking.customerPhone,
      chairId: booking.chairId,
      serviceName: booking.serviceName,
      priceLabel: booking.priceLabel,
      date: booking.date,
      hour: booking.hour,
      slotCount: ticketSlots,
      estimatedMinutes: booking.estimatedMinutes,
      notes: booking.notes,
    });

  const isSentViaApi = whatsappResult?.deliveredVia === 'api';

  const handleCopySummary = async () => {
    const text =
      whatsappResult?.messageText ||
      `BE BLUSH Appointment Ref ${booking.referenceCode} — ${booking.serviceName} (${chairLabel}) on ${formatPrettyDate(
        booking.date
      )} (${formatSlotRange(booking.hour, ticketSlots)}) · Pay at Studio`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <motion.section
      key={booking.id}
      initial={{ opacity: 0, y: 16, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.42, ease: LUXURY_EASE }}
      aria-live="polite"
      className="mb-12 bg-white border border-[#d6ad45]/75 overflow-hidden shadow-[0_28px_68px_-28px_rgba(0,40,35,0.24)]"
    >
      {/* Top Emerald Luxury Pass Header with Animated Champagne Sheen */}
      <div className="relative overflow-hidden bg-[#002823] text-white px-6 sm:px-9 py-6 sm:py-8 border-b border-[#d6ad45]/35">
        <motion.div
          aria-hidden="true"
          initial={{ x: '-100%', opacity: 0 }}
          animate={{ x: '130%', opacity: [0, 0.35, 0] }}
          transition={{ duration: 1.5, ease: LUXURY_EASE, delay: 0.18 }}
          className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-[#e6c770]/30 to-transparent skew-x-[-18deg]"
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] font-semibold text-[#e6c770] mb-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {isSentViaApi
                  ? 'Slot Reserved · WhatsApp API Delivered'
                  : copy.booking.confirmedBadge}
              </span>
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-white leading-tight">
              {copy.booking.confirmedTitle}, {booking.customerName}
            </h2>
          </div>

          <div className="md:text-right tabular-nums">
            <span className="block text-[10px] uppercase tracking-[0.2em] text-[#b7c7b5]">
              Booking Reference
            </span>
            <span className="font-editorial text-2xl sm:text-3xl font-semibold text-[#e6c770] tracking-wide">
              {booking.referenceCode}
            </span>
          </div>
        </div>
      </div>

      {/* Main Pass Body */}
      <div className="p-6 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <p className="text-sm sm:text-[15px] text-on-surface-variant leading-relaxed">
            Your <strong className="text-on-surface font-semibold">{chairLabel}</strong> window{' '}
            <strong className="text-on-surface font-semibold">
              {formatPrettyDate(booking.date)} · {formatSlotRange(booking.hour, ticketSlots)}
            </strong>
            {ticketSlots > 1 && (
              <span>
                {' '}
                ({ticketSlots} consecutive slots · ~{formatDurationCompact(booking.estimatedMinutes)}
                )
              </span>
            )}{' '}
            is now locked live in our studio calendar.{' '}
            {isSentViaApi
              ? 'An official WhatsApp confirmation message has been dispatched to your number.'
              : 'Tap the WhatsApp button now to send your reserved slot directly to our Ambur studio desk for instant confirmation.'}
          </p>

          {/* Architectural Details Ledger */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FAF7F4] p-5 border border-outline-variant/50 text-sm tabular-nums">
            <div>
              <span className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant block mb-0.5">
                Service &amp; Chair
              </span>
              <span className="font-semibold text-on-surface block">
                {booking.serviceName} ({booking.priceLabel})
              </span>
              <span className="text-xs text-[#8c6b1c] font-semibold">{chairLabel}</span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant block mb-0.5">
                Reserved Window
              </span>
              <span className="font-semibold text-[#003b35] block">
                {formatSlotRange(booking.hour, ticketSlots)}{' '}
                {ticketSlots > 1 ? `(${ticketSlots} slots)` : '(1 slot)'}
              </span>
              <span className="text-xs text-on-surface-variant">
                No Advance Fee · Pay at Studio
              </span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant block mb-0.5">
                Guest WhatsApp
              </span>
              <span className="font-medium text-on-surface">+{booking.customerPhone}</span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant block mb-0.5">
                Studio Location
              </span>
              <a
                href="https://www.google.com/maps/search/?api=1&query=S.K.+Road+Krishnapuram+Ambur+Tamil+Nadu+635802"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#003b35] hover:underline"
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>S.K. Road, Krishnapuram</span>
              </a>
            </div>
          </div>

          {/* Prominent WhatsApp Send Action + Copy Summary */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <motion.a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.985 }}
              transition={{ duration: 0.18, ease: LUXURY_EASE }}
              className="luxury-gold-cta flex-1 min-h-[52px] px-6 py-3.5 bg-[#d6ad45] hover:bg-[#c59b34] text-[#002823] text-xs sm:text-[13px] uppercase tracking-[0.15em] font-semibold inline-flex items-center justify-center gap-2.5 shadow-sm"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>
                {isSentViaApi
                  ? 'Open Studio WhatsApp Chat'
                  : lang === 'ta'
                  ? 'வாட்ஸ்அப்பில் முன்பதிவை அனுப்பவும்'
                  : 'Send Booking on WhatsApp Now'}
              </span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </motion.a>

            <button
              type="button"
              onClick={handleCopySummary}
              className="min-h-[52px] px-5 py-3 border border-outline-variant/75 hover:border-[#003b35] text-on-surface text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#003b35]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-on-surface-variant" />
                  <span>Copy Summary</span>
                </>
              )}
            </button>
          </div>

          <p className="text-xs text-on-surface-variant leading-relaxed">
            Save your Reference Code (<strong className="text-on-surface">{booking.referenceCode}</strong>) — you can reschedule or cancel online anytime up to 2 hours before your slot.
          </p>
        </div>

        {/* Right Side: WhatsApp Confirmation & Reminder Timeline */}
        <div className="lg:col-span-5 bg-[#FAF7F4] p-6 border border-outline-variant/50 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#003b35] mb-4">
              <Bell className="w-4 h-4 text-[#b38922]" />
              <span>WhatsApp Delivery Schedule</span>
            </div>
            <ul className="space-y-3.5 text-xs text-on-surface-variant tabular-nums">
              <li className="flex items-start justify-between gap-2 pb-3 border-b border-outline-variant/40">
                <div>
                  <span className="font-semibold text-on-surface block">
                    1. Booking Dispatch
                  </span>
                  <span>
                    {isSentViaApi
                      ? 'Delivered automatically via WhatsApp Cloud API'
                      : '1-tap pre-filled WhatsApp message to studio desk'}
                  </span>
                </div>
                <span className="text-[#003b35] font-semibold uppercase tracking-wider text-[10px] whitespace-nowrap mt-0.5">
                  {isSentViaApi ? 'Sent' : 'Ready'}
                </span>
              </li>
              <li className="flex items-start justify-between gap-2 pb-3 border-b border-outline-variant/40">
                <div>
                  <span className="font-semibold text-on-surface block">
                    2. 24-Hour Reminder
                  </span>
                  <span>{formatReminderTimestamp(booking.reminder24hDueAt)}</span>
                </div>
                <span className="text-[#8c6b1c] font-semibold uppercase tracking-wider text-[10px] whitespace-nowrap mt-0.5">
                  Queued
                </span>
              </li>
              <li className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-semibold text-on-surface block">
                    3. 2-Hour Reminder
                  </span>
                  <span>{formatReminderTimestamp(booking.reminder2hDueAt)}</span>
                </div>
                <span className="text-[#8c6b1c] font-semibold uppercase tracking-wider text-[10px] whitespace-nowrap mt-0.5">
                  Queued
                </span>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-2.5 pt-2 border-t border-outline-variant/40">
            {onOpenManageBooking && (
              <button
                type="button"
                onClick={() =>
                  onOpenManageBooking(booking.referenceCode, booking.customerPhone)
                }
                className="w-full min-h-[44px] px-4 py-2.5 bg-white border border-[#003b35]/45 hover:border-[#003b35] text-[#003b35] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <CalendarClock className="w-3.5 h-3.5" />
                <span>Manage / Reschedule This Slot</span>
              </button>
            )}
            <a
              href="tel:+918825438080"
              className="w-full min-h-[44px] px-4 py-2.5 bg-white border border-outline-variant/65 hover:border-[#003b35] text-on-surface text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors tabular-nums"
            >
              <PhoneCall className="w-3.5 h-3.5 text-[#003b35]" />
              <span>Call Studio +91 88254 38080</span>
            </a>
            <button
              type="button"
              onClick={onBookAnother}
              className="editorial-btn-outline w-full min-h-[44px] py-2.5 px-4 text-xs uppercase tracking-[0.16em] font-semibold cursor-pointer"
            >
              {copy.booking.bookAnotherCta}
            </button>
          </div>
        </div>
      </div>
    </motion.section>
  );
};
