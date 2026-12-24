import { getAdminCacheSessionEpoch } from './adminCache';
import { getSupabaseClient } from './supabaseClient';
import {
  buildCanonicalVisitRequestPayload,
  isUnifiedVisitsEnabled,
  toCustomerPhone10,
  type CustomerLookupResult,
  type RegisterVisitRequestPayload,
  type UnifiedCustomerProfile,
  type UnifiedVisitRecord,
  type VisitItemSnapshot,
  type VisitLifecycleStatus,
  type VisitPaymentMethod,
  type VisitPaymentStatus,
  type VisitSource,
  type VisitTiming,
} from './unifiedVisitContracts';
import type { ChairId } from './bookingRules';

export * from './unifiedVisitContracts';

export class UnifiedVisitsDisabledError extends Error {
  constructor() {
    super('Unified visits integration is disabled (VITE_ENABLE_UNIFIED_VISITS=false).');
    this.name = 'UnifiedVisitsDisabledError';
  }
}

export type VisitRpcOutcome<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      kind:
        | 'disabled'
        | 'validation'
        | 'unauthorized'
        | 'conflict'
        | 'reconciliation_required'
        | 'session_changed'
        | 'uncertain_network'
        | 'error';
      message: string;
      code?: string;
      requestId?: string;
    };

export interface PendingVisitRegistration {
  requestId: string;
  sessionEpoch: number;
  payload: RegisterVisitRequestPayload;
  startedAtMs: number;
}

// Session-scoped in-flight/unresolved registration store (survives module nav, clears on logout/switch)
let pendingRegistration: PendingVisitRegistration | null = null;

export function getPendingVisitRegistration(
  currentEpoch: number = getAdminCacheSessionEpoch()
): PendingVisitRegistration | null {
  if (!pendingRegistration) return null;
  if (pendingRegistration.sessionEpoch !== currentEpoch) {
    pendingRegistration = null;
    return null;
  }
  return pendingRegistration;
}

export function clearPendingVisitRegistration(
  requestId?: string,
  currentEpoch: number = getAdminCacheSessionEpoch()
): void {
  if (!pendingRegistration) return;
  if (pendingRegistration.sessionEpoch !== currentEpoch) {
    pendingRegistration = null;
    return;
  }
  if (!requestId || pendingRegistration.requestId === requestId) {
    pendingRegistration = null;
  }
}

