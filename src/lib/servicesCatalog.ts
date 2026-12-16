import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  isFirestoreQuotaOrUnavailableError,
  OperationType,
} from './firebase';
import {
  ALL_MENU_SERVICES,
  EnrichedMenuServiceItem,
  SERVICE_MENU_CATEGORIES,
  ServiceCategory,
  ServiceCategoryId,
  WaxingVariantId,
} from '../data/serviceMenuData';

import {
  CatalogServiceRecord,
  CATEGORY_LABELS_TA,
  DEFAULT_SERVICE_TA_NAMES,
  filterPublishedCatalogServices,
  formatServicePriceDisplay,
  formatServicePriceLocalized,
  generateServiceId,
  getLocalizedCategoryLabel,
  getLocalizedServiceBenefit,
  getLocalizedServiceName,
  PUBLIC_SERVICES_DOC_ID,
  sanitizeCatalogServiceItem,
  sanitizePublicServicesList,
  serializeServiceItemForFirestore,
  sortServicesByOrder,
} from './serviceCatalogRules';

export * from './serviceCatalogRules';

export interface SaveCatalogServiceInput {
  id?: string;
  name: string;
  nameTa?: string;
  categoryId: ServiceCategoryId;
  subgroupTitle: string;
  price: number;
  isOnwards: boolean;
  qualifier?: string;
  waxingVariant?: WaxingVariantId | '';
  bookingServiceId: string;
  estimatedMinutes: number;
  isRegularEssential: boolean;
  isEffectivePick: boolean;
  benefitHint?: string;
  benefitHintTa?: string;
  published: boolean;
  sortOrder?: number;
}

export type PublicDocSyncSource = 'cache' | 'live' | 'fallback_empty' | 'fallback_error';

export interface PublicSyncStatus {
  source: PublicDocSyncSource;
  fromCache: boolean;
  isQuotaError: boolean;
  lastError: string;
  updatedAtMs?: number;
}

const PUBLIC_CACHE_KEY = 'beblush_public_services_doc_v2';
const ADMIN_DRAFT_SERVICES_KEY = 'beblush_admin_draft_services_v1';

const CATEGORY_META_MAP = new Map(
  SERVICE_MENU_CATEGORIES.map((c) => [c.id, c])
);

export const DEFAULT_CATALOG_SERVICES: CatalogServiceRecord[] = ALL_MENU_SERVICES.map(
  (item, idx) => ({
    ...item,
    nameTa: item.nameTa || DEFAULT_SERVICE_TA_NAMES[item.id] || undefined,
    published: true,
    sortOrder: (idx + 1) * 10,
  })
);

let memoryAllServices: CatalogServiceRecord[] | null = null;
let memoryPublishedServices: CatalogServiceRecord[] | null = null;
let memorySyncStatus: PublicSyncStatus = {
  source: 'cache',
  fromCache: true,
  isQuotaError: false,
  lastError: '',
};
let sharedUnsubscribe: (() => void) | null = null;

const publishedListeners = new Set<(items: CatalogServiceRecord[]) => void>();
const allServicesListeners = new Set<(items: CatalogServiceRecord[]) => void>();
const statusListeners = new Set<(status: PublicSyncStatus) => void>();

function readTimestampMs(raw: unknown): number | undefined {
  if (!raw) return undefined;
  if (raw instanceof Timestamp) return raw.toMillis();
  if (typeof (raw as { toMillis?: () => number }).toMillis === 'function') {
    return (raw as { toMillis: () => number }).toMillis();
  }
  return undefined;
}

function readCachedAllServices(): CatalogServiceRecord[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PUBLIC_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { items?: CatalogServiceRecord[] };
    if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
      const clean = sanitizePublicServicesList(parsed.items);
      return clean.length > 0 ? clean : null;
    }
  } catch {
    // Ignore storage read error
  }
  return null;
}

function writeCachedAllServices(items: CatalogServiceRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      PUBLIC_CACHE_KEY,
      JSON.stringify({ items, cachedAt: Date.now() })
    );
  } catch {
    // Ignore quota errors
  }
}

