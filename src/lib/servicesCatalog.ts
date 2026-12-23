import { useEffect, useState } from 'react';
import { getSupabaseClient } from './supabaseClient';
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
  MAX_CATALOG_SERVICES,
  VALID_SERVICE_CATEGORIES,
  validateServiceRecordBounds,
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
  serializeServiceItemRecord,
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

export type PublicDocSyncSource =
  | 'loading'
  | 'cache'
  | 'live'
  | 'verified_empty'
  | 'offline'
  | 'fallback_empty'
  | 'fallback_error';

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
  source: 'loading',
  fromCache: false,
  isQuotaError: false,
  lastError: '',
};
let sharedUnsubscribe: (() => void) | null = null;
let publicFetchTicket = 0;
let inFlightPublicRefresh: Promise<CatalogServiceRecord[]> | null = null;

const publishedListeners = new Set<(items: CatalogServiceRecord[]) => void>();
const allServicesListeners = new Set<(items: CatalogServiceRecord[]) => void>();
const statusListeners = new Set<(status: PublicSyncStatus) => void>();

function readTimestampMs(raw: unknown): number | undefined {
  if (!raw) return undefined;
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string') {
    const ms = Date.parse(raw);
    return Number.isNaN(ms) ? undefined : ms;
  }
  return undefined;
}

function readCachedAllServices(): { items: CatalogServiceRecord[]; verifiedEmpty: boolean } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PUBLIC_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { items?: CatalogServiceRecord[]; verifiedEmpty?: boolean };
    if (parsed && Array.isArray(parsed.items)) {
      if (parsed.verifiedEmpty === true && parsed.items.length === 0) {
        return { items: [], verifiedEmpty: true };
      }
      const hasUnpublished = parsed.items.some((r) => !r || r.published === false);
      const clean = filterPublishedCatalogServices(sanitizePublicServicesList(parsed.items));
      // Immediately scrub legacy unpublished entries from public persistent storage
      if (hasUnpublished) {
        writeCachedAllServices(clean, false);
      }
      if (clean.length > 0 || parsed.verifiedEmpty === true) {
        return { items: clean, verifiedEmpty: clean.length === 0 && parsed.verifiedEmpty === true };
      }
    }
  } catch {
    // Ignore storage read error
  }
  return null;
}

