import { normalizeIndianPhone } from './bookingRules';
import type { ChairId } from './bookingRules';

/**
 * Disabled-by-default release gate for DR-03 Unified Customer & Visit RPCs.
 * Remains false until approved, migrated, and verified in staging.
 */
export function isUnifiedVisitsEnabled(): boolean {
  const envVal = (import.meta as { env?: Record<string, string | undefined> }).env
    ?.VITE_ENABLE_UNIFIED_VISITS;
  return envVal === 'true';
}

export type VisitSource = 'walkin' | 'phone' | 'whatsapp' | 'online';
export type VisitTiming = 'now' | 'scheduled';
export type VisitLifecycleStatus = 'registered' | 'in_service' | 'completed' | 'cancelled';
export type VisitPaymentStatus = 'unpaid' | 'paid' | 'voided';
export type VisitPaymentMethod = 'cash' | 'upi' | 'card' | 'complimentary';

/**
 * Standardized 10-digit Indian mobile identity matching public.customers.phone
 * (CHECK phone ~ '^[6-9][0-9]{9}$').
 */
export function toCustomerPhone10(raw: string): string | null {
  const normalized = normalizeIndianPhone(raw);
  if (/^91[6-9]\d{9}$/.test(normalized)) {
    return normalized.slice(2);
  }
  return null;
}

