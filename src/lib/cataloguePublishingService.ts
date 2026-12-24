import { getSupabaseClient } from './supabaseClient';
import {
  formatServicePriceDisplay,
  VALID_SERVICE_CATEGORIES,
  isValidWaxingVariant,
  type CatalogServiceRecord,
} from './serviceCatalogRules';
import {
  planCatalogueChanges,
  type CatalogueChange,
  type CataloguePlanIssue,
  type CataloguePublishPlan,
} from './catalogueChangePlan';
import { validateBookingDurationMinutes } from './bookingRules';
import type { ServiceCategoryId } from '../data/serviceMenuData';

export const ATOMIC_CATALOGUE_PUBLISH_RPC = 'admin_publish_catalogue_changes';

/**
 * Live atomic publishing stays disabled by default until migration 013 (and
 * companion 016) are deployed and verified in staging/production.
 */
export function isLiveCataloguePublishingEnabled(): boolean {
  const env = (import.meta as { env?: Record<string, string | undefined> }).env;
  return env?.VITE_ENABLE_ATOMIC_CATALOGUE_PUBLISH === 'true';
}

export interface CatalogueDbServicePayload {
  id: string;
  category_id: string;
  category_label: string;
  subgroup_title: string;
  name: string;
  name_ta: string | null;
  price: number;
  price_display: string;
  is_onwards: boolean;
  qualifier: string | null;
  waxing_variant: 'hot' | 'flavour' | 'rollon' | null;
  booking_service_id: string;
  estimated_minutes: number;
  is_regular_essential: boolean;
  is_effective_pick: boolean;
  benefit_hint: string | null;
  benefit_hint_ta: string | null;
  published: boolean;
  sort_order: number;
  updated_at?: string | null;
}

export interface AtomicCatalogueChangeEntry {
  kind: 'create' | 'update' | 'unpublish';
  id: string;
  expected: CatalogueDbServicePayload | null;
  after: CatalogueDbServicePayload;
}

export interface CatalogueValidationError {
  id: string;
  field: string;
  code:
    | 'invalid-id'
    | 'invalid-category'
    | 'invalid-category-label'
    | 'invalid-subgroup'
    | 'invalid-name'
    | 'invalid-name-ta'
    | 'invalid-price'
    | 'invalid-duration'
    | 'invalid-qualifier'
    | 'invalid-waxing-variant'
    | 'invalid-booking-group'
    | 'invalid-benefit'
    | 'invalid-benefit-ta'
    | 'invalid-flag'
    | 'invalid-sort-order'
    | 'invalid-unpublish';
  message: string;
}

export interface AtomicRpcResult {
  request_id: string;
  affected_ids: string[];
  affected_count: number;
  services: Record<string, unknown>[];
}

export type CataloguePublishOutcome =
  | {
      status: 'success';
      requestId: string;
      affectedIds: string[];
      authoritativeRows: CatalogServiceRecord[];
      enquiryOnlyIds: string[];
    }
  | {
      status: 'validation-error';
      stage: 'pre-submission' | 'rejected';
      requestId: string;
      errors: CatalogueValidationError[];
      message: string;
    }
  | {
      status: 'unauthorized';
      stage: 'rejected';
      requestId: string;
      message: string;
    }
  | {
      status: 'conflict';
      stage: 'pre-submission' | 'rejected';
      requestId: string;
      issues: CataloguePlanIssue[];
      freshRows: CatalogServiceRecord[];
      message: string;
    }
  | {
      status: 'rpc-unavailable';
      stage: 'pre-submission' | 'rejected';
      requestId: string;
      message: string;
    }
  | {
      status: 'network-error';
      stage: 'pre-submission' | 'unknown';
      requestId: string;
      message: string;
    }
  | {
      status: 'unknown-outcome';
      requestId: string;
      message: string;
    }
  | {
      status: 'refresh-failed';
      requestId: string;
      affectedIds: string[];
      message: string;
    }
  | {
      status: 'reconciliation-required';
      requestId: string;
      affectedIds: string[];
      mismatchedIds: string[];
      message: string;
    };