function writeCachedAllServices(items: CatalogServiceRecord[], verifiedEmpty = false): void {
  if (typeof window === 'undefined') return;
  try {
    // Public cache must NEVER store unpublished / private draft records.
    const publishedOnly = filterPublishedCatalogServices(items);
    window.localStorage.setItem(
      PUBLIC_CACHE_KEY,
      JSON.stringify({
        items: publishedOnly,
        verifiedEmpty: verifiedEmpty && publishedOnly.length === 0,
        cachedAt: Date.now(),
      })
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

function mapServiceRowFromDb(d: Record<string, unknown>, fallbackOrder = 1000): CatalogServiceRecord | null {
  const categoryId = (d.category_id ?? d.categoryId ?? 'additional') as ServiceCategoryId;
  const catMeta = CATEGORY_META_MAP.get(categoryId);
  const price = Math.max(0, Math.round(Number(d.price ?? 0)));
  const isOnwards = Boolean(d.is_onwards ?? d.isOnwards);
  return sanitizeCatalogServiceItem(
    {
      id: String(d.id || ''),
      name: String(d.name || ''),
      nameTa: (d.name_ta ?? d.nameTa) ? String(d.name_ta ?? d.nameTa) : undefined,
      price,
      priceDisplay: String(
        d.price_display ?? d.priceDisplay ?? formatServicePriceDisplay(price, isOnwards)
      ),
      qualifier: d.qualifier ? String(d.qualifier) : undefined,
      isOnwards,
      bookingServiceId: String(d.booking_service_id ?? d.bookingServiceId ?? 'hydrafacial'),
      waxingVariant: (d.waxing_variant ?? d.waxingVariant) as WaxingVariantId | undefined,
      categoryId,
      categoryLabel: String(d.category_label ?? d.categoryLabel ?? catMeta?.shortLabel ?? categoryId),
      subgroupTitle: String(d.subgroup_title ?? d.subgroupTitle ?? catMeta?.title ?? 'Services'),
      estimatedMinutes: Number(d.estimated_minutes ?? d.estimatedMinutes ?? 30),
      isRegularEssential: Boolean(d.is_regular_essential ?? d.isRegularEssential),
      isEffectivePick: Boolean(d.is_effective_pick ?? d.isEffectivePick),
      benefitHint: (d.benefit_hint ?? d.benefitHint) ? String(d.benefit_hint ?? d.benefitHint) : undefined,
      benefitHintTa: (d.benefit_hint_ta ?? d.benefitHintTa)
        ? String(d.benefit_hint_ta ?? d.benefitHintTa)
        : undefined,
      published: d.published !== false,
      sortOrder: Number(d.sort_order ?? d.sortOrder ?? fallbackOrder),
      createdAtMs: readTimestampMs(d.created_at ?? d.createdAt),
      updatedAtMs: readTimestampMs(d.updated_at ?? d.updatedAt),
    },
    fallbackOrder
  );
}

function mapServiceRecordToDb(svc: CatalogServiceRecord): Record<string, unknown> {
  return {
    id: svc.id,
    category_id: svc.categoryId,
    category_label: svc.categoryLabel.trim().slice(0, 40),
    subgroup_title: svc.subgroupTitle.trim().slice(0, 60),
    name: svc.name.trim().slice(0, 80),
    name_ta: svc.nameTa?.trim() ? svc.nameTa.trim().slice(0, 100) : null,
    price: Math.max(0, Math.min(500000, Math.round(svc.price))),
    price_display: formatServicePriceDisplay(svc.price, Boolean(svc.isOnwards)),
    is_onwards: Boolean(svc.isOnwards),
    qualifier: svc.qualifier?.trim() ? svc.qualifier.trim().slice(0, 40) : null,
    waxing_variant: svc.waxingVariant || null,
    booking_service_id: svc.bookingServiceId.trim().slice(0, 40),
    estimated_minutes: Math.min(480, Math.max(5, Math.round(svc.estimatedMinutes))),
    is_regular_essential: Boolean(svc.isRegularEssential),
    is_effective_pick: Boolean(svc.isEffectivePick),
    benefit_hint: svc.benefitHint?.trim() ? svc.benefitHint.trim().slice(0, 140) : null,
    benefit_hint_ta: svc.benefitHintTa?.trim() ? svc.benefitHintTa.trim().slice(0, 160) : null,
    published: Boolean(svc.published),
    sort_order: Math.min(10000, Math.max(0, Math.round(svc.sortOrder))),
  };
}

function mapServiceRows(rows: unknown[]): CatalogServiceRecord[] {
  const mapped: CatalogServiceRecord[] = [];
  rows.forEach((row, idx) => {
    if (!row || typeof row !== 'object') return;
    const item = mapServiceRowFromDb(row as Record<string, unknown>, (idx + 1) * 10);
    if (item) mapped.push(item);
  });
  return sanitizePublicServicesList(mapped);
}

let lastVisibilityRefreshMs = 0;

/**
 * Starts ONE shared public services listener per tab.
 * - Preserves a verified empty published catalogue as empty (never restores defaults).
 * - Rejects stale out-of-order async responses via monotonic ticket counter.
 * - Coalesces overlapping authoritative refreshes.
 * - Never labels cached or offline fallback data as live.
 */
export function ensurePublicServicesListener(): void {
  if (sharedUnsubscribe || typeof window === 'undefined') return;

  const supabase = getSupabaseClient();
  if (!supabase) {
    const cached = readCachedAllServices();
    if (cached) {
      publishStateToSubscribers(cached.items, {
        source: cached.verifiedEmpty ? 'verified_empty' : 'cache',
        fromCache: true,
        isQuotaError: false,
        lastError: '',
      });
    } else {
      publishStateToSubscribers([], {
        source: 'offline',
        fromCache: false,
        isQuotaError: false,
        lastError: 'Catalogue service is not configured.',
      });
    }
    return;
  }

  let active = true;
  const loadFromSupabase = async (force = false) => {
    if (inFlightPublicRefresh && !force) return;
    const ticket = ++publicFetchTicket;
    const req = (async () => {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('published', true)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return mapServiceRows(data ?? []).filter((r) => r.published);
    })();
    inFlightPublicRefresh = req;

    try {
      const items = await req;
      if (!active || ticket !== publicFetchTicket) return;
      if (items.length === 0) {
        writeCachedAllServices([], true);
        publishStateToSubscribers([], {
          source: 'verified_empty',
          fromCache: false,
          isQuotaError: false,
          lastError: '',
          updatedAtMs: Date.now(),
        });
        return;
      }
      writeCachedAllServices(items, false);
      publishStateToSubscribers(items, {
        source: 'live',
        fromCache: false,
        isQuotaError: false,
        lastError: '',
        updatedAtMs: Date.now(),
      });
    } catch (error) {
      if (!active || ticket !== publicFetchTicket) return;
      const cached = readCachedAllServices();
      const fallback = memoryPublishedServices ?? cached?.items ?? [];
      const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
      publishStateToSubscribers(fallback, {
        source: isOffline ? 'offline' : 'fallback_error',
        fromCache: fallback.length > 0,
        isQuotaError: false,
        lastError: error instanceof Error ? error.message : String(error),
      });
    } finally {
      if (inFlightPublicRefresh === req) {
        inFlightPublicRefresh = null;
      }
    }
  };

  void loadFromSupabase();

  const onVisibilityChange = () => {
    if (document.visibilityState !== 'visible') return;
    const now = Date.now();
    if (now - lastVisibilityRefreshMs < 15_000) return;
    lastVisibilityRefreshMs = now;
    void loadFromSupabase();
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  const channel = supabase
    .channel('public-services-realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'services' },
      () => {
        void loadFromSupabase(true);
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'categories' },
      () => {
        void loadFromSupabase(true);
      }
    )
    .subscribe();

  sharedUnsubscribe = () => {
    active = false;
    publicFetchTicket += 1;
    inFlightPublicRefresh = null;
    document.removeEventListener('visibilitychange', onVisibilityChange);
    void supabase.removeChannel(channel);
    sharedUnsubscribe = null;
  };
}

/**
 * Fresh authoritative published catalogue read for pre-submission booking
 * revalidation. Never reads stale cache or built-in defaults.
 * Verifies exact record count and rejects incomplete, truncated, or superseded
 * responses.
 */
export async function fetchAuthoritativePublishedServices(): Promise<CatalogServiceRecord[]> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Catalogue verification service is unavailable.');
  }
  const ticket = ++publicFetchTicket;
  const { data, error, count } = await supabase
    .from('services')
    .select('*', { count: 'exact' })
    .eq('published', true)
    .order('sort_order', { ascending: true })
    .limit(MAX_CATALOG_SERVICES + 1);
  if (error) throw error;
  if (!Array.isArray(data)) {
    throw new Error('Catalogue response was malformed.');
  }
  if (typeof count === 'number' && (count !== data.length || count > MAX_CATALOG_SERVICES)) {
    throw new Error('Catalogue response was incomplete or exceeded supported limits.');
  }
  if (ticket !== publicFetchTicket) {
    throw new Error('Catalogue response was superseded by a newer refresh.');
  }
  const items = mapServiceRows(data).filter((r) => r.published);
  writeCachedAllServices(items, items.length === 0);
  publishStateToSubscribers(items, {
    source: items.length === 0 ? 'verified_empty' : 'live',
    fromCache: false,
    isQuotaError: false,
    lastError: '',
    updatedAtMs: Date.now(),
  });
  return filterPublishedCatalogServices(items);
}

/**
 * Invalidates public catalogue cache and fetches the latest authoritative
 * published catalogue from Supabase (used after verified publishing).
 */
export async function refreshPublicServicesFromAuthoritativeServer(): Promise<CatalogServiceRecord[]> {
  invalidateServicesCache();
  return fetchAuthoritativePublishedServices();
}

export function getInitialAllServicesSync(): CatalogServiceRecord[] {
  if (memoryAllServices) return memoryAllServices;
  const cached = readCachedAllServices();
  if (cached) {
    memoryAllServices = cached.items;
    memoryPublishedServices = filterPublishedCatalogServices(cached.items);
    return cached.items;
  }
  return [];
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
  const computeHidden = (publishedItems: CatalogServiceRecord[]) => {
    const publishedIds = new Set(publishedItems.filter((s) => s.published).map((s) => s.id));
    const hidden = new Set<string>();
    for (const item of ALL_MENU_SERVICES) {
      if (!publishedIds.has(item.id)) hidden.add(item.id);
    }
    return hidden;
  };
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() =>
    computeHidden(getInitialPublicServicesSync())
  );

  useEffect(() => {
    const listener = (publishedItems: CatalogServiceRecord[]) => {
      setHiddenIds(computeHidden(publishedItems));
    };
    publishedListeners.add(listener);
    ensurePublicServicesListener();
    listener(getInitialPublicServicesSync());
    return () => {
      publishedListeners.delete(listener);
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

/**
 * @deprecated Legacy full-catalogue writer. Upserts the entire submitted list
 * and deletes omitted records using non-transactional calls. MUST NOT be used
 * by `ServicesModule` or any new Studio OS feature. Use the atomic publishing
 * adapter in `src/lib/cataloguePublishingService.ts` once the approved RPC is
 * deployed.
 */
export async function publishAdminServicesCatalog(
  items: CatalogServiceRecord[]
): Promise<CatalogServiceRecord[]> {
  const cleanList = sanitizePublicServicesList(items);
  if (cleanList.length === 0) {
    throw new Error('Add at least one service before publishing the menu.');
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Database connection is unavailable. Cannot publish catalogue changes.');
  }
  const serialized = cleanList.map(mapServiceRecordToDb);
  const { data: upsertedRows, error } = await supabase
    .from('services')
    .upsert(serialized, { onConflict: 'id' })
    .select('id');
  if (error) throw error;
  if (!upsertedRows || upsertedRows.length === 0) {
    throw new Error('Save failed: 0 service rows were updated (verify admin permissions).');
  }
  const { data: existingRows } = await supabase.from('services').select('id');
  const keepIds = new Set(cleanList.map((s) => s.id));
  const toDelete = (existingRows ?? [])
    .map((r: { id: string }) => r.id)
    .filter((id) => !keepIds.has(id));
  if (toDelete.length > 0) {
    const { error: delErr } = await supabase.from('services').delete().in('id', toDelete);
    if (delErr) throw delErr;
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
 * Seeds `services` ONCE if empty.
 */
export async function seedDefaultServicesToSupabase(): Promise<{
  seeded: boolean;
  items: CatalogServiceRecord[];
}> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.from('services').select('*').order('sort_order', { ascending: true });
    if (!error && data && data.length > 0) {
      return {
        seeded: false,
        items: mapServiceRows(data),
      };
    }
  }
  const published = await publishAdminServicesCatalog(DEFAULT_CATALOG_SERVICES);
  return { seeded: true, items: published };
}

/** Admin draft reads must be complete and authoritative. Never seed, write, or use public fallback data. */
export async function fetchVerifiedAdminCatalogue(): Promise<CatalogServiceRecord[]> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Database unavailable. Catalogue editing requires a verified connection.');
  const { data, error, count } = await supabase
    .from('services')
    .select('*', { count: 'exact' })
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true })
    .limit(MAX_CATALOG_SERVICES + 1);
  if (error) throw new Error(error.message);
  if (!data || typeof count !== 'number' || count !== data.length || count > MAX_CATALOG_SERVICES) {
    throw new Error('Catalogue snapshot is incomplete or exceeds the supported limit. Editing is unavailable.');
  }
  const ids = new Set<string>();
  const items: CatalogServiceRecord[] = [];
  for (const row of data as Record<string, unknown>[]) {
    const id = String(row.id ?? '');
    if (!id || ids.has(id) || !VALID_SERVICE_CATEGORIES.includes(row.category_id as ServiceCategoryId) ||
        !Number.isInteger(row.price) || Number(row.price) < 0 || Number(row.price) > 500000 ||
        !Number.isInteger(row.estimated_minutes) || Number(row.estimated_minutes) < 5 || Number(row.estimated_minutes) > 480 ||
        !Number.isInteger(row.sort_order) || Number(row.sort_order) < 0 || Number(row.sort_order) > 10000 ||
        typeof row.published !== 'boolean') {
      throw new Error('Catalogue contains invalid or duplicate records. Review required before editing.');
    }
    const item = mapServiceRowFromDb(row);
    if (!item || item.id !== id || !validateServiceRecordBounds(item)) {
      throw new Error('Catalogue contains invalid service information. Review required before editing.');
    }
    ids.add(id);
    items.push(item);
  }
  return sortServicesByOrder(items);
}

/** Old drafts lack a trusted base snapshot. Keep them intact for explicit recovery, not automatic publication. */
export function hasLegacyCatalogueDraft(): boolean {
  if (typeof window === 'undefined') return false;
  try { return window.localStorage.getItem(ADMIN_DRAFT_SERVICES_KEY) !== null; }
  catch { return false; }
}

export async function fetchAllAdminServices(options?: {
  forceRefresh?: boolean;
}): Promise<{ items: CatalogServiceRecord[]; fromCache: boolean; seededNow: boolean }> {
  if (!options?.forceRefresh && memoryAllServices && memoryAllServices.length > 0) {
    return { items: memoryAllServices, fromCache: true, seededNow: false };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { items: [], fromCache: false, seededNow: false };
  }

  const { data, error } = await supabase.from('services').select('*').order('sort_order', { ascending: true });
  if (error) throw error;

  if (!data || data.length === 0) {
    return { items: [], fromCache: false, seededNow: false };
  }

  const items = mapServiceRows(data);
  writeCachedAllServices(items, false);
  publishStateToSubscribers(items, {
    source: 'live',
    fromCache: false,
    isQuotaError: false,
    lastError: '',
    updatedAtMs: Date.now(),
  });
  return { items, fromCache: false, seededNow: false };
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