export interface UnifiedCustomerProfile {
  phone: string; // 10-digit ^[6-9]\d{9}$
  name: string;
  vip: boolean;
  preferredChair: ChairId;
  tags: string[];
  notes: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Explicitly discriminates infrastructure/auth failures from a genuinely
 * missing customer profile (fixes G6 gap in fetchAdminCustomerByPhone).
 */
export type CustomerLookupResult =
  | { status: 'found'; alreadyExisted: true; customer: UnifiedCustomerProfile }
  | { status: 'created'; alreadyExisted: false; customer: UnifiedCustomerProfile }
  | { status: 'not_found'; alreadyExisted: false; phone: string }
  | { status: 'invalid_phone' }
  | { status: 'unauthorized' }
  | { status: 'error'; message: string };

export interface VisitItemSnapshot {
  serviceId: string;
  serviceNameEn: string;
  serviceNameTa?: string | null;
  unitPricePaise: number;
  isStartingPrice: boolean;
  durationMinutes: number;
  resourceChair: ChairId;
  sortOrder: number;
}

export interface VisitFinancialPaise {
  subtotalPaise: number;
  discountPaise: number;
  finalAmountPaise: number;
  paidAmountPaise: number;
}

export interface UnifiedVisitRecord {
  id: string;
  customerPhone: string;
  bookingId: string | null;
  source: VisitSource;
  timing: VisitTiming;
  lifecycleStatus: VisitLifecycleStatus;
  paymentStatus: VisitPaymentStatus;
  paymentMethod: VisitPaymentMethod | null;
  financials: VisitFinancialPaise;
  totalDurationMinutes: number;
  resourceChair: ChairId | null;
  items: VisitItemSnapshot[];
  registeredBy: string;
  serviceStartedAt?: string | null;
  completedAt?: string | null;
  paidAt?: string | null;
  paidConfirmedBy?: string | null;
  cancelledAt?: string | null;
  cancelledBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

const ALLOWED_LIFECYCLE_TRANSITIONS: Record<VisitLifecycleStatus, readonly VisitLifecycleStatus[]> = {
  registered: ['in_service', 'completed', 'cancelled'],
  in_service: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

const ALLOWED_PAYMENT_TRANSITIONS: Record<VisitPaymentStatus, readonly VisitPaymentStatus[]> = {
  unpaid: ['paid', 'voided'],
  paid: ['voided'],
  voided: [],
};

export function canTransitionVisitLifecycle(
  from: VisitLifecycleStatus,
  to: VisitLifecycleStatus,
  paymentStatus: VisitPaymentStatus
): { allowed: boolean; reason?: string } {
  if (!ALLOWED_LIFECYCLE_TRANSITIONS[from].includes(to)) {
    return { allowed: false, reason: `Cannot transition visit from ${from} to ${to}.` };
  }
  if (to === 'cancelled' && paymentStatus === 'paid') {
    return {
      allowed: false,
      reason: 'Paid visits cannot be cancelled before voiding/refunding payment.',
    };
  }
  return { allowed: true };
}

export function canTransitionVisitPayment(
  from: VisitPaymentStatus,
  to: VisitPaymentStatus,
  lifecycleStatus: VisitLifecycleStatus
): { allowed: boolean; reason?: string } {
  if (!ALLOWED_PAYMENT_TRANSITIONS[from].includes(to)) {
    return { allowed: false, reason: `Cannot transition payment from ${from} to ${to}.` };
  }
  if (to === 'paid' && lifecycleStatus !== 'completed') {
    return {
      allowed: false,
      reason: 'Service must be completed before confirming payment.',
    };
  }
  if (to === 'voided' && lifecycleStatus !== 'cancelled') {
    return { allowed: false, reason: 'Payment can only be voided for a cancelled visit.' };
  }
  return { allowed: true };
}

/**
 * Checks whether a payment confirmation retry matches the committed payment.
 * Conflicting amount or payment method must be rejected cleanly.
 */
export function isPaymentRetryConsistent(
  existing: { paymentMethod: VisitPaymentMethod | null; paidAmountPaise: number },
  retry: { paymentMethod: VisitPaymentMethod; expectedFinalPaise: number }
): boolean {
  return (
    existing.paymentMethod === retry.paymentMethod &&
    existing.paidAmountPaise === retry.expectedFinalPaise
  );
}

/**
 * Receipt eligibility predicate reserved for future DR-04+ official receipt issuance.
 * Guarantees cancelled, future, or incomplete visits can never generate paid receipts.
 */
export function canIssueReceiptForVisit(
  visit: Pick<UnifiedVisitRecord, 'lifecycleStatus' | 'paymentStatus' | 'paymentMethod' | 'financials'>
): boolean {
  const { subtotalPaise, discountPaise, finalAmountPaise, paidAmountPaise } = visit.financials;
  if (visit.lifecycleStatus !== 'completed') return false;
  if (visit.paymentStatus !== 'paid') return false;
  if (!visit.paymentMethod) return false;
  if (
    !Number.isSafeInteger(subtotalPaise) ||
    !Number.isSafeInteger(discountPaise) ||
    !Number.isSafeInteger(finalAmountPaise) ||
    !Number.isSafeInteger(paidAmountPaise)
  ) {
    return false;
  }
  if (subtotalPaise < 0 || discountPaise < 0 || discountPaise > subtotalPaise) return false;
  if (finalAmountPaise !== subtotalPaise - discountPaise) return false;
  if (paidAmountPaise !== finalAmountPaise) return false;
  if (finalAmountPaise === 0 && visit.paymentMethod !== 'complimentary') return false;
  if (finalAmountPaise > 0 && visit.paymentMethod === 'complimentary') return false;
  return true;
}

/**
 * Validates that all selected services belong to a single chair resource.
 * Mixed Salon + Bridal selections must be split into linked appointments.
 */
export function validateSingleResourceChair(
  items: readonly Pick<VisitItemSnapshot, 'serviceId' | 'resourceChair'>[],
  requestedChair: ChairId
):
  | { valid: true; chair: ChairId }
  | { valid: false; code: 'EMPTY_SERVICES' | 'MIXED_RESOURCE_NOT_SUPPORTED' | 'CHAIR_MISMATCH' } {
  if (items.length === 0) return { valid: false, code: 'EMPTY_SERVICES' };
  const chairs = new Set(items.map((item) => item.resourceChair));
  if (chairs.size > 1) return { valid: false, code: 'MIXED_RESOURCE_NOT_SUPPORTED' };
  const onlyChair = items[0].resourceChair;
  if (onlyChair !== requestedChair) return { valid: false, code: 'CHAIR_MISMATCH' };
  return { valid: true, chair: onlyChair };
}

export interface ReconciledVisitItemInput {
  serviceId: string;
  serviceNameEn: string;
  serviceNameTa?: string | null;
  unitPricePaise: number;
  durationMinutes: number;
  isStartingPrice?: boolean;
}

/**
 * Builds canonical registration payload (explicitly excludes client prices/durations
 * for new visits; reconciledItems is used strictly for legacy multi-service links).
 * Carries sessionEpoch so callers can guard async state updates against logout/switch.
 */
export interface RegisterVisitRequestPayload {
  requestId: string;
  sessionEpoch: number;
  source: VisitSource;
  timing: VisitTiming;
  customerPhone: string;
  customerName: string;
  serviceIds: string[];
  chair: ChairId;
  date: string | null;
  time: number | null;
  notes: string;
  discountPaise: number;
  existingBookingId: string | null;
  reconciledItems?: ReconciledVisitItemInput[] | null;
}

export function buildCanonicalVisitRequestPayload(
  input: RegisterVisitRequestPayload
): { ok: true; payload: RegisterVisitRequestPayload } | { ok: false; error: string } {
  const requestId = input.requestId.trim();
  if (requestId.length < 8 || requestId.length > 128) {
    return { ok: false, error: 'requestId must be between 8 and 128 characters.' };
  }
  const phone10 = toCustomerPhone10(input.customerPhone);
  if (!phone10) {
    return { ok: false, error: 'Invalid 10-digit Indian mobile number.' };
  }
  const customerName = input.customerName.trim();
  if (customerName.length < 2 || customerName.length > 80) {
    return { ok: false, error: 'Customer name must be 2 to 80 characters.' };
  }
  const serviceIds = Array.from(new Set(input.serviceIds.map((s) => s.trim()).filter(Boolean))).sort();
  if (serviceIds.length === 0) {
    return { ok: false, error: 'At least one service must be selected.' };
  }
  if (!Number.isSafeInteger(input.discountPaise) || input.discountPaise < 0) {
    return { ok: false, error: 'discountPaise must be a non-negative safe integer.' };
  }
  return {
    ok: true,
    payload: {
      requestId,
      sessionEpoch: input.sessionEpoch,
      source: input.source,
      timing: input.timing,
      customerPhone: phone10,
      customerName,
      serviceIds,
      chair: input.chair,
      date: input.date,
      time: input.time,
      notes: input.notes.trim().slice(0, 500),
      discountPaise: input.discountPaise,
      existingBookingId: input.existingBookingId?.trim() || null,
    },
  };
}
