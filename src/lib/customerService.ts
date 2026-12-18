import {
  clearLegacyPrivateBrowserCaches,
  getAdminCacheSessionEpoch,
} from './adminCache';
import { getSupabaseClient } from './supabaseClient';
import {
  CustomerProfileRecord,
  normalizeCustomerPhoneKey,
  sanitizeCustomerProfileInput,
} from './customerDirectoryRules';

export * from './customerDirectoryRules';

const ADMIN_CUSTOMERS_TTL_MS = 5 * 60 * 1000;

let memoryCustomers: CustomerProfileRecord[] | null = null;
let memoryCustomersFetchedAt = 0;
let memoryCustomersSessionEpoch = 0;

function readTimestampMs(raw: unknown): number | undefined {
  if (!raw) return undefined;
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string') {
    const ms = Date.parse(raw);
    return Number.isNaN(ms) ? undefined : ms;
  }
  return undefined;
}

function parseCustomerRow(row: Record<string, unknown>): CustomerProfileRecord | null {
  const phone = String(row.phone ?? '');
  return sanitizeCustomerProfileInput({
    id: phone,
    phoneDigits: phone,
    phoneDisplay: phone,
    name: String(row.name ?? 'Guest'),
    vip: Boolean(row.vip),
    preferredChair: row.preferred_chair === 'bridal' ? 'bridal' : 'salon',
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    notes: String(row.notes ?? ''),
    createdAtMs: readTimestampMs(row.created_at),
    updatedAtMs: readTimestampMs(row.updated_at),
  });
}

function readCustomersCache(): CustomerProfileRecord[] | null {
  const now = Date.now();
  const currentEpoch = getAdminCacheSessionEpoch();
  if (
    memoryCustomers &&
    memoryCustomersSessionEpoch === currentEpoch &&
    now - memoryCustomersFetchedAt <= ADMIN_CUSTOMERS_TTL_MS
  ) {
    return memoryCustomers;
  }
  return null;
}

function writeCustomersCache(
  items: CustomerProfileRecord[],
  expectedEpoch: number = getAdminCacheSessionEpoch()
): boolean {
  if (expectedEpoch !== getAdminCacheSessionEpoch()) {
    return false;
  }
  memoryCustomers = items;
  memoryCustomersFetchedAt = Date.now();
  memoryCustomersSessionEpoch = expectedEpoch;
  return true;
}

export function invalidateAdminCustomersCache(): void {
  memoryCustomers = null;
  memoryCustomersFetchedAt = 0;
  memoryCustomersSessionEpoch = 0;
  clearLegacyPrivateBrowserCaches();
}

export async function fetchAdminCustomerProfiles(options?: {
  forceRefresh?: boolean;
}): Promise<{ profiles: CustomerProfileRecord[]; fromCache: boolean; isTruncated: boolean }> {
  if (!options?.forceRefresh) {
    const cached = readCustomersCache();
    if (cached) {
      return {
        profiles: cached,
        fromCache: true,
        isTruncated: cached.length >= 500,
      };
    }
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    const fallback = readCustomersCache() ?? [];
    return { profiles: fallback, fromCache: true, isTruncated: false };
  }

  const requestEpoch = getAdminCacheSessionEpoch();
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .order('updated_at', { ascending: false })
    .order('phone', { ascending: true })
    .limit(500);
  if (error) throw new Error(error.message);

  const items: CustomerProfileRecord[] = [];
  (data ?? []).forEach((row: Record<string, unknown>) => {
    const parsed = parseCustomerRow(row);
    if (parsed) items.push(parsed);
  });
  writeCustomersCache(items, requestEpoch);
  return { profiles: items, fromCache: false, isTruncated: items.length >= 500 };
}

export interface CustomerDirectoryPageParams {
  search?: string;
  vipOnly?: boolean;
  preferredChair?: 'all' | 'salon' | 'bridal';
  sortOrder?: 'updated_desc' | 'name_asc';
  page?: number;
  pageSize?: number;
}

