import { getSupabaseClient } from './supabaseClient';
import {
  CustomerProfileRecord,
  normalizeCustomerPhoneKey,
  sanitizeCustomerProfileInput,
} from './customerDirectoryRules';

export * from './customerDirectoryRules';

const ADMIN_CUSTOMERS_CACHE_KEY = 'beblush_admin_customers_cache_v1';
const ADMIN_CUSTOMERS_TTL_MS = 5 * 60 * 1000;

let memoryCustomers: CustomerProfileRecord[] | null = null;
let memoryCustomersFetchedAt = 0;

function readTimestampMs(raw: unknown): number | undefined {
  if (!raw) return undefined;
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string') {
    const ms = Date.parse(raw);
    return Number.isNaN(ms) ? undefined : ms;
  }
  return undefined;
}

function readCustomersCache(): CustomerProfileRecord[] | null {
  const now = Date.now();
  if (memoryCustomers && now - memoryCustomersFetchedAt <= ADMIN_CUSTOMERS_TTL_MS) {
    return memoryCustomers;
  }
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ADMIN_CUSTOMERS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      items?: CustomerProfileRecord[];
      fetchedAt?: number;
    };
    if (
      parsed &&
      Array.isArray(parsed.items) &&
      typeof parsed.fetchedAt === 'number' &&
      now - parsed.fetchedAt <= ADMIN_CUSTOMERS_TTL_MS
    ) {
      const clean = parsed.items
        .map((item) => sanitizeCustomerProfileInput(item))
        .filter((item): item is CustomerProfileRecord => item !== null);
      memoryCustomers = clean;
      memoryCustomersFetchedAt = parsed.fetchedAt;
      return clean;
    }
  } catch {
    // Ignore storage error
  }
  return null;
}

function writeCustomersCache(items: CustomerProfileRecord[]): number {
  const fetchedAt = Date.now();
  memoryCustomers = items;
  memoryCustomersFetchedAt = fetchedAt;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        ADMIN_CUSTOMERS_CACHE_KEY,
        JSON.stringify({ items, fetchedAt })
      );
    } catch {
      // Ignore quota error
    }
  }
  return fetchedAt;
}

export function invalidateAdminCustomersCache(): void {
  memoryCustomers = null;
  memoryCustomersFetchedAt = 0;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(ADMIN_CUSTOMERS_CACHE_KEY);
    } catch {
      // Ignore
    }
  }
}

export async function fetchAdminCustomerProfiles(options?: {
  forceRefresh?: boolean;
}): Promise<{ profiles: CustomerProfileRecord[]; fromCache: boolean }> {
  if (!options?.forceRefresh) {
    const cached = readCustomersCache();
    if (cached) {
      return { profiles: cached, fromCache: true };
    }
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { profiles: readCustomersCache() ?? [], fromCache: true };
  }

  // Customer directory is derived from bookings in Supabase (and optional local/DB notes)
  const { data, error } = await supabase
    .from('bookings')
    .select('id, customer_name, customer_phone, chair, created_at, updated_at')
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw error;

  const byPhone = new Map<string, CustomerProfileRecord>();
  (data ?? []).forEach((row: Record<string, unknown>) => {
    const parsed = sanitizeCustomerProfileInput({
      phoneDigits: String(row.customer_phone ?? ''),
      phoneDisplay: String(row.customer_phone ?? ''),
      name: String(row.customer_name ?? 'Guest'),
      preferredChair: row.chair === 'bridal' ? 'bridal' : 'salon',
      createdAtMs: readTimestampMs(row.created_at),
      updatedAtMs: readTimestampMs(row.updated_at),
    });
    if (parsed && !byPhone.has(parsed.id)) {
      byPhone.set(parsed.id, parsed);
    }
  });
  const items = Array.from(byPhone.values());
  writeCustomersCache(items);
  return { profiles: items, fromCache: false };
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

  const saved: CustomerProfileRecord = {
    ...clean,
    updatedAtMs: Date.now(),
  };
  const current = readCustomersCache() ?? memoryCustomers ?? [];
  const nextList = [...current.filter((c) => c.id !== saved.id), saved];
  writeCustomersCache(nextList);
  return saved;
}

export async function deleteAdminCustomerProfile(phoneKeyOrId: string): Promise<void> {
  const key = normalizeCustomerPhoneKey(phoneKeyOrId) || phoneKeyOrId.trim();
  if (!key || key.length < 10) {
    throw new Error('Invalid customer profile ID.');
  }
  const current = readCustomersCache() ?? memoryCustomers ?? [];
  writeCustomersCache(current.filter((c) => c.id !== key));
}
