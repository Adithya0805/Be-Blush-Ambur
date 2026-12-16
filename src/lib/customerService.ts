import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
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
  if (raw instanceof Timestamp) return raw.toMillis();
  if (typeof (raw as { toMillis?: () => number }).toMillis === 'function') {
    return (raw as { toMillis: () => number }).toMillis();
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

  try {
    // Standard Firestore getDocs (rather than db.pipeline()) is used so offline persistentLocalCache
    // and owner-only security rules on /customers apply uniformly with low Spark-plan reads.
    const snapshot = await getDocs(collection(db, 'customers'));
    const items: CustomerProfileRecord[] = [];
    snapshot.forEach((docSnap) => {
      const d = docSnap.data() as Record<string, unknown>;
      const parsed = sanitizeCustomerProfileInput({
        ...(d as Partial<CustomerProfileRecord>),
        id: docSnap.id,
        createdAtMs: readTimestampMs(d.createdAt),
        updatedAtMs: readTimestampMs(d.updatedAt),
      });
      if (parsed) {
        items.push(parsed);
      }
    });
    writeCustomersCache(items);
    return { profiles: items, fromCache: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'customers');
  }
}

function buildCustomerFirestorePayload(
  record: CustomerProfileRecord,
  isCreate: boolean
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    id: record.id,
    phoneDigits: record.phoneDigits,
    phoneDisplay: record.phoneDisplay,
    name: record.name,
    vip: Boolean(record.vip),
    preferredChair: record.preferredChair,
    tags: record.tags,
    notes: record.notes,
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }
  return payload;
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

  const ref = doc(db, 'customers', clean.id);
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, buildCustomerFirestorePayload(clean, true));
    } else {
      await updateDoc(ref, buildCustomerFirestorePayload(clean, false));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `customers/${clean.id}`);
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
  try {
    await deleteDoc(doc(db, 'customers', key));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `customers/${key}`);
  }

  const current = readCustomersCache() ?? memoryCustomers ?? [];
  writeCustomersCache(current.filter((c) => c.id !== key));
}