export interface CustomerDirectoryPageResult {
  profiles: CustomerProfileRecord[];
  totalCount: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

/**
 * Server-backed paginated query for saved customer profiles with deterministic tie-breaker.
 */
export async function fetchAdminCustomersPage(
  params: CustomerDirectoryPageParams
): Promise<CustomerDirectoryPageResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Database unreachable. Cannot load customers.');
  }
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(10, params.pageSize ?? 25));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase.from('customers').select('*', { count: 'exact' });

  if (params.vipOnly) {
    query = query.eq('vip', true);
  }
  if (params.preferredChair && params.preferredChair !== 'all') {
    query = query.eq('preferred_chair', params.preferredChair);
  }

  const rawSearch = (params.search ?? '').trim();
  if (rawSearch) {
    const safeTerm = rawSearch.replace(/[,()%*]/g, ' ').trim();
    const digits = rawSearch.replace(/\D/g, '').slice(-10);
    const orParts = [
      `name.ilike.%${safeTerm}%`,
      `phone.ilike.%${digits || safeTerm}%`,
    ];
    query = query.or(orParts.join(','));
  }

  if (params.sortOrder === 'name_asc') {
    query = query.order('name', { ascending: true }).order('phone', { ascending: true });
  } else {
    query = query.order('updated_at', { ascending: false }).order('phone', { ascending: true });
  }

  const { data, error, count } = await query.range(from, to);
  if (error) throw new Error(error.message);

  const profiles: CustomerProfileRecord[] = [];
  (data ?? []).forEach((row: Record<string, unknown>) => {
    const parsed = parseCustomerRow(row);
    if (parsed) profiles.push(parsed);
  });

  const totalCount = typeof count === 'number' ? count : from + profiles.length;
  return {
    profiles,
    totalCount,
    page,
    pageSize,
    hasMore: from + profiles.length < totalCount,
  };
}

export async function fetchAdminCustomerByPhone(
  phoneKeyOrRaw: string
): Promise<CustomerProfileRecord | null> {
  const key = normalizeCustomerPhoneKey(phoneKeyOrRaw);
  if (!key || key.length < 10) return null;
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const phone10 = key.slice(-10);
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .eq('phone', phone10)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? parseCustomerRow(data as Record<string, unknown>) : null;
}

export class DuplicateCustomerError extends Error {
  existingProfile: CustomerProfileRecord;
  constructor(existingProfile: CustomerProfileRecord) {
    super(`A customer profile already exists for ${existingProfile.phoneDisplay}.`);
    this.name = 'DuplicateCustomerError';
    this.existingProfile = existingProfile;
  }
}

/**
 * Creates a new saved customer profile only if the normalized 10-digit mobile number
 * does not already exist (never silently overwrites via upsert).
 */
export async function createAdminCustomerProfile(
  raw: Partial<CustomerProfileRecord> & { phoneDigits?: string; phoneDisplay?: string }
): Promise<CustomerProfileRecord> {
  const clean = sanitizeCustomerProfileInput(raw);
  if (!clean) {
    throw new Error(
      'Enter a valid customer name (min 2 chars) and 10-digit WhatsApp/mobile number.'
    );
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Database unreachable. Cannot create customer profile.');
  }

  const phone10 = clean.phoneDigits.slice(-10);
  const existing = await fetchAdminCustomerByPhone(phone10);
  if (existing) {
    throw new DuplicateCustomerError(existing);
  }

  const requestEpoch = getAdminCacheSessionEpoch();
  const { data: inserted, error } = await supabase
    .from('customers')
    .insert({
      phone: phone10,
      name: clean.name,
      vip: Boolean(clean.vip),
      preferred_chair: clean.preferredChair,
      tags: clean.tags,
      notes: clean.notes,
    })
    .select('*');
  if (error) {
    if (error.code === '23505') {
      const refetch = await fetchAdminCustomerByPhone(phone10);
      if (refetch) throw new DuplicateCustomerError(refetch);
    }
    throw new Error(error.message);
  }
  if (!inserted || inserted.length === 0) {
    throw new Error('Create failed: 0 customer rows inserted (verify admin permissions).');
  }

  const saved = parseCustomerRow(inserted[0] as Record<string, unknown>) ?? {
    ...clean,
    updatedAtMs: Date.now(),
  };
  const current = readCustomersCache() ?? [];
  writeCustomersCache([saved, ...current.filter((c) => c.id !== saved.id)], requestEpoch);
  return saved;
}