function publishStateToSubscribers(
  allItems: CatalogServiceRecord[],
  status: PublicSyncStatus
): void {
  const sortedAll = sanitizePublicServicesList(allItems);
  const visibleOnly = filterPublishedCatalogServices(sortedAll);
  memoryAllServices = sortedAll;
  memoryPublishedServices = visibleOnly;
  memorySyncStatus = status;

  publishedListeners.forEach((cb) => cb(visibleOnly));
  allServicesListeners.forEach((cb) => cb(sortedAll));
  statusListeners.forEach((cb) => cb(status));
}

function parseLegacyServiceDoc(id: string, d: Record<string, unknown>): CatalogServiceRecord | null {
  const categoryId = (
    CATEGORY_META_MAP.has(d.categoryId as ServiceCategoryId) ? d.categoryId : 'additional'
  ) as ServiceCategoryId;
  const catMeta = CATEGORY_META_MAP.get(categoryId);
  const price = Math.max(0, Math.round(Number(d.price ?? 0)));
  const isOnwards = Boolean(d.isOnwards);

  return sanitizeCatalogServiceItem({
    id,
    name: String(d.name || ''),
    nameTa: d.nameTa ? String(d.nameTa) : undefined,
    price,
    priceDisplay: String(d.priceDisplay || formatServicePriceDisplay(price, isOnwards)),
    qualifier: d.qualifier ? String(d.qualifier) : undefined,
    isOnwards,
    bookingServiceId: String(d.bookingServiceId || 'hydrafacial'),
    waxingVariant: d.waxingVariant as WaxingVariantId | undefined,
    categoryId,
    categoryLabel: String(d.categoryLabel || catMeta?.shortLabel || categoryId),
    subgroupTitle: String(d.subgroupTitle || catMeta?.title || 'Services'),
    estimatedMinutes: Number(d.estimatedMinutes ?? 30),
    isRegularEssential: Boolean(d.isRegularEssential),
    isEffectivePick: Boolean(d.isEffectivePick),
    benefitHint: d.benefitHint ? String(d.benefitHint) : undefined,
    benefitHintTa: d.benefitHintTa ? String(d.benefitHintTa) : undefined,
    published: d.published !== false,
    sortOrder: Number(d.sortOrder ?? 1000),
    createdAtMs: readTimestampMs(d.createdAt),
    updatedAtMs: readTimestampMs(d.updatedAt),
  });
}

function parsePublicServicesDocData(d: Record<string, unknown>): {
  items: CatalogServiceRecord[];
  updatedAtMs?: number;
} {
  const rawList = Array.isArray(d.items) ? d.items : [];
  const parsed: CatalogServiceRecord[] = [];
  rawList.forEach((rawItem, idx) => {
    if (!rawItem || typeof rawItem !== 'object') return;
    const item = sanitizeCatalogServiceItem(rawItem as Partial<CatalogServiceRecord>, (idx + 1) * 10);
    if (item) {
      parsed.push(item);
    }
  });
  return {
    items: sanitizePublicServicesList(parsed),
    updatedAtMs: readTimestampMs(d.updatedAt),
  };
}

/**
 * Starts ONE shared real-time onSnapshot listener on `public/services` per tab.
 * Falls back cleanly to localStorage cache or built-in defaults if missing or offline/quota-limited.
 */
