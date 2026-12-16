import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  CalendarClock,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircle,
  PhoneCall,
  Radio,
  XCircle,
} from 'lucide-react';
import {
  BookingRecord,
  BookingStatus,
  buildClientHoldWhatsAppUrl,
  downloadBookingCalendarIcs,
  formatDurationCompact,
  formatPrettyDate,
  formatSlotRange,
  getBookingSlotCount,
  getChairLabel,
  getCustomerBookingStatusInfo,
  isSlotLockExpired,
  subscribeBookingPass,
} from '../../lib/bookingService';
import { LUXURY_EASE } from '../EditorialMotion';
import { toTelHref, useStudioSettings } from '../../lib/studioSettings';
import type { PortalLanguage } from '../../onboarding/types';
import { SITE_COPY } from '../../data/siteI18n';

interface BookingConfirmationPassProps {
  lang: PortalLanguage;
  booking: BookingRecord;
  onBookAnother: () => void;
  onOpenManageBooking?: (prefillRef: string, prefillPhone: string) => void;
}

export const BookingConfirmationPass: React.FC<BookingConfirmationPassProps> = ({
  lang,
  booking,
  onBookAnother,
  onOpenManageBooking,
}) => {
  const studioSettings = useStudioSettings();
  const copy = SITE_COPY[lang];
  const [copied, setCopied] = useState(false);
  const [liveStatus, setLiveStatus] = useState<BookingStatus>(booking.status);
  const [liveExpiresAtMs, setLiveExpiresAtMs] = useState<number | null | undefined>(
    booking.expiresAtMs
  );
  const [liveDate, setLiveDate] = useState(booking.date);
  const [liveHour, setLiveHour] = useState(booking.hour);
  const [liveSlotCount, setLiveSlotCount] = useState(getBookingSlotCount(booking));
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setLiveStatus(booking.status);
    setLiveExpiresAtMs(booking.expiresAtMs);
    setLiveDate(booking.date);
    setLiveHour(booking.hour);
    setLiveSlotCount(getBookingSlotCount(booking));
  }, [booking]);

  useEffect(() => {
    if (!booking.passKey) return;
    const unsub = subscribeBookingPass(
      booking.passKey,
      (pass) => {
        if (!pass) return;
        setLiveStatus(pass.status);
        setLiveExpiresAtMs(pass.expiresAtMs);
        setLiveDate(pass.date);
        setLiveHour(pass.hour);
        setLiveSlotCount(pass.slotCount);
      },
      () => {}
    );
    return () => unsub();
  }, [booking.passKey]);

  useEffect(() => {
    if (liveStatus !== 'held') return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [liveStatus]);

  const isExpiredHold = isSlotLockExpired(
    { status: liveStatus === 'held' ? 'held' : 'confirmed', expiresAtMs: liveExpiresAtMs },
    nowMs
  );
  const statusInfo = getCustomerBookingStatusInfo(liveStatus, lang, isExpiredHold);
  const chairLabel = getChairLabel(booking.chairId, lang);

  const whatsappUrl = buildClientHoldWhatsAppUrl({
    referenceCode: booking.referenceCode,
    customerName: booking.customerName,
    customerPhone: booking.customerPhone,
    chairId: booking.chairId,
    serviceName: booking.serviceName,
    priceLabel: booking.priceLabel,
    date: liveDate,
    hour: liveHour,
    slotCount: liveSlotCount,
    estimatedMinutes: booking.estimatedMinutes,
    notes: booking.notes,
    lang,
    whatsappNumber: studioSettings.whatsappNumber,
  });

  const expiresFormatted = liveExpiresAtMs
    ? new Date(liveExpiresAtMs).toLocaleTimeString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
    : '';

  const handleCopySummary = async () => {
    const text =
      lang === 'ta'
        ? `BE BLUSH முன்பதிவு எண் ${booking.referenceCode} — ${booking.serviceName} (${chairLabel}) · ${formatPrettyDate(
            liveDate
          )} (${formatSlotRange(liveHour, liveSlotCount)}) · நிலை: ${statusInfo.label}`
        : `BE BLUSH Booking Ref ${booking.referenceCode} — ${booking.serviceName} (${chairLabel}) on ${formatPrettyDate(
            liveDate
          )} (${formatSlotRange(liveHour, liveSlotCount)}) · Status: ${statusInfo.label} · Pay at Studio`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadIcs = () => {
    downloadBookingCalendarIcs({
      referenceCode: booking.referenceCode,
      customerName: booking.customerName,
      serviceName: booking.serviceName,
      chairId: booking.chairId,
      date: liveDate,
      hour: liveHour,
      slotCount: liveSlotCount,
      priceLabel: booking.priceLabel,
      notes: booking.notes,
      studioName: studioSettings.studioName,
      addressLine: studioSettings.addressLine,
      studioPhone: studioSettings.phonePrimary,
    });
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
      {/* Top Emerald Luxury Pass Header */}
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
            <p className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] font-semibold text-[#e6c770] mb-2">
              {statusInfo.tone === 'rejected' || statusInfo.tone === 'cancelled' ? (
                <XCircle className="w-4 h-4 text-[#f6a6a6]" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>
                {lang === 'ta' ? 'நேரடி முன்பதிவு பாஸ்' : 'Live Booking Pass'} ·{' '}
                {statusInfo.label}
              </span>
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-white leading-tight">
              {statusInfo.headline}, {booking.customerName}
            </h2>
          </div>

          <div className="md:text-right tabular-nums">
            <span className="block text-[10px] uppercase tracking-[0.2em] text-[#b7c7b5]">
              {lang === 'ta' ? 'முன்பதிவு எண்' : 'Booking Reference'}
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
          {/* Live Status Banner */}
          <div
            className={`p-4 border text-xs sm:text-sm leading-relaxed flex items-start gap-3 ${
              statusInfo.tone === 'confirmed'
                ? 'bg-[#eef6f2] border-[#167A4B]/40 text-[#062619]'
                : statusInfo.tone === 'rejected' ||
                  statusInfo.tone === 'cancelled' ||
                  statusInfo.tone === 'expired'
                ? 'bg-[#FEF2F2] border-[#A62626]/35 text-[#7F1D1D]'
                : 'bg-[#FAF4E4] border-[#d6ad45]/75 text-[#062619]'
            }`}
          >
            <Radio className="w-4 h-4 shrink-0 mt-0.5 text-[#9E7828]" />
            <div>
              <p className="font-semibold uppercase tracking-[0.14em] text-[11px] mb-1">
                {lang === 'ta' ? 'தற்போதைய நிலை: ' : 'Live Status: '}
                <span>{statusInfo.label}</span>
              </p>
              <p>{statusInfo.detail}</p>
              {liveStatus === 'held' && !isExpiredHold && expiresFormatted && (
                <p className="mt-1.5 text-[11px] font-semibold tabular-nums text-[#8c6b1c]">
                  {lang === 'ta'
                    ? `தற்காலிக ஒதுக்கீடு முடியும் நேரம்: ${expiresFormatted} (3 மணி நேரம்)`
                    : `Temporary hold valid until ${expiresFormatted} (3 hours)`}
                </p>
              )}
            </div>
          </div>

          {/* Architectural Details Ledger */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FAF7F4] p-5 border border-outline-variant/50 text-sm tabular-nums">
            <div>
              <span className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant block mb-0.5">
                {lang === 'ta' ? 'சேவை & இருக்கை' : 'Service & Chair'}
              </span>
              <span className="font-semibold text-on-surface block">
                {booking.serviceName} ({booking.priceLabel})
              </span>
              <span className="text-xs text-[#8c6b1c] font-semibold">
                {chairLabel} · ~{formatDurationCompact(booking.estimatedMinutes)}
              </span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant block mb-0.5">
                {lang === 'ta' ? 'தேதி & நேரம்' : 'Appointment Window'}
              </span>
              <span className="font-semibold text-[#003b35] block">
                {formatPrettyDate(liveDate)}
              </span>
              <span className="text-xs font-semibold text-on-surface">
                {formatSlotRange(liveHour, liveSlotCount)}{' '}
                {liveSlotCount > 1 ? `(${liveSlotCount} slots)` : ''}
              </span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant block mb-0.5">
                {lang === 'ta' ? 'கட்டணம்' : 'Payment Terms'}
              </span>
              <span className="font-medium text-on-surface">
                {lang === 'ta'
                  ? 'முன்பணம் இல்லை · ஸ்டுடியோவில் செலுத்தவும்'
                  : 'No Advance Fee · Pay at Studio'}
              </span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-[0.14em] text-on-surface-variant block mb-0.5">
                {lang === 'ta' ? 'ஸ்டுடியோ முகவரி' : 'Studio Location'}
              </span>
              <a
                href={studioSettings.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#003b35] hover:underline"
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>{studioSettings.cityShort}</span>
              </a>
            </div>
          </div>

          {/* Primary Actions: Send to salon on WhatsApp + Add to Calendar (.ics) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <motion.a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.985 }}
              transition={{ duration: 0.18, ease: LUXURY_EASE }}
              className="luxury-gold-cta min-h-[52px] px-5 py-3.5 bg-[#d6ad45] hover:bg-[#c59b34] text-[#002823] text-xs uppercase tracking-[0.13em] font-semibold inline-flex items-center justify-center gap-2 shadow-sm text-center"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'ta'
                  ? 'சலூனுக்கு வாட்ஸ்அப்பில் அனுப்பு'
                  : 'Send to salon on WhatsApp'}
              </span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </motion.a>

            <motion.button
              type="button"
              onClick={handleDownloadIcs}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.985 }}
              transition={{ duration: 0.18, ease: LUXURY_EASE }}
              className="min-h-[52px] px-5 py-3.5 bg-[#002823] hover:bg-[#003b35] text-[#e6c770] text-xs uppercase tracking-[0.13em] font-semibold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer text-center"
            >
              <CalendarPlus className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'ta'
                  ? 'காலண்டரில் சேர் (2 மணி அலர்ட்)'
                  : 'Add to Calendar (2-hr alert)'}
              </span>
            </motion.button>
          </div>

          <p className="text-xs text-on-surface-variant leading-relaxed">
            {lang === 'ta'
              ? `உங்கள் முன்பதிவு எண்ணை (${booking.referenceCode}) சேமிக்கவும். உங்கள் வருகைக்கு 2 மணி நேரத்திற்கு முன்பாகவே காலண்டர் நினைவூட்டல் (.ics) அலர்ட் தரும்.`
              : `Save your Reference Code (${booking.referenceCode}) to track live confirmation status or reschedule up to 2 hours before your slot. "Add to Calendar" saves an .ics reminder with a 2-hour alert directly on your device.`}
          </p>
        </div>

        {/* Right Side: Live Status & Actions Card */}
        <div className="lg:col-span-5 bg-[#FAF7F4] p-6 border border-outline-variant/50 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#003b35] mb-4">
              <Clock className="w-4 h-4 text-[#b38922]" />
              <span>{lang === 'ta' ? 'அடுத்த படிகள்' : 'What Happens Next'}</span>
            </div>
            <ul className="space-y-3.5 text-xs text-on-surface-variant">
              <li className="flex items-start justify-between gap-2 pb-3 border-b border-outline-variant/40">
                <div>
                  <span className="font-semibold text-on-surface block">
                    {lang === 'ta' ? '1. கோரிக்கை பெறப்பட்டது (3 மணி நேரம்)' : '1. Request received (3-hour hold)'}
                  </span>
                  <span>
                    {lang === 'ta'
                      ? 'உங்கள் நேரம் சலூன் நாட்காட்டியில் பாதுகாப்பாக உள்ளது.'
                      : 'Your slot lock is held live while the studio desk reviews it.'}
                  </span>
                </div>
                <span className="text-[#8c6b1c] font-semibold uppercase tracking-wider text-[10px] whitespace-nowrap mt-0.5">
                  {statusInfo.label}
                </span>
              </li>
              <li className="flex items-start justify-between gap-2 pb-3 border-b border-outline-variant/40">
                <div>
                  <span className="font-semibold text-on-surface block">
                    {lang === 'ta' ? '2. வாட்ஸ்அப்பில் பகிரவும்' : '2. Send to salon on WhatsApp'}
                  </span>
                  <span>
                    {lang === 'ta'
                      ? 'உடனடி உறுதிப்படுத்தலுக்கு வாட்ஸ்அப் செய்தியை அனுப்பவும்.'
                      : 'Tap the gold button to message S.K. Road desk with your booking ref.'}
                  </span>
                </div>
              </li>
              <li className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-semibold text-on-surface block">
                    {lang === 'ta' ? '3. காலண்டரில் சேர் (.ics)' : '3. Add to Calendar (.ics)'}
                  </span>
                  <span>
                    {lang === 'ta'
                      ? 'வருகைக்கு 2 மணி நேரம் முன் தானியங்கி நினைவூட்டல் அலர்ட்.'
                      : 'Includes studio address, ref code, and a 2-hour pre-visit alarm.'}
                  </span>
                </div>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-2.5 pt-2 border-t border-outline-variant/40">
            <button
              type="button"
              onClick={handleCopySummary}
              className="w-full min-h-[44px] px-4 py-2.5 bg-white border border-outline-variant/65 hover:border-[#003b35] text-on-surface text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#003b35]" />
                  <span>{lang === 'ta' ? 'நகலெடுக்கப்பட்டது' : 'Summary Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-on-surface-variant" />
                  <span>{lang === 'ta' ? 'சுருக்கத்தை நகலெடு' : 'Copy Booking Summary'}</span>
                </>
              )}
            </button>

            {onOpenManageBooking && (
              <button
                type="button"
                onClick={() =>
                  onOpenManageBooking(booking.referenceCode, booking.customerPhone)
                }
                className="w-full min-h-[44px] px-4 py-2.5 bg-white border border-[#003b35]/45 hover:border-[#003b35] text-[#003b35] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <CalendarClock className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ta' ? 'நேரத்தை மாற்ற / ரத்து செய்ய' : 'Manage / Reschedule This Slot'}
                </span>
              </button>
            )}

            <a
              href={toTelHref(studioSettings.phonePrimary)}
              className="w-full min-h-[44px] px-4 py-2.5 bg-white border border-outline-variant/65 hover:border-[#003b35] text-on-surface text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors tabular-nums"
            >
              <PhoneCall className="w-3.5 h-3.5 text-[#003b35]" />
              <span>
                {lang === 'ta'
                  ? `அழைக்க ${studioSettings.phonePrimary}`
                  : `Call Studio ${studioSettings.phonePrimary}`}
              </span>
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