export function generateVisitRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `visit_${crypto.randomUUID()}`;
  }
  return `visit_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

function assertEnabled(): void {
  if (!isUnifiedVisitsEnabled()) {
    throw new UnifiedVisitsDisabledError();
  }
}

function classifyRpcError<T>(
  err: { code?: string; message?: string },
  requestId?: string
): VisitRpcOutcome<T> {
  const code = String(err.code ?? '');
  const message = String(err.message ?? 'Request failed.');

  if (code === '42501' || /Authentication required|Administrator access required/i.test(message)) {
    return { ok: false, kind: 'unauthorized', message, code, requestId };
  }
  if (message.includes('RECONCILIATION_REQUIRED')) {
    return { ok: false, kind: 'reconciliation_required', message, code, requestId };
  }
  if (
    code === '23505' ||
    /conflict|already taken|already paid|PAYMENT_RETRY_CONFLICT|blocked|holiday/i.test(message)
  ) {
    return { ok: false, kind: 'conflict', message, code, requestId };
  }
  if (
    code === '22023' ||
    /MIXED_RESOURCE_NOT_SUPPORTED|PAYMENT_REQUIRES_COMPLETION|PREMATURE_COMPLETION|Invalid|exceeds|past|future/i.test(
      message
    )
  ) {
    return { ok: false, kind: 'validation', message, code, requestId };
  }
  if (/fetch|network|timeout|Failed to fetch|Load failed|AbortError/i.test(message)) {
    return { ok: false, kind: 'uncertain_network', message, code, requestId };
  }
  return { ok: false, kind: 'error', message, code, requestId };
}

function parseCustomerJson(raw: Record<string, unknown>): UnifiedCustomerProfile {
  return {
    phone: String(raw.phone ?? ''),
    name: String(raw.name ?? ''),
    vip: Boolean(raw.vip),
    preferredChair: raw.preferred_chair === 'bridal' ? 'bridal' : 'salon',
    tags: Array.isArray(raw.tags) ? raw.tags.map(String) : [],
    notes: String(raw.notes ?? ''),
    createdAt: raw.created_at ? String(raw.created_at) : undefined,
    updatedAt: raw.updated_at ? String(raw.updated_at) : undefined,
  };
}

function parseVisitItemRow(row: Record<string, unknown>): VisitItemSnapshot {
  return {
    serviceId: String(row.service_id ?? ''),
    serviceNameEn: String(row.service_name_en ?? ''),
    serviceNameTa: row.service_name_ta ? String(row.service_name_ta) : null,
    unitPricePaise: Number(row.unit_price_paise ?? 0),
    isStartingPrice: Boolean(row.is_starting_price),
    durationMinutes: Number(row.duration_minutes ?? 0),
    resourceChair: row.resource_chair === 'bridal' ? 'bridal' : 'salon',
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function parseVisitRow(
  row: Record<string, unknown>,
  items: VisitItemSnapshot[]
): UnifiedVisitRecord {
  return {
    id: String(row.id ?? ''),
    customerPhone: String(row.customer_phone ?? ''),
    bookingId: row.booking_id ? String(row.booking_id) : null,
    source: (['walkin', 'phone', 'whatsapp', 'online'].includes(String(row.source))
      ? String(row.source)
      : 'walkin') as VisitSource,
    timing: (row.timing === 'scheduled' ? 'scheduled' : 'now') as VisitTiming,
    lifecycleStatus: (['registered', 'in_service', 'completed', 'cancelled'].includes(
      String(row.lifecycle_status)
    )
      ? String(row.lifecycle_status)
      : 'registered') as VisitLifecycleStatus,
    paymentStatus: (['unpaid', 'paid', 'voided'].includes(String(row.payment_status))
      ? String(row.payment_status)
      : 'unpaid') as VisitPaymentStatus,
    paymentMethod: row.payment_method ? (String(row.payment_method) as VisitPaymentMethod) : null,
    financials: {
      subtotalPaise: Number(row.subtotal_paise ?? 0),
      discountPaise: Number(row.discount_paise ?? 0),
      finalAmountPaise: Number(row.final_amount_paise ?? 0),
      paidAmountPaise: Number(row.paid_amount_paise ?? 0),
    },
    totalDurationMinutes: Number(row.total_duration_minutes ?? 0),
    resourceChair: row.resource_chair ? (row.resource_chair === 'bridal' ? 'bridal' : 'salon') : null,
    items,
    registeredBy: String(row.registered_by ?? ''),
    serviceStartedAt: row.service_started_at ? String(row.service_started_at) : null,
    completedAt: row.completed_at ? String(row.completed_at) : null,
    paidAt: row.paid_at ? String(row.paid_at) : null,
    paidConfirmedBy: row.paid_confirmed_by ? String(row.paid_confirmed_by) : null,
    cancelledAt: row.cancelled_at ? String(row.cancelled_at) : null,
    cancelledBy: row.cancelled_by ? String(row.cancelled_by) : null,
    createdAt: String(row.created_at ?? ''),
    updatedAt: String(row.updated_at ?? ''),
  };
}

export async function lookupOrRegisterVisitCustomer(params: {
  phone: string;
  name?: string;
  preferredChair?: ChairId;
  sessionEpoch?: number;
}): Promise<CustomerLookupResult> {
  if (!isUnifiedVisitsEnabled()) {
    return { status: 'error', message: 'Unified visits feature is disabled.' };
  }
  const phone10 = toCustomerPhone10(params.phone);
  if (!phone10) return { status: 'invalid_phone' };

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { status: 'error', message: 'Database unreachable.' };
  }

  const expectedEpoch = params.sessionEpoch ?? getAdminCacheSessionEpoch();
  try {
    const { data, error } = await supabase.rpc('admin_lookup_or_register_customer', {
      p_phone: phone10,
      p_name: params.name?.trim() || null,
      p_preferred_chair: params.preferredChair ?? 'salon',
    });

    if (expectedEpoch !== getAdminCacheSessionEpoch()) {
      return { status: 'error', message: 'Session changed during lookup.' };
    }
    if (error) {
      if (error.code === '42501') return { status: 'unauthorized' };
      return { status: 'error', message: error.message };
    }

    const res = (data ?? {}) as Record<string, unknown>;
    if (res.status === 'found' && res.customer) {
      return {
        status: 'found',
        alreadyExisted: true,
        customer: parseCustomerJson(res.customer as Record<string, unknown>),
      };
    }
    if (res.status === 'created' && res.customer) {
      return {
        status: 'created',
        alreadyExisted: false,
        customer: parseCustomerJson(res.customer as Record<string, unknown>),
      };
    }
    return { status: 'not_found', alreadyExisted: false, phone: phone10 };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Customer lookup failed.',
    };
  }
}

export interface RegisterVisitRpcResponse {
  visitId: string;
  bookingId: string;
  customerPhone: string;
  alreadyLinked: boolean;
  lifecycleStatus: VisitLifecycleStatus;
  paymentStatus: VisitPaymentStatus;
  resourceChair: ChairId;
  slotCount: number;
  totalDurationMinutes: number;
  subtotalPaise: number;
  discountPaise: number;
  finalAmountPaise: number;
  items: VisitItemSnapshot[];
}

export async function registerUnifiedVisitAtomic(
  rawInput: RegisterVisitRequestPayload
): Promise<VisitRpcOutcome<RegisterVisitRpcResponse>> {
  try {
    assertEnabled();
  } catch (err) {
    return { ok: false, kind: 'disabled', message: (err as Error).message };
  }

  const expectedEpoch = rawInput.sessionEpoch;
  if (expectedEpoch !== getAdminCacheSessionEpoch()) {
    return { ok: false, kind: 'session_changed', message: 'Administrator session changed.' };
  }

  const built = buildCanonicalVisitRequestPayload(rawInput);
  if (!built.ok) {
    return { ok: false, kind: 'validation', message: built.error };
  }
  const { payload } = built;

  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      kind: 'uncertain_network',
      message: 'Database unreachable.',
      requestId: payload.requestId,
    };
  }

  // Persist exact pending attempt across navigation before calling RPC
  pendingRegistration = {
    requestId: payload.requestId,
    sessionEpoch: expectedEpoch,
    payload,
    startedAtMs: Date.now(),
  };

  try {
    if (expectedEpoch !== getAdminCacheSessionEpoch()) {
      clearPendingVisitRegistration(payload.requestId, expectedEpoch);
      return { ok: false, kind: 'session_changed', message: 'Administrator session changed.' };
    }

    const { data, error } = await supabase.rpc('admin_register_visit_atomic', {
      p_request_id: payload.requestId,
      p_source: payload.source,
      p_timing: payload.timing,
      p_customer_phone: payload.customerPhone,
      p_customer_name: payload.customerName,
      p_service_ids: payload.serviceIds,
      p_chair: payload.chair,
      p_date: payload.date,
      p_time: payload.time,
      p_notes: payload.notes,
      p_discount_paise: payload.discountPaise,
      p_existing_booking_id: payload.existingBookingId,
      p_reconciled_items: payload.reconciledItems
        ? payload.reconciledItems.map((item) => ({
            service_id: item.serviceId,
            service_name_en: item.serviceNameEn,
            service_name_ta: item.serviceNameTa ?? null,
            unit_price_paise: item.unitPricePaise,
            duration_minutes: item.durationMinutes,
            is_starting_price: Boolean(item.isStartingPrice),
          }))
        : null,
    });

    if (expectedEpoch !== getAdminCacheSessionEpoch()) {
      clearPendingVisitRegistration(payload.requestId, expectedEpoch);
      return { ok: false, kind: 'session_changed', message: 'Session changed after submission.' };
    }

    if (error) {
      const classified = classifyRpcError<RegisterVisitRpcResponse>(error, payload.requestId);
      if (!classified.ok && classified.kind !== 'uncertain_network') {
        clearPendingVisitRegistration(payload.requestId, expectedEpoch);
      }
      return classified;
    }

    const r = (data ?? {}) as Record<string, unknown>;
    clearPendingVisitRegistration(payload.requestId, expectedEpoch);
    return {
      ok: true,
      data: {
        visitId: String(r.visit_id ?? ''),
        bookingId: String(r.booking_id ?? ''),
        customerPhone: String(r.customer_phone ?? payload.customerPhone),
        alreadyLinked: Boolean(r.already_linked),
        lifecycleStatus: (r.lifecycle_status as VisitLifecycleStatus) ?? 'registered',
        paymentStatus: (r.payment_status as VisitPaymentStatus) ?? 'unpaid',
        resourceChair: r.resource_chair === 'bridal' ? 'bridal' : 'salon',
        slotCount: Number(r.slot_count ?? 1),
        totalDurationMinutes: Number(r.total_duration_minutes ?? 0),
        subtotalPaise: Number(r.subtotal_paise ?? 0),
        discountPaise: Number(r.discount_paise ?? 0),
        finalAmountPaise: Number(r.final_amount_paise ?? 0),
        items: Array.isArray(r.items)
          ? (r.items as Record<string, unknown>[]).map(parseVisitItemRow)
          : [],
      },
    };
  } catch (err) {
    return {
      ok: false,
      kind: 'uncertain_network',
      message: err instanceof Error ? err.message : 'Network error during visit registration.',
      requestId: payload.requestId,
    };
  }
}

export async function transitionVisitLifecycle(params: {
  visitId: string;
  targetStatus: Exclude<VisitLifecycleStatus, 'registered'>;
  sessionEpoch?: number;
}): Promise<
  VisitRpcOutcome<{
    visitId: string;
    lifecycleStatus: VisitLifecycleStatus;
    paymentStatus: VisitPaymentStatus;
    changed: boolean;
  }>
> {
  try {
    assertEnabled();
  } catch (err) {
    return { ok: false, kind: 'disabled', message: (err as Error).message };
  }
  const expectedEpoch = params.sessionEpoch ?? getAdminCacheSessionEpoch();
  if (expectedEpoch !== getAdminCacheSessionEpoch()) {
    return { ok: false, kind: 'session_changed', message: 'Administrator session changed.' };
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, kind: 'uncertain_network', message: 'Database unreachable.' };
  }
  try {
    const { data, error } = await supabase.rpc('admin_transition_visit_lifecycle', {
      p_visit_id: params.visitId,
      p_target_status: params.targetStatus,
    });
    if (expectedEpoch !== getAdminCacheSessionEpoch()) {
      return { ok: false, kind: 'session_changed', message: 'Session changed.' };
    }
    if (error) return classifyRpcError(error);
    const r = (data ?? {}) as Record<string, unknown>;
    return {
      ok: true,
      data: {
        visitId: String(r.visit_id ?? params.visitId),
        lifecycleStatus: r.lifecycle_status as VisitLifecycleStatus,
        paymentStatus: r.payment_status as VisitPaymentStatus,
        changed: Boolean(r.changed),
      },
    };
  } catch (err) {
    return {
      ok: false,
      kind: 'uncertain_network',
      message: err instanceof Error ? err.message : 'Network error updating visit status.',
    };
  }
}

export async function confirmVisitPayment(params: {
  visitId: string;
  paymentMethod: VisitPaymentMethod;
  expectedFinalPaise: number;
  sessionEpoch?: number;
}): Promise<
  VisitRpcOutcome<{
    visitId: string;
    paymentStatus: VisitPaymentStatus;
    alreadyPaid: boolean;
    paidAmountPaise: number;
    paymentMethod: VisitPaymentMethod;
    paidAt: string;
  }>
> {
  try {
    assertEnabled();
  } catch (err) {
    return { ok: false, kind: 'disabled', message: (err as Error).message };
  }
  const expectedEpoch = params.sessionEpoch ?? getAdminCacheSessionEpoch();
  if (expectedEpoch !== getAdminCacheSessionEpoch()) {
    return { ok: false, kind: 'session_changed', message: 'Administrator session changed.' };
  }
  if (!Number.isSafeInteger(params.expectedFinalPaise) || params.expectedFinalPaise < 0) {
    return { ok: false, kind: 'validation', message: 'Expected payment amount must be integer paise.' };
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, kind: 'uncertain_network', message: 'Database unreachable.' };
  }
  try {
    const { data, error } = await supabase.rpc('admin_confirm_visit_payment', {
      p_visit_id: params.visitId,
      p_payment_method: params.paymentMethod,
      p_expected_final_paise: params.expectedFinalPaise,
    });
    if (expectedEpoch !== getAdminCacheSessionEpoch()) {
      return { ok: false, kind: 'session_changed', message: 'Session changed.' };
    }
    if (error) return classifyRpcError(error);
    const r = (data ?? {}) as Record<string, unknown>;
    return {
      ok: true,
      data: {
        visitId: String(r.visit_id ?? params.visitId),
        paymentStatus: r.payment_status as VisitPaymentStatus,
        alreadyPaid: Boolean(r.already_paid),
        paidAmountPaise: Number(r.paid_amount_paise ?? 0),
        paymentMethod: r.payment_method as VisitPaymentMethod,
        paidAt: String(r.paid_at ?? ''),
      },
    };
  } catch (err) {
    return {
      ok: false,
      kind: 'uncertain_network',
      message: err instanceof Error ? err.message : 'Network error confirming payment.',
    };
  }
}

export async function fetchUnifiedVisits(options?: {
  customerPhone?: string;
  limit?: number;
  sessionEpoch?: number;
}): Promise<VisitRpcOutcome<UnifiedVisitRecord[]>> {
  try {
    assertEnabled();
  } catch (err) {
    return { ok: false, kind: 'disabled', message: (err as Error).message };
  }
  const expectedEpoch = options?.sessionEpoch ?? getAdminCacheSessionEpoch();
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, kind: 'error', message: 'Database unreachable.' };
  }
  try {
    let query = supabase
      .from('visits')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(Math.min(200, Math.max(1, options?.limit ?? 100)));

    if (options?.customerPhone) {
      const phone10 = toCustomerPhone10(options.customerPhone);
      if (!phone10) {
        return { ok: false, kind: 'validation', message: 'Invalid 10-digit mobile number.' };
      }
      query = query.eq('customer_phone', phone10);
    }

    const { data: visitRows, error } = await query;
    if (expectedEpoch !== getAdminCacheSessionEpoch()) {
      return { ok: false, kind: 'session_changed', message: 'Session changed.' };
    }
    if (error) return classifyRpcError(error);

    const rows = (visitRows ?? []) as Record<string, unknown>[];
    if (rows.length === 0) return { ok: true, data: [] };

    const ids = rows.map((r) => String(r.id));
    const { data: itemRows, error: itemErr } = await supabase
      .from('visit_items')
      .select('*')
      .in('visit_id', ids)
      .order('sort_order', { ascending: true });
    if (itemErr) return classifyRpcError(itemErr);

    const itemsByVisit = new Map<string, VisitItemSnapshot[]>();
    for (const raw of (itemRows ?? []) as Record<string, unknown>[]) {
      const vid = String(raw.visit_id);
      const list = itemsByVisit.get(vid) ?? [];
      list.push(parseVisitItemRow(raw));
      itemsByVisit.set(vid, list);
    }

    return {
      ok: true,
      data: rows.map((row) => parseVisitRow(row, itemsByVisit.get(String(row.id)) ?? [])),
    };
  } catch (err) {
    return {
      ok: false,
      kind: 'error',
      message: err instanceof Error ? err.message : 'Failed to load visits.',
    };
  }
}