export function ensurePublicServicesListener(): void {
  if (sharedUnsubscribe || typeof window === 'undefined') return;

  const ref = doc(db, 'public', PUBLIC_SERVICES_DOC_ID);
  sharedUnsubscribe = onSnapshot(
    ref,
    (docSnap) => {
      if (!docSnap.exists()) {
        const fallback = readCachedAllServices() ?? DEFAULT_CATALOG_SERVICES;
        publishStateToSubscribers(fallback, {
          source: 'fallback_empty',
          fromCache: false,
          isQuotaError: false,
          lastError: '',
        });
        return;
      }

      const parsed = parsePublicServicesDocData(docSnap.data() as Record<string, unknown>);
      if (parsed.items.length === 0) {
        const fallback = readCachedAllServices() ?? DEFAULT_CATALOG_SERVICES;
        publishStateToSubscribers(fallback, {
          source: 'fallback_empty',
          fromCache: docSnap.metadata.fromCache,
          isQuotaError: false,
          lastError: '',
          updatedAtMs: parsed.updatedAtMs,
        });
        return;
      }

      writeCachedAllServices(parsed.items);
      publishStateToSubscribers(parsed.items, {
        source: docSnap.metadata.fromCache ? 'cache' : 'live',
        fromCache: docSnap.metadata.fromCache,
        isQuotaError: false,
        lastError: '',
        updatedAtMs: parsed.updatedAtMs,
      });
    },
    (error) => {
      const fallback = memoryAllServices ?? readCachedAllServices() ?? DEFAULT_CATALOG_SERVICES;
      publishStateToSubscribers(fallback, {
        source: 'fallback_error',
        fromCache: true,
        isQuotaError: isFirestoreQuotaOrUnavailableError(error),
        lastError: error instanceof Error ? error.message : String(error),
      });
    }
  );
}

export function getInitialAllServicesSync(): CatalogServiceRecord[] {
  if (memoryAllServices) return memoryAllServices;
  const cached = readCachedAllServices();
  if (cached) {
    memoryAllServices = cached;
    memoryPublishedServices = filterPublishedCatalogServices(cached);
    return cached;
  }
  return DEFAULT_CATALOG_SERVICES;
}

export function getInitialPublicServicesSync(): CatalogServiceRecord[] {
  if (memoryPublishedServices) return memoryPublishedServices;
  return filterPublishedCatalogServices(getInitialAllServicesSync());
}

export function invalidateServicesCache(): void {
  memoryAllServices = null;
  memoryPublishedServices = null;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(PUBLIC_CACHE_KEY);
    } catch {
      // Ignore
    }
  }
}

/**
 * Shared React hook for public pages.
 * Shares ONE live onSnapshot listener on `public/services` across the entire app
 * and filters out hidden (`published: false`) services consistently in EN & TA.
 */
export function usePublishedServicesCatalog(): CatalogServiceRecord[] {
  const [services, setServices] = useState<CatalogServiceRecord[]>(() =>
    getInitialPublicServicesSync()
  );

  useEffect(() => {
    const listener = (next: CatalogServiceRecord[]) => setServices(next);
    publishedListeners.add(listener);
    ensurePublicServicesListener();
    setServices(getInitialPublicServicesSync());
    return () => {
      publishedListeners.delete(listener);
    };
  }, []);

  return services;
}

export function useHiddenServiceIds(): Set<string> {
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(
    () =>
      new Set(
        getInitialAllServicesSync()
          .filter((s) => !s.published)
          .map((s) => s.id)
      )
  );

  useEffect(() => {
    const listener = (allItems: CatalogServiceRecord[]) => {
      setHiddenIds(new Set(allItems.filter((s) => !s.published).map((s) => s.id)));
    };
    allServicesListeners.add(listener);
    ensurePublicServicesListener();
    listener(getInitialAllServicesSync());
    return () => {
      allServicesListeners.delete(listener);
    };
  }, []);

  return hiddenIds;
}

export function usePublicServicesSyncStatus(): PublicSyncStatus {
  const [status, setStatus] = useState<PublicSyncStatus>(() => memorySyncStatus);

  useEffect(() => {
    const listener = (next: PublicSyncStatus) => setStatus(next);
    statusListeners.add(listener);
    ensurePublicServicesListener();
    return () => {
      statusListeners.delete(listener);
    };
  }, []);

  return status;
}