/**
 * Updates an explicitly selected customer profile by immutable 10-digit phone ID.
 */
export async function updateAdminCustomerProfile(
  phoneKey: string,
  raw: Partial<CustomerProfileRecord> & { phoneDigits?: string; phoneDisplay?: string }
): Promise<CustomerProfileRecord> {
  const normalizedId = normalizeCustomerPhoneKey(phoneKey);
  if (!normalizedId || normalizedId.length < 10) {
    throw new Error('Invalid customer profile ID.');
  }
  const phone10 = normalizedId.slice(-10);
  const clean = sanitizeCustomerProfileInput({
    ...raw,
    id: normalizedId,
    phoneDigits: phone10,
    phoneDisplay: phone10,
  });
  if (!clean) {
    throw new Error('Enter a valid customer name (min 2 chars).');
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Database unreachable. Cannot update customer profile.');
  }

  const requestEpoch = getAdminCacheSessionEpoch();
  const { data: updated, error } = await supabase
    .from('customers')
    .update({
      name: clean.name,
      vip: Boolean(clean.vip),
      preferred_chair: clean.preferredChair,
      tags: clean.tags,
      notes: clean.notes,
    })
    .eq('phone', phone10)
    .select('*');
  if (error) throw new Error(error.message);
  if (!updated || updated.length === 0) {
    throw new Error('Update failed: 0 customer rows updated (verify admin permissions).');
  }

  const saved = parseCustomerRow(updated[0] as Record<string, unknown>) ?? {
    ...clean,
    updatedAtMs: Date.now(),
  };
  const current = readCustomersCache() ?? [];
  writeCustomersCache(
    [...current.filter((c) => c.id !== saved.id), saved],
    requestEpoch
  );
  return saved;
}

export async function saveAdminCustomerProfile(
  raw: Partial<CustomerProfileRecord> & { phoneDigits?: string; phoneDisplay?: string }
): Promise<CustomerProfileRecord> {
  const clean = sanitizeCustomerProfileInput(raw);
  if (!clean) {
    throw new Error(
      'Enter a valid customer name (min 2 chars) and 10-digit WhatsApp/mobile number.'
    );
  }
  const existing = await fetchAdminCustomerByPhone(clean.phoneDigits);
  if (existing) {
    return updateAdminCustomerProfile(existing.id, raw);
  }
  return createAdminCustomerProfile(raw);
}

export async function deleteAdminCustomerProfile(phoneKeyOrId: string): Promise<void> {
  const key = normalizeCustomerPhoneKey(phoneKeyOrId) || phoneKeyOrId.trim();
  if (!key || key.length < 10) {
    throw new Error('Invalid customer profile ID.');
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Database unreachable. Cannot delete customer profile.');
  }
  const requestEpoch = getAdminCacheSessionEpoch();
  const phone10 = key.slice(-10);
  const { data: deleted, error } = await supabase
    .from('customers')
    .delete()
    .eq('phone', phone10)
    .select('phone');
  if (error) throw new Error(error.message);
  if (!deleted || deleted.length === 0) {
    throw new Error('Delete failed: 0 customer rows removed.');
  }
  const current = readCustomersCache() ?? [];
  writeCustomersCache(
    current.filter((c) => c.id !== key),
    requestEpoch
  );
}
