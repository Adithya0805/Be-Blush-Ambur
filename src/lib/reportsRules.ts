import {
  BookingSource,
  BookingStatus,
  ChairId,
  formatHourLabel,
  formatPrettyDate,
  formatSlotRange,
  getChairLabel,
  SALON_WHATSAPP_NUMBER,
} from './bookingRules.js';
import {
  CustomerBookingSummaryInput,
  parsePriceAmountInr,
} from './customerDirectoryRules.js';

export interface ServiceReportBucket {
  key: string;
  serviceName: string;
  chairId: ChairId;
  count: number;
  estimatedRevenueInr: number;
}

export interface DailyReportBucket {
  date: string;
  totalBookings: number;
  activeBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  revenueInr: number;
}

export interface PeakHourBucket {
  hour: number;
  label: string;
  count: number;
}

export interface StudioReportSummary {
  startDate: string;
  endDate: string;
  totalBookings: number;
  activeBookings: number; // confirmed + completed
  completedBookings: number;
  confirmedUpcomingBookings: number;
  pendingHoldBookings: number;
  cancelledOrRejectedBookings: number;
  completionRatePct: number;
  cancellationRatePct: number;
  estimatedRevenueInr: number; // confirmed + completed
  completedRevenueInr: number;
  salonCount: number;
  salonRevenueInr: number;
  bridalCount: number;
  bridalRevenueInr: number;
  averageTicketInr: number;
  pricedActiveBookings: number;
  sources: Record<BookingSource, number>;
  topServices: ServiceReportBucket[];
  dailyBreakdown: DailyReportBucket[];
  peakHours: PeakHourBucket[];
}

export function computeStudioReport(
  bookings: CustomerBookingSummaryInput[],
  startDate: string,
  endDate: string
): StudioReportSummary {
  const scoped = bookings.filter((b) => b.date >= startDate && b.date <= endDate);

  let activeBookings = 0;
  let completedBookings = 0;
  let confirmedUpcomingBookings = 0;
  let pendingHoldBookings = 0;
  let cancelledOrRejectedBookings = 0;
  let estimatedRevenueInr = 0;
  let completedRevenueInr = 0;
  let salonCount = 0;
  let salonRevenueInr = 0;
  let bridalCount = 0;
  let bridalRevenueInr = 0;
  let pricedActiveBookings = 0;

  const sources: Record<BookingSource, number> = {
    online: 0,
    walkin: 0,
    phone: 0,
    whatsapp: 0,
    waitlist: 0,
  };

  const serviceMap = new Map<string, ServiceReportBucket>();
  const dayMap = new Map<string, DailyReportBucket>();
  const hourCountMap = new Map<number, number>();

  for (const b of scoped) {
    const src: BookingSource =
      b.source === 'walkin' ||
      b.source === 'phone' ||
      b.source === 'whatsapp' ||
      b.source === 'waitlist'
        ? b.source
        : 'online';
    sources[src] += 1;

    const amount = parsePriceAmountInr(b.priceLabel);
    const isCompleted = b.status === 'completed';
    const isConfirmed = b.status === 'confirmed';
    const isActive = isCompleted || isConfirmed;
    const isCancelled = b.status === 'cancelled' || b.status === 'rejected';

    const dayEntry = dayMap.get(b.date) ?? {
      date: b.date,
      totalBookings: 0,
      activeBookings: 0,
      completedBookings: 0,
      cancelledBookings: 0,
      revenueInr: 0,
    };
    dayEntry.totalBookings += 1;

    if (isActive) {
      activeBookings += 1;
      estimatedRevenueInr += amount;
      if (amount > 0) pricedActiveBookings += 1;

      if (isCompleted) {
        completedBookings += 1;
        completedRevenueInr += amount;
        dayEntry.completedBookings += 1;
      } else {
        confirmedUpcomingBookings += 1;
      }

      if (b.chairId === 'bridal') {
        bridalCount += 1;
        bridalRevenueInr += amount;
      } else {
        salonCount += 1;
        salonRevenueInr += amount;
      }

      dayEntry.activeBookings += 1;
      dayEntry.revenueInr += amount;

      const svcKey = `${b.chairId}::${b.serviceName.trim().toLowerCase()}`;
      const existingSvc = serviceMap.get(svcKey) ?? {
        key: svcKey,
        serviceName: b.serviceName.trim() || 'Studio Service',
        chairId: b.chairId,
        count: 0,
        estimatedRevenueInr: 0,
      };
      existingSvc.count += 1;
      existingSvc.estimatedRevenueInr += amount;
      serviceMap.set(svcKey, existingSvc);

      hourCountMap.set(b.hour, (hourCountMap.get(b.hour) ?? 0) + 1);
    } else if (b.status === 'held') {
      pendingHoldBookings += 1;
    } else if (isCancelled) {
      cancelledOrRejectedBookings += 1;
      dayEntry.cancelledBookings += 1;
    }

    dayMap.set(b.date, dayEntry);
  }

  const totalBookings = scoped.length;
  const resolvedCount = activeBookings + cancelledOrRejectedBookings;
  const completionRatePct =
    resolvedCount > 0 ? Math.round((completedBookings / resolvedCount) * 100) : 0;
  const cancellationRatePct =
    totalBookings > 0
      ? Math.round((cancelledOrRejectedBookings / totalBookings) * 100)
      : 0;
  const averageTicketInr =
    pricedActiveBookings > 0 ? Math.round(estimatedRevenueInr / pricedActiveBookings) : 0;

  const topServices = Array.from(serviceMap.values())
    .sort((a, b) => {
      if (b.estimatedRevenueInr !== a.estimatedRevenueInr) {
        return b.estimatedRevenueInr - a.estimatedRevenueInr;
      }
      if (b.count !== a.count) return b.count - a.count;
      return a.serviceName.localeCompare(b.serviceName);
    })
    .slice(0, 8);

  const dailyBreakdown = Array.from(dayMap.values()).sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  const peakHours = Array.from(hourCountMap.entries())
    .map(([hour, count]) => ({
      hour,
      label: formatHourLabel(hour),
      count,
    }))
    .sort((a, b) => (b.count !== a.count ? b.count - a.count : a.hour - b.hour))
    .slice(0, 6);

  return {
    startDate,
    endDate,
    totalBookings,
    activeBookings,
    completedBookings,
    confirmedUpcomingBookings,
    pendingHoldBookings,
    cancelledOrRejectedBookings,
    completionRatePct,
    cancellationRatePct,
    estimatedRevenueInr,
    completedRevenueInr,
    salonCount,
    salonRevenueInr,
    bridalCount,
    bridalRevenueInr,
    averageTicketInr,
    pricedActiveBookings,
    sources,
    topServices,
    dailyBreakdown,
    peakHours,
  };
}

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export interface CsvExportBookingInput {
  date: string;
  hour: number;
  slotCount: number;
  referenceCode: string;
  chairId: ChairId;
  serviceName: string;
  priceLabel: string;
  status: BookingStatus;
  source: BookingSource;
  customerName: string;
  customerPhone: string;
  notes: string;
}