export function buildCategoriesFromServices(
  items: CatalogServiceRecord[],
  lang: 'en' | 'ta' = 'en'
): ServiceCategory[] {
  return SERVICE_MENU_CATEGORIES.map((templateCat) => {
    const catItems = items
      .filter((i) => i.categoryId === templateCat.id)
      .map((item) => ({
        ...item,
        name: getLocalizedServiceName(item, lang),
        benefitHint: getLocalizedServiceBenefit(item, lang),
      }));

    if (catItems.length === 0) {
      return {
        ...templateCat,
        shortLabel: getLocalizedCategoryLabel(templateCat.id, templateCat.shortLabel, lang),
        subgroups: [],
      };
    }

    const groupedMap = new Map<string, EnrichedMenuServiceItem[]>();
    for (const item of catItems) {
      const key = item.subgroupTitle || templateCat.title;
      const list = groupedMap.get(key) ?? [];
      list.push(item);
      groupedMap.set(key, list);
    }

    const orderedSubgroups = templateCat.subgroups
      .filter((sg) => groupedMap.has(sg.title))
      .map((sg) => {
        const subItems = groupedMap.get(sg.title) ?? [];
        groupedMap.delete(sg.title);
        return {
          ...sg,
          items: subItems,
        };
      });

    for (const [title, subItems] of groupedMap.entries()) {
      orderedSubgroups.push({
        id: `${templateCat.id}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        title,
        items: subItems,
      });
    }

    return {
      ...templateCat,
      shortLabel: getLocalizedCategoryLabel(templateCat.id, templateCat.shortLabel, lang),
      subgroups: orderedSubgroups,
    };
  }).filter((cat) => cat.subgroups.length > 0);
}

/* ==========================================================================
 * ADMIN DRAFT BUFFER + SEED ONCE + PUBLISH TO `public/services`
 * ========================================================================== */

export function readServicesDraftBuffer(): CatalogServiceRecord[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ADMIN_DRAFT_SERVICES_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { items?: CatalogServiceRecord[] };
    if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
      return sanitizePublicServicesList(parsed.items);
    }
  } catch {
    // Ignore storage error
  }
  return null;
}

export function writeServicesDraftBuffer(items: CatalogServiceRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      ADMIN_DRAFT_SERVICES_KEY,
      JSON.stringify({ items: sanitizePublicServicesList(items), savedAt: Date.now() })
    );
  } catch {
    // Ignore quota error
  }
}

export function clearServicesDraftBuffer(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(ADMIN_DRAFT_SERVICES_KEY);
  } catch {
    // Ignore
  }
}

export async function publishAdminServicesCatalog(
  items: CatalogServiceRecord[]
): Promise<CatalogServiceRecord[]> {
  const cleanList = sanitizePublicServicesList(items);
  if (cleanList.length === 0) {
    throw new Error('Add at least one service before publishing the menu.');
  }
  const serialized = cleanList.map(serializeServiceItemForFirestore);
  const publishedCount = cleanList.filter((s) => s.published).length;
  const hiddenCount = cleanList.length - publishedCount;
  const ref = doc(db, 'public', PUBLIC_SERVICES_DOC_ID);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        id: PUBLIC_SERVICES_DOC_ID,
        items: serialized,
        publishedCount,
        hiddenCount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        id: PUBLIC_SERVICES_DOC_ID,
        items: serialized,
        publishedCount,
        hiddenCount,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `public/${PUBLIC_SERVICES_DOC_ID}`);
  }

  writeCachedAllServices(cleanList);
  publishStateToSubscribers(cleanList, {
    source: 'live',
    fromCache: false,
    isQuotaError: false,
    lastError: '',
    updatedAtMs: Date.now(),
  });
  clearServicesDraftBuffer();
  return cleanList;
}

/**
 * Seeds `public/services` ONCE if it does not exist yet (migrating legacy `/services/*` docs if any).
 * Never overwrites an already-existing `public/services` document.
 */
export async function seedDefaultServicesToFirestore(): Promise<{
  seeded: boolean;
  items: CatalogServiceRecord[];
}> {
  const ref = doc(db, 'public', PUBLIC_SERVICES_DOC_ID);
  const existing = await getDoc(ref);
  if (existing.exists()) {
    const parsed = parsePublicServicesDocData(existing.data() as Record<string, unknown>);
    if (parsed.items.length > 0) {
      return { seeded: false, items: parsed.items };
    }
  }

  let sourceItems: CatalogServiceRecord[] = DEFAULT_CATALOG_SERVICES;
  try {
    const legacySnap = await getDocs(query(collection(db, 'services'), limit(200)));
    if (!legacySnap.empty) {
      const legacyParsed: CatalogServiceRecord[] = [];
      legacySnap.forEach((d) => {
        const parsed = parseLegacyServiceDoc(d.id, d.data() as Record<string, unknown>);
        if (parsed) legacyParsed.push(parsed);
      });
      if (legacyParsed.length > 0) {
        sourceItems = sortServicesByOrder(legacyParsed);
      }
    }
  } catch {
    // Fallback silently to built-in data files
  }

  const published = await publishAdminServicesCatalog(sourceItems);
  return { seeded: true, items: published };
}

export async function fetchAllAdminServices(options?: {
  forceRefresh?: boolean;
}): Promise<{ items: CatalogServiceRecord[]; fromCache: boolean; seededNow: boolean }> {
  if (!options?.forceRefresh && memoryAllServices && memoryAllServices.length > 0) {
    return { items: memoryAllServices, fromCache: true, seededNow: false };
  }

  try {
    const ref = doc(db, 'public', PUBLIC_SERVICES_DOC_ID);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const seededRes = await seedDefaultServicesToFirestore();
      return { items: seededRes.items, fromCache: false, seededNow: seededRes.seeded };
    }

    const parsed = parsePublicServicesDocData(snap.data() as Record<string, unknown>);
    if (parsed.items.length === 0) {
      const seededRes = await seedDefaultServicesToFirestore();
      return { items: seededRes.items, fromCache: false, seededNow: seededRes.seeded };
    }

    writeCachedAllServices(parsed.items);
    publishStateToSubscribers(parsed.items, {
      source: snap.metadata.fromCache ? 'cache' : 'live',
      fromCache: snap.metadata.fromCache,
      isQuotaError: false,
      lastError: '',
      updatedAtMs: parsed.updatedAtMs,
    });
    return { items: parsed.items, fromCache: snap.metadata.fromCache, seededNow: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `public/${PUBLIC_SERVICES_DOC_ID}`);
  }
}

export function buildDraftServiceRecord(
  input: SaveCatalogServiceInput,
  existing?: CatalogServiceRecord | null,
  currentItemsCount = 0
): CatalogServiceRecord {
  const catMeta = CATEGORY_META_MAP.get(input.categoryId);
  const id = existing?.id || input.id || generateServiceId(input.name);
  const price = Math.max(0, Math.min(500000, Math.round(input.price)));
  const isOnwards = Boolean(input.isOnwards);

  const built = sanitizeCatalogServiceItem({
    id,
    name: input.name,
    nameTa: input.nameTa,
    price,
    priceDisplay: formatServicePriceDisplay(price, isOnwards),
    isOnwards,
    qualifier: input.qualifier,
    waxingVariant: input.waxingVariant || undefined,
    bookingServiceId: input.bookingServiceId || existing?.bookingServiceId || 'hydrafacial',
    categoryId: input.categoryId,
    categoryLabel: catMeta?.shortLabel || input.categoryId,
    subgroupTitle: input.subgroupTitle || catMeta?.title || 'Services',
    estimatedMinutes: input.estimatedMinutes,
    isRegularEssential: input.isRegularEssential,
    isEffectivePick: input.isEffectivePick,
    benefitHint: input.benefitHint,
    benefitHintTa: input.benefitHintTa,
    published: input.published,
    sortOrder:
      typeof input.sortOrder === 'number'
        ? input.sortOrder
        : existing?.sortOrder ?? (currentItemsCount + 1) * 10,
  });

  if (!built) {
    throw new Error('Please enter a valid service name and price.');
  }
  return built;
}

export { formatServicePriceDisplay, formatServicePriceLocalized, getLocalizedServiceName };
