import { normalizeIndianPhone } from './bookingRules';

export type VisitSourceId = 'walkin' | 'phone' | 'whatsapp' | 'online';
export type VisitTimingId = 'now' | 'scheduled';
export type VisitPaymentMethodId = 'cash' | 'upi' | 'card';
export type VisitStepIndex = 0 | 1 | 2 | 3;

export interface SyntheticVisitService {
  id: string;
  en: string;
  ta: string;
  categoryEn: string;
  categoryTa: string;
  pricePaise: number;
  minutes: number;
}

export interface SyntheticDemoCustomer {
  phone: string;
  nameEn: string;
  nameTa: string;
  visitCount: number;
}

export interface VisitDraftState {
  phone: string;
  name: string;
  source: VisitSourceId;
  timing: VisitTimingId;
  scheduledDate: string;
  selectedServiceIds: string[];
  discountInput: string;
  paymentMethod: VisitPaymentMethodId;
  paymentConfirmed: boolean;
  lookupStatus: '' | 'known' | 'new';
  lookupCustomerName?: string;
  lookupVisitCount?: number;
  searchQuery: string;
}

export interface VisitTotalsPaise {
  subtotalPaise: number;
  discountPaise: number | null;
  totalPaise: number;
  totalMinutes: number;
  discountValid: boolean;
}

export interface DemoReceiptPreview {
  isOfficialReceipt: false;
  receiptNumber: string;
  customerName: string;
  customerPhone: string;
  source: VisitSourceId;
  timing: VisitTimingId;
  scheduledDate: string;
  services: SyntheticVisitService[];
  subtotalPaise: number;
  discountPaise: number;
  totalPaise: number;
  totalMinutes: number;
  paymentMethod: VisitPaymentMethodId;
  generatedAtIso: string;
}

/**
 * Strictly synthetic demo catalogue (integer paise). Never written to or read
 * from production Supabase.
 */
export const SYNTHETIC_VISIT_CATALOGUE: readonly SyntheticVisitService[] = [
  {
    id: 'demo-hydra-facial',
    en: 'Hydra Facial',
    ta: 'ஹைட்ரா ஃபேஷியல்',
    categoryEn: 'Skin Care',
    categoryTa: 'சரும பராமரிப்பு',
    pricePaise: 180000,
    minutes: 120,
  },
  {
    id: 'demo-eyebrow-threading',
    en: 'Eyebrow Threading',
    ta: 'புருவம் திருத்துதல்',
    categoryEn: 'Threading',
    categoryTa: 'த்ரெடிங்',
    pricePaise: 10000,
    minutes: 15,
  },
  {
    id: 'demo-hair-wash',
    en: 'Hair Wash',
    ta: 'தலைமுடி கழுவுதல்',
    categoryEn: 'Hair Care',
    categoryTa: 'கூந்தல் பராமரிப்பு',
    pricePaise: 30000,
    minutes: 30,
  },
  {
    id: 'demo-haircut',
    en: 'Haircut',
    ta: 'முடி திருத்துதல்',
    categoryEn: 'Hair Care',
    categoryTa: 'கூந்தல் பராமரிப்பு',
    pricePaise: 50000,
    minutes: 45,
  },
  {
    id: 'demo-hair-spa',
    en: 'Hair Spa',
    ta: 'ஹேர் ஸ்பா',
    categoryEn: 'Hair Care',
    categoryTa: 'கூந்தல் பராமரிப்பு',
    pricePaise: 90000,
    minutes: 60,
  },
  {
    id: 'demo-detan',
    en: 'Face De-Tan',
    ta: 'முகம் டி-டேன்',
    categoryEn: 'Skin Care',
    categoryTa: 'சரும பராமரிப்பு',
    pricePaise: 60000,
    minutes: 30,
  },
  {
    id: 'demo-manicure',
    en: 'Classic Manicure',
    ta: 'கிளாசிக் மெனிக்யூர்',
    categoryEn: 'Hands & Feet',
    categoryTa: 'கை & கால் பராமரிப்பு',
    pricePaise: 45000,
    minutes: 40,
  },
  {
    id: 'demo-bridal-trial',
    en: 'Bridal Trial Look',
    ta: 'மணப்பெண் சோதனை அலங்காரம்',
    categoryEn: 'Bridal Studio',
    categoryTa: 'மணப்பெண் பிரிவு',
    pricePaise: 350000,
    minutes: 120,
  },
];

export const SYNTHETIC_DEMO_CUSTOMERS: readonly SyntheticDemoCustomer[] = [
  {
    phone: '9000000001',
    nameEn: 'Sample Customer',
    nameTa: 'மாதிரி வாடிக்கையாளர்',
    visitCount: 4,
  },
  {
    phone: '9000000002',
    nameEn: 'Demo Returning Guest',
    nameTa: 'திரும்பி வந்த மாதிரி விருந்தினர்',
    visitCount: 2,
  },
];

export const VISIT_SOURCE_IDS: readonly VisitSourceId[] = [
  'walkin',
  'phone',
  'whatsapp',
  'online',
];

export const VISIT_PAYMENT_METHOD_IDS: readonly VisitPaymentMethodId[] = [
  'cash',
  'upi',
  'card',
];

export function createInitialVisitDraft(): VisitDraftState {
  return {
    phone: '',
    name: '',
    source: 'walkin',
    timing: 'now',
    scheduledDate: '',
    selectedServiceIds: [],
    discountInput: '0',
    paymentMethod: 'upi',
    paymentConfirmed: false,
    lookupStatus: '',
    searchQuery: '',
  };
}