export interface ExecuteAtomicPublishOptions {
  base: readonly CatalogServiceRecord[];
  draft: readonly CatalogServiceRecord[];
  requestId?: string;
  allowLiveRpc?: boolean;
  fetchFreshCatalogue: () => Promise<CatalogServiceRecord[]>;
  invokePublishRpc?: (
    requestId: string,
    changes: AtomicCatalogueChangeEntry[]
  ) => Promise<{ data: AtomicRpcResult | null; error: { code?: string; message?: string } | null }>;
  onAfterVerifiedPublish?: (authoritativeRows: CatalogServiceRecord[]) => void | Promise<void>;
}

const SERVICE_ID_RE = /^[a-zA-Z0-9_-]{2,64}$/;

export function isUncertainPublishOutcome(outcome: CataloguePublishOutcome): boolean {
  if (outcome.status === 'unknown-outcome') return true;
  if (outcome.status === 'refresh-failed') return true;
  if (outcome.status === 'reconciliation-required') return true;
  if (outcome.status === 'network-error' && outcome.stage === 'unknown') return true;
  return false;
}

export function createPublishRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `catpub_${crypto.randomUUID().replace(/-/g, '')}`;
  }
  return `catpub_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Validates a single service record strictly against the existing
 * `public.services` schema without silently clamping or coercing invalid values.
 */
export function validateCataloguePublishRecord(
  record: CatalogServiceRecord,
  kind: 'create' | 'update' | 'unpublish'
): { errors: CatalogueValidationError[]; enquiryOnly: boolean } {
  const errors: CatalogueValidationError[] = [];
  const id = typeof record.id === 'string' ? record.id.trim() : '';

  if (!SERVICE_ID_RE.test(id)) {
    errors.push({
      id: record.id ?? '',
      field: 'id',
      code: 'invalid-id',
      message: 'Service ID must be 2–64 alphanumeric, hyphen, or underscore characters.',
    });
  }

  if (!VALID_SERVICE_CATEGORIES.includes(record.categoryId as ServiceCategoryId)) {
    errors.push({
      id,
      field: 'category_id',
      code: 'invalid-category',
      message: 'Category reference is invalid.',
    });
  }

  const catLabel = typeof record.categoryLabel === 'string' ? record.categoryLabel.trim() : '';
  if (catLabel.length < 1 || catLabel.length > 40) {
    errors.push({
      id,
      field: 'category_label',
      code: 'invalid-category-label',
      message: 'Category label must be 1–40 characters.',
    });
  }

  const subgroup = typeof record.subgroupTitle === 'string' ? record.subgroupTitle.trim() : '';
  if (subgroup.length < 1 || subgroup.length > 60) {
    errors.push({
      id,
      field: 'subgroup_title',
      code: 'invalid-subgroup',
      message: 'Subgroup title must be 1–60 characters.',
    });
  }

  const name = typeof record.name === 'string' ? record.name.trim() : '';
  if (name.length < 2 || name.length > 80) {
    errors.push({
      id,
      field: 'name',
      code: 'invalid-name',
      message: 'English name must be 2–80 characters.',
    });
  }

  if (record.nameTa !== undefined && record.nameTa !== null) {
    if (typeof record.nameTa !== 'string' || record.nameTa.trim().length > 100) {
      errors.push({
        id,
        field: 'name_ta',
        code: 'invalid-name-ta',
        message: 'Tamil name must be 100 characters or fewer.',
      });
    }
  }

  if (
    typeof record.price !== 'number' ||
    !Number.isFinite(record.price) ||
    !Number.isInteger(record.price) ||
    record.price < 0 ||
    record.price > 500000
  ) {
    errors.push({
      id,
      field: 'price',
      code: 'invalid-price',
      message: 'Price must be a whole INR integer between 0 and 500000.',
    });
  }

  if (
    typeof record.estimatedMinutes !== 'number' ||
    !Number.isFinite(record.estimatedMinutes) ||
    !Number.isInteger(record.estimatedMinutes) ||
    record.estimatedMinutes < 5 ||
    record.estimatedMinutes > 480
  ) {
    errors.push({
      id,
      field: 'estimated_minutes',
      code: 'invalid-duration',
      message: 'Duration must be a whole integer between 5 and 480 minutes.',
    });
  }

  if (record.qualifier !== undefined && record.qualifier !== null && record.qualifier.trim().length > 40) {
    errors.push({
      id,
      field: 'qualifier',
      code: 'invalid-qualifier',
      message: 'Price qualifier must be 40 characters or fewer.',
    });
  }

  if (
    record.waxingVariant !== undefined &&
    record.waxingVariant !== null &&
    !isValidWaxingVariant(record.waxingVariant)
  ) {
    errors.push({
      id,
      field: 'waxing_variant',
      code: 'invalid-waxing-variant',
      message: 'Waxing variant must be hot, flavour, or rollon.',
    });
  }

  const bookingGroup = typeof record.bookingServiceId === 'string' ? record.bookingServiceId.trim() : '';
  if (bookingGroup.length < 1 || bookingGroup.length > 40) {
    errors.push({
      id,
      field: 'booking_service_id',
      code: 'invalid-booking-group',
      message: 'Booking group must be 1–40 characters.',
    });
  }

  if (record.benefitHint !== undefined && record.benefitHint !== null && record.benefitHint.trim().length > 140) {
    errors.push({
      id,
      field: 'benefit_hint',
      code: 'invalid-benefit',
      message: 'English benefit hint must be 140 characters or fewer.',
    });
  }

  if (
    record.benefitHintTa !== undefined &&
    record.benefitHintTa !== null &&
    record.benefitHintTa.trim().length > 160
  ) {
    errors.push({
      id,
      field: 'benefit_hint_ta',
      code: 'invalid-benefit-ta',
      message: 'Tamil benefit hint must be 160 characters or fewer.',
    });
  }

  if (
    typeof record.published !== 'boolean' ||
    typeof record.isOnwards !== 'boolean' ||
    typeof record.isRegularEssential !== 'boolean' ||
    typeof record.isEffectivePick !== 'boolean'
  ) {
    errors.push({
      id,
      field: 'published',
      code: 'invalid-flag',
      message: 'Visibility and flag fields must be booleans.',
    });
  }

  if (kind === 'unpublish' && record.published === true) {
    errors.push({
      id,
      field: 'published',
      code: 'invalid-unpublish',
      message: 'Unpublish changes must set published to false.',
    });
  }

  if (
    typeof record.sortOrder !== 'number' ||
    !Number.isFinite(record.sortOrder) ||
    !Number.isInteger(record.sortOrder) ||
    record.sortOrder < 0 ||
    record.sortOrder > 10000
  ) {
    errors.push({
      id,
      field: 'sort_order',
      code: 'invalid-sort-order',
      message: 'Display order must be a whole integer between 0 and 10000.',
    });
  }

  const enquiryOnly =
    Number.isInteger(record.estimatedMinutes) &&
    record.estimatedMinutes >= 5 &&
    record.estimatedMinutes <= 480 &&
    !validateBookingDurationMinutes(record.estimatedMinutes).valid;

  return { errors, enquiryOnly };
}

function toDbPayload(
  record: CatalogServiceRecord,
  includeUpdatedAt: boolean
): CatalogueDbServicePayload {
  const payload: CatalogueDbServicePayload = {
    id: record.id.trim(),
    category_id: record.categoryId,
    category_label: record.categoryLabel.trim(),
    subgroup_title: record.subgroupTitle.trim(),
    name: record.name.trim(),
    name_ta: record.nameTa?.trim() ? record.nameTa.trim() : null,
    price: record.price,
    price_display: formatServicePriceDisplay(record.price, Boolean(record.isOnwards)),
    is_onwards: Boolean(record.isOnwards),
    qualifier: record.qualifier?.trim() ? record.qualifier.trim() : null,
    waxing_variant: record.waxingVariant ?? null,
    booking_service_id: record.bookingServiceId.trim(),
    estimated_minutes: record.estimatedMinutes,
    is_regular_essential: Boolean(record.isRegularEssential),
    is_effective_pick: Boolean(record.isEffectivePick),
    benefit_hint: record.benefitHint?.trim() ? record.benefitHint.trim() : null,
    benefit_hint_ta: record.benefitHintTa?.trim() ? record.benefitHintTa.trim() : null,
    published: Boolean(record.published),
    sort_order: record.sortOrder,
  };
  if (includeUpdatedAt && typeof record.updatedAtMs === 'number' && Number.isFinite(record.updatedAtMs)) {
    payload.updated_at = new Date(record.updatedAtMs).toISOString();
  }
  return payload;
}

export function buildAtomicPublishPayload(
  plan: CataloguePublishPlan
): {
  entries: AtomicCatalogueChangeEntry[];
  errors: CatalogueValidationError[];
  enquiryOnlyIds: string[];
} {
  const errors: CatalogueValidationError[] = [];
  const enquiryOnlyIds: string[] = [];
  const entries: AtomicCatalogueChangeEntry[] = [];

  for (const change of plan.changes as CatalogueChange[]) {
    const validation = validateCataloguePublishRecord(change.after, change.kind);
    if (validation.errors.length > 0) {
      errors.push(...validation.errors);
      continue;
    }
    if (validation.enquiryOnly) {
      enquiryOnlyIds.push(change.id);
    }
    entries.push({
      kind: change.kind,
      id: change.id,
      expected: change.before ? toDbPayload(change.before, true) : null,
      after: toDbPayload(change.after, false),
    });
  }

  return { entries, errors, enquiryOnlyIds };
}

function defaultInvokePublishRpc(
  requestId: string,
  changes: AtomicCatalogueChangeEntry[]
): Promise<{ data: AtomicRpcResult | null; error: { code?: string; message?: string } | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return Promise.resolve({
      data: null,
      error: { code: 'RPC_UNAVAILABLE', message: 'Database connection is unavailable.' },
    });
  }
  return supabase.rpc(ATOMIC_CATALOGUE_PUBLISH_RPC, {
    p_request_id: requestId,
    p_changes: changes,
  }) as unknown as Promise<{
    data: AtomicRpcResult | null;
    error: { code?: string; message?: string } | null;
  }>;
}

function classifyRpcError(
  error: { code?: string; message?: string },
  requestId: string,
  freshRows: CatalogServiceRecord[]
): CataloguePublishOutcome {
  const code = (error.code ?? '').toUpperCase();
  const msg = (error.message ?? '').toLowerCase();

  if (code === '42501' || msg.includes('administrator access') || msg.includes('authentication required')) {
    return {
      status: 'unauthorized',
      stage: 'rejected',
      requestId,
      message: 'Your administrator session is not authorized to publish catalogue changes.',
    };
  }
  if (
    code === '40001' ||
    code === '23505' ||
    msg.includes('conflict:') ||
    msg.includes('concurrent modification') ||
    msg.includes('already exists')
  ) {
    return {
      status: 'conflict',
      stage: 'rejected',
      requestId,
      issues: [],
      freshRows,
      message: 'Another administrator updated one or more services. Review the latest values and try again.',
    };
  }
  if (
    code === 'PGRST202' ||
    code === '42883' ||
    code === 'RPC_UNAVAILABLE' ||
    msg.includes('could not find the function') ||
    msg.includes('does not exist')
  ) {
    return {
      status: 'rpc-unavailable',
      stage: 'rejected',
      requestId,
      message: 'The atomic catalogue publishing service is not deployed yet. Draft changes are preserved.',
    };
  }
  if (code === '22023') {
    return {
      status: 'validation-error',
      stage: 'rejected',
      requestId,
      errors: [],
      message: 'One or more service fields failed server validation.',
    };
  }
  if (msg.includes('timeout') || msg.includes('timed out') || msg.includes('abort')) {
    return {
      status: 'unknown-outcome',
      requestId,
      message: 'The publish request timed out. Refresh and reconcile the catalogue before retrying.',
    };
  }
  return {
    status: 'network-error',
    stage: 'unknown',
    requestId,
    message: 'Unable to confirm publication due to a connection error. Draft changes are preserved.',
  };
}

function recordsMatchApprovedPayload(
  persisted: CatalogServiceRecord,
  approved: CatalogueDbServicePayload
): boolean {
  return (
    persisted.id === approved.id &&
    persisted.categoryId === approved.category_id &&
    persisted.categoryLabel.trim() === approved.category_label &&
    persisted.subgroupTitle.trim() === approved.subgroup_title &&
    persisted.name.trim() === approved.name &&
    (persisted.nameTa?.trim() || null) === approved.name_ta &&
    persisted.price === approved.price &&
    Boolean(persisted.isOnwards) === approved.is_onwards &&
    (persisted.qualifier?.trim() || null) === approved.qualifier &&
    (persisted.waxingVariant ?? null) === approved.waxing_variant &&
    persisted.bookingServiceId.trim() === approved.booking_service_id &&
    persisted.estimatedMinutes === approved.estimated_minutes &&
    Boolean(persisted.isRegularEssential) === approved.is_regular_essential &&
    Boolean(persisted.isEffectivePick) === approved.is_effective_pick &&
    (persisted.benefitHint?.trim() || null) === approved.benefit_hint &&
    (persisted.benefitHintTa?.trim() || null) === approved.benefit_hint_ta &&
    Boolean(persisted.published) === approved.published &&
    persisted.sortOrder === approved.sort_order
  );
}

/**
 * Executes the atomic changed-record publishing workflow.
 * - Never falls back to legacy `publishAdminServicesCatalog`.
 * - Never deletes omitted service records.
 * - Verifies returned request_id, affected_count, exact affected IDs, AND
 *   every persisted field on re-fetched authoritative records before returning
 *   `status: 'success'`.
 */
export async function executeAtomicCataloguePublish(
  options: ExecuteAtomicPublishOptions
): Promise<CataloguePublishOutcome> {
  const requestId = options.requestId ?? createPublishRequestId();
  const allowLiveRpc = options.allowLiveRpc ?? isLiveCataloguePublishingEnabled();

  if (!allowLiveRpc && !options.invokePublishRpc) {
    return {
      status: 'rpc-unavailable',
      stage: 'pre-submission',
      requestId,
      message: 'Live atomic catalogue publishing is disabled until the database contract is approved and deployed.',
    };
  }

  // 1. Fresh authoritative snapshot before comparing
  let freshRows: CatalogServiceRecord[];
  try {
    freshRows = await options.fetchFreshCatalogue();
  } catch {
    return {
      status: 'network-error',
      stage: 'pre-submission',
      requestId,
      message: 'Unable to fetch a fresh verified catalogue snapshot before publishing.',
    };
  }

  // 2. Three-way change plan
  const plan = planCatalogueChanges(options.base, options.draft, freshRows);
  if (plan.issues.length > 0) {
    return {
      status: 'conflict',
      stage: 'pre-submission',
      requestId,
      issues: plan.issues,
      freshRows,
      message: 'Conflicts detected against the latest verified catalogue. Review before publishing.',
    };
  }

  if (plan.changes.length === 0) {
    return {
      status: 'validation-error',
      stage: 'pre-submission',
      requestId,
      errors: [],
      message: 'There are no pending catalogue changes to publish.',
    };
  }

  // 3. Strict validation & explicit payload
  const { entries, errors, enquiryOnlyIds } = buildAtomicPublishPayload(plan);
  if (errors.length > 0) {
    return {
      status: 'validation-error',
      stage: 'pre-submission',
      requestId,
      errors,
      message: 'Some draft services have invalid fields and must be corrected before publishing.',
    };
  }

  const expectedIds = entries.map((e) => e.id).sort();

  // 4. Invoke atomic RPC (no legacy fallback!)
  const invoke = options.invokePublishRpc ?? defaultInvokePublishRpc;
  let rpcResponse: { data: AtomicRpcResult | null; error: { code?: string; message?: string } | null };
  try {
    rpcResponse = await invoke(requestId, entries);
  } catch (err) {
    const raw = err instanceof Error ? err.message.toLowerCase() : '';
    if (raw.includes('timeout') || raw.includes('timed out') || raw.includes('abort')) {
      return {
        status: 'unknown-outcome',
        requestId,
        message: 'The publish request timed out. Refresh and reconcile the catalogue before retrying.',
      };
    }
    return {
      status: 'network-error',
      stage: 'unknown',
      requestId,
      message: 'Unable to reach the publishing service. Draft changes are preserved.',
    };
  }

  if (rpcResponse.error) {
    const classified = classifyRpcError(rpcResponse.error, requestId, freshRows);
    if (classified.status === 'conflict') {
      try {
        const latestRows = await options.fetchFreshCatalogue();
        const latestPlan = planCatalogueChanges(options.base, options.draft, latestRows);
        return {
          ...classified,
          freshRows: latestRows,
          issues: latestPlan.issues,
        };
      } catch {
        return classified;
      }
    }
    return classified;
  }

  // 5. Verify exact request_id, affected_count, and affected service IDs
  const returnedRequestId = rpcResponse.data?.request_id ?? '';
  const returnedCount = rpcResponse.data?.affected_count;
  const returnedIds = Array.isArray(rpcResponse.data?.affected_ids)
    ? [...rpcResponse.data.affected_ids].sort()
    : [];
  const exactMatch =
    returnedRequestId === requestId &&
    returnedCount === expectedIds.length &&
    returnedIds.length === expectedIds.length &&
    returnedIds.every((id, idx) => id === expectedIds[idx]);

  if (!exactMatch) {
    return {
      status: 'unknown-outcome',
      requestId,
      message: 'The publishing response did not match the expected request ID, count, or service IDs. Reconcile before retrying.',
    };
  }

  // 6. Re-fetch authoritative records and verify every persisted field
  let authoritativeRows: CatalogServiceRecord[];
  try {
    authoritativeRows = await options.fetchFreshCatalogue();
  } catch {
    return {
      status: 'refresh-failed',
      requestId,
      affectedIds: returnedIds,
      message: 'Changes were saved, but the updated catalogue could not be refreshed. Reload before editing further.',
    };
  }

  const persistedById = new Map(authoritativeRows.map((row) => [row.id, row]));
  const mismatchedIds: string[] = [];
  for (const entry of entries) {
    const persisted = persistedById.get(entry.id);
    if (!persisted || !recordsMatchApprovedPayload(persisted, entry.after)) {
      mismatchedIds.push(entry.id);
    }
  }

  if (mismatchedIds.length > 0) {
    return {
      status: 'reconciliation-required',
      requestId,
      affectedIds: returnedIds,
      mismatchedIds,
      message: 'Authoritative catalogue records differ from the approved change payload. Review and reconcile before clearing drafts.',
    };
  }

  if (options.onAfterVerifiedPublish) {
    try {
      await options.onAfterVerifiedPublish(authoritativeRows);
    } catch {
      return {
        status: 'refresh-failed',
        requestId,
        affectedIds: returnedIds,
        message: 'Changes were verified, but post-publication synchronization failed. Refresh the public catalogue.',
      };
    }
  }

  return {
    status: 'success',
    requestId,
    affectedIds: returnedIds,
    authoritativeRows,
    enquiryOnlyIds,
  };
}
