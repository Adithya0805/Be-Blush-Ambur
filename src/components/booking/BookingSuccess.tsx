import React, { useEffect, useState } from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  Clock,
  Home,
  MessageCircle,
  Search,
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
  getCustomerBookingStatusInfo,
  isSlotLockExpired,
  subscribeBookingPass,
} from '../../lib/bookingService';
import { useStudioSettings } from '../../lib/studioSettings';
import type { PortalLanguage } from '../../onboarding/types';

interface BookingSuccessProps {
  lang: PortalLanguage;
  booking: BookingRecord;
  onViewMyBooking: (refCode: string, phone: string) => void;
  onBookAnother: () => void;
  onReturnHome: () => void;
}

export const BookingSuccess: React.FC<BookingSuccessProps> = ({
  lang,
  booking,
  onViewMyBooking,
  onBookAnother,
  onReturnHome,
}) => {
  const isTa = lang === 'ta';
  const studioSettings = useStudioSettings();
  const [liveStatus, setLiveStatus] = useState<BookingStatus>(booking.status);
  const [liveExpiresAtMs, setLiveExpiresAtMs] = useState<number | null | undefined>(
    booking.expiresAtMs
  );
  const [liveDate, setLiveDate] = useState<string>(booking.date);
  const [liveHour, setLiveHour] = useState<number>(booking.hour);
  const [liveSlotCount, setLiveSlotCount] = useState<number>(getBookingSlotCount(booking));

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

  const isExpiredHold = isSlotLockExpired(
    { status: liveStatus === 'held' ? 'held' : 'confirmed', expiresAtMs: liveExpiresAtMs },
    Date.now()
  );
  const statusInfo = getCustomerBookingStatusInfo(liveStatus, lang, isExpiredHold);
  const isConfirmed = liveStatus === 'confirmed';
  const isRejectedOrCancelled = liveStatus === 'rejected' || liveStatus === 'cancelled';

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
    whatsappNumber: studioSettings.whatsappNumber,
  });

  const handleCalendarDownload = () => {
    downloadBookingCalendarIcs({
      referenceCode: booking.referenceCode,
      serviceName: booking.serviceName,
      priceLabel: booking.priceLabel,
      chairId: booking.chairId,
      date: liveDate,
      hour: liveHour,
      slotCount: liveSlotCount,
      customerName: booking.customerName,
    });
  };

  return (
    <section aria-labelledby="express-result-heading" className="space-y-5">
      <div className="rounded-sm border border-[#E5DED1] bg-white p-5 sm:p-6 space-y-5">
        {/* Status Badge */}
        <div className="flex items-start gap-3">
          <div
            className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
              isConfirmed
                ? 'bg-[#DCFCE7] text-[#166534]'
                : isRejectedOrCancelled
                ? 'bg-[#FEE2E2] text-[#991B1B]'
                : 'bg-[#FFF9EB] text-[#9E7828] border border-[#C9A96E]/50'
            }`}
          >
            {isConfirmed ? (
              <CheckCircle2 className="w-6 h-6" />
            ) : isRejectedOrCancelled ? (
              <XCircle className="w-6 h-6" />
            ) : (
              <Clock className="w-6 h-6" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#65736C] block">
              {statusInfo.label}
            </span>
            <h1
              id="express-result-heading"
              className="font-serif text-2xl font-semibold text-[#062619] mt-0.5"
            >
              {isConfirmed
                ? isTa
                  ? 'முன்பதிவு உறுதி செய்யப்பட்டது'
                  : 'Appointment Confirmed'
                : isRejectedOrCancelled
                ? isTa
                  ? 'முன்பதிவு செயலில் இல்லை'
                  : 'Booking Not Active'
                : isTa
                ? 'முன்பதிவு கோரிக்கை பெறப்பட்டது'
                : 'Booking Request Received'}
            </h1>
            <p className="text-xs sm:text-sm text-[#65736C] mt-1 leading-relaxed">
              {statusInfo.detail}
            </p>
          </div>
        </div>

        {/* Reference Code */}
        <div className="rounded-sm bg-[#FAF7F0] border border-[#E5DED1] p-3.5 flex items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#65736C]">
            {isTa ? 'குறிப்பு எண்' : 'Booking Reference'}
          </span>
          <span className="text-base sm:text-lg font-bold tracking-wider text-[#062619] tabular-nums">
            {booking.referenceCode}
          </span>
        </div>

        {/* Details */}
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm border-t border-[#E5DED1] pt-4">
          <div>
            <dt className="text-xs text-[#65736C]">{isTa ? 'சேவைகள்' : 'Services'}</dt>
            <dd className="font-semibold text-[#19241F] mt-0.5 break-words">
              {booking.serviceName}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#65736C]">{isTa ? 'தேதி & நேரம்' : 'Date & Time'}</dt>
            <dd className="font-semibold text-[#19241F] mt-0.5 tabular-nums">
              {formatPrettyDate(liveDate, lang)} · {formatSlotRange(liveHour, liveSlotCount)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#65736C]">
              {isTa ? 'மதிப்பிடப்பட்ட தொகை' : 'Estimated Amount'}
            </dt>
            <dd className="font-bold text-[#062619] mt-0.5 tabular-nums">
              {booking.priceLabel} ·{' '}
              <span className="font-normal text-xs text-[#65736C]">
                {isTa ? 'ஸ்டுடியோவில் செலுத்தவும்' : 'Pay at Studio'}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#65736C]">{isTa ? 'நேரம்' : 'Duration'}</dt>
            <dd className="font-medium text-[#19241F] mt-0.5 tabular-nums">
              {formatDurationCompact(booking.estimatedMinutes)}
            </dd>
          </div>
        </dl>

        {/* Actions */}
        <div className="border-t border-[#E5DED1] pt-4 space-y-2.5">
          {!isRejectedOrCancelled && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full min-h-[48px] px-4 py-2.5 rounded-sm bg-[#167A4B] hover:bg-[#13653E] text-white text-xs sm:text-sm font-bold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>
                {isTa ? 'வாட்ஸ்அப்பில் ஸ்டுடியோவை தொடர்பு கொள்ளவும்' : 'Contact Salon on WhatsApp'}
              </span>
            </a>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onViewMyBooking(booking.referenceCode, booking.customerPhone)}
              className="min-h-[46px] px-4 py-2.5 rounded-sm bg-[#062619] hover:bg-[#0B3D2E] text-[#FAF7F0] text-xs font-bold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Search className="w-4 h-4 shrink-0" />
              <span>{isTa ? 'என் முன்பதிவு' : 'View My Booking'}</span>
            </button>

            {!isRejectedOrCancelled && (
              <button
                type="button"
                onClick={handleCalendarDownload}
                className="min-h-[46px] px-4 py-2.5 rounded-sm border border-[#E5DED1] bg-white hover:border-[#C9A96E] text-[#19241F] text-xs font-bold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <CalendarPlus className="w-4 h-4 text-[#C9A96E] shrink-0" />
                <span>{isTa ? 'கேலெண்டரில் சேர்க்கவும்' : 'Add to Calendar'}</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={onReturnHome}
              className="min-h-[44px] px-3 py-2 text-xs font-semibold text-[#65736C] hover:text-[#19241F] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>{isTa ? 'முகப்புக்குத் திரும்பு' : 'Return Home'}</span>
            </button>

            <button
              type="button"
              onClick={onBookAnother}
              className="min-h-[44px] px-3 py-2 text-xs font-semibold text-[#0B3D2E] hover:underline cursor-pointer"
            >
              {isTa ? 'மற்றொரு சேவையை முன்பதிவு செய்' : 'Book another appointment'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