export function buildBookingsReportCsv(
  bookings: CsvExportBookingInput[],
  lang: 'en' | 'ta' = 'en'
): string {
  const headers = [
    'Date',
    'Time Slot',
    'Reference',
    'Chair',
    'Service',
    'Price Label',
    'Est. INR',
    'Status',
    'Source',
    'Customer Name',
    'Phone',
    'Notes',
  ];

  const sorted = [...bookings].sort((a, b) =>
    a.date !== b.date ? a.date.localeCompare(b.date) : a.hour - b.hour
  );

  const rows = [
    headers.map(escapeCsvCell).join(','),
    ...sorted.map((b) =>
      [
        b.date,
        formatSlotRange(b.hour, Math.max(1, b.slotCount)),
        b.referenceCode,
        getChairLabel(b.chairId, lang),
        b.serviceName,
        b.priceLabel,
        String(parsePriceAmountInr(b.priceLabel)),
        b.status,
        b.source,
        b.customerName,
        b.customerPhone,
        b.notes,
      ]
        .map((cell) => escapeCsvCell(String(cell ?? '')))
        .join(',')
    ),
  ];

  return rows.join('\n');
}

export function buildReportSummaryWhatsAppUrl(params: {
  report: StudioReportSummary;
  whatsappNumber?: string;
  lang?: 'en' | 'ta';
  studioName?: string;
}): string {
  const lang = params.lang === 'ta' ? 'ta' : 'en';
  const r = params.report;
  const studio = params.studioName?.trim() || 'BE BLUSH Beauty Salon & Academy';
  const digits =
    (params.whatsappNumber || '').replace(/\D/g, '') || SALON_WHATSAPP_NUMBER;
  const rangeText = `${formatPrettyDate(r.startDate, lang)} – ${formatPrettyDate(
    r.endDate,
    lang
  )}`;
  const revText = `₹${r.estimatedRevenueInr.toLocaleString('en-IN')}`;
  const doneRevText = `₹${r.completedRevenueInr.toLocaleString('en-IN')}`;

  const text =
    lang === 'ta'
      ? `${studio} — அறிக்கை (${rangeText})\n\n` +
        `மொத்த பதிவுகள்: ${r.totalBookings}\n` +
        `உறுதி & முடிந்தவை: ${r.activeBookings} (முடிந்தது: ${r.completedBookings})\n` +
        `மதிப்பிடப்பட்ட வருமானம்: ${revText} (முடிந்தவை: ${doneRevText})\n` +
        `சலூன் இருக்கை: ${r.salonCount} | மணப்பெண் அறை: ${r.bridalCount}\n` +
        `நிலுவை: ${r.pendingHoldBookings} | ரத்து: ${r.cancelledOrRejectedBookings}`
      : `${studio} — Studio Report (${rangeText})\n\n` +
        `Total Bookings: ${r.totalBookings}\n` +
        `Confirmed + Done: ${r.activeBookings} (Done: ${r.completedBookings})\n` +
        `Est. Revenue: ${revText} (Completed: ${doneRevText})\n` +
        `Salon Chair: ${r.salonCount} | Bridal Suite: ${r.bridalCount}\n` +
        `Pending Holds: ${r.pendingHoldBookings} | Cancelled/Rejected: ${r.cancelledOrRejectedBookings}`;

  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