/**
 * Parses a decimal INR string strictly into integer paise.
 * Accepts non-negative values with up to 2 decimal places (e.g. "0", "250", "99.50").
 * Rejects scientific notation, negatives, NaN, and >2 decimal places.
 */
export function parseRupeesToPaise(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^\d+(?:\.\d{1,2})?$/.test(trimmed)) return null;
  const [wholeStr, fracStr = ''] = trimmed.split('.');
  const whole = Number(wholeStr);
  const frac = Number(fracStr.padEnd(2, '0'));
  if (!Number.isSafeInteger(whole) || !Number.isSafeInteger(frac)) return null;
  const paise = whole * 100 + frac;
  if (!Number.isSafeInteger(paise) || paise < 0) return null;
  return paise;
}

export function formatPaiseInr(paise: number): string {
  const safe = Number.isFinite(paise) ? Math.round(paise) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: safe % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safe / 100);
}

export function filterSyntheticServices(query: string): SyntheticVisitService[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...SYNTHETIC_VISIT_CATALOGUE];
  return SYNTHETIC_VISIT_CATALOGUE.filter((svc) =>
    `${svc.en} ${svc.ta} ${svc.categoryEn} ${svc.categoryTa} ${svc.id}`.toLowerCase().includes(q)
  );
}

export function getSelectedSyntheticServices(
  selectedIds: readonly string[]
): SyntheticVisitService[] {
  const idSet = new Set(selectedIds);
  return SYNTHETIC_VISIT_CATALOGUE.filter((svc) => idSet.has(svc.id));
}

export function computeVisitTotalsPaise(
  selectedIds: readonly string[],
  discountInput: string
): VisitTotalsPaise {
  const chosen = getSelectedSyntheticServices(selectedIds);
  const subtotalPaise = chosen.reduce((sum, svc) => sum + svc.pricePaise, 0);
  const totalMinutes = chosen.reduce((sum, svc) => sum + svc.minutes, 0);
  const discountPaise = parseRupeesToPaise(discountInput);
  const discountValid =
    discountPaise !== null &&
    Number.isSafeInteger(discountPaise) &&
    discountPaise >= 0 &&
    discountPaise <= subtotalPaise;
  const appliedDiscount = discountValid && discountPaise !== null ? discountPaise : 0;
  return {
    subtotalPaise,
    discountPaise,
    totalPaise: Math.max(0, subtotalPaise - appliedDiscount),
    totalMinutes,
    discountValid,
  };
}

function toTenDigitIndianMobile(raw: string): string {
  const normalized = normalizeIndianPhone(raw);
  if (/^91[6-9]\d{9}$/.test(normalized)) {
    return normalized.slice(2);
  }
  return '';
}

export function lookupSyntheticCustomer(rawPhone: string): {
  validPhone: boolean;
  normalizedPhone: string;
  customer: SyntheticDemoCustomer | null;
} {
  const local = toTenDigitIndianMobile(rawPhone);
  if (!local) {
    return {
      validPhone: false,
      normalizedPhone: rawPhone.replace(/\D/g, ''),
      customer: null,
    };
  }
  const customer = SYNTHETIC_DEMO_CUSTOMERS.find((c) => c.phone === local) ?? null;
  return { validPhone: true, normalizedPhone: local, customer };
}

export type VisitValidationErrorKey =
  | 'invalidPhone'
  | 'invalidName'
  | 'invalidDate'
  | 'chooseService'
  | 'invalidDiscount'
  | 'confirmPayment';

export function validateVisitStep(
  step: VisitStepIndex,
  draft: VisitDraftState
): VisitValidationErrorKey | null {
  if (step === 0) {
    if (!toTenDigitIndianMobile(draft.phone)) return 'invalidPhone';
    if (draft.name.trim().length < 2) return 'invalidName';
    if (draft.timing === 'scheduled' && !/^\d{4}-\d{2}-\d{2}$/.test(draft.scheduledDate)) {
      return 'invalidDate';
    }
    return null;
  }
  if (step === 1) {
    return getSelectedSyntheticServices(draft.selectedServiceIds).length === 0
      ? 'chooseService'
      : null;
  }
  if (step === 2) {
    const totals = computeVisitTotalsPaise(draft.selectedServiceIds, draft.discountInput);
    if (!totals.discountValid) return 'invalidDiscount';
    if (!draft.paymentConfirmed) return 'confirmPayment';
    return null;
  }
  return null;
}

export function buildDemoReceiptPreview(
  draft: VisitDraftState,
  nowIso: string = new Date().toISOString()
): DemoReceiptPreview {
  const services = getSelectedSyntheticServices(draft.selectedServiceIds);
  const totals = computeVisitTotalsPaise(draft.selectedServiceIds, draft.discountInput);
  const appliedDiscount = totals.discountValid && totals.discountPaise !== null ? totals.discountPaise : 0;
  return {
    isOfficialReceipt: false,
    receiptNumber: 'PREVIEW-DEMO-001',
    customerName: draft.name.trim(),
    customerPhone: toTenDigitIndianMobile(draft.phone),
    source: draft.source,
    timing: draft.timing,
    scheduledDate: draft.scheduledDate,
    services,
    subtotalPaise: totals.subtotalPaise,
    discountPaise: appliedDiscount,
    totalPaise: totals.totalPaise,
    totalMinutes: totals.totalMinutes,
    paymentMethod: draft.paymentMethod,
    generatedAtIso: nowIso,
  };
}
