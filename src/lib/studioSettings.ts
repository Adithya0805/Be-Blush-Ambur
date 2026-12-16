import { useEffect, useState } from 'react';
import {
  doc,
  getDoc,
  onSnapshot,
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
import type { PublicDocSyncSource, PublicSyncStatus } from './servicesCatalog';
import {
  DEFAULT_STUDIO_SETTINGS,
  PUBLIC_SITE_DOC_ID,
  sanitizeStudioSettings,
  StudioSettingsRecord,
} from './studioSettingsRules';

export * from './studioSettingsRules';

const PUBLIC_SITE_CACHE_KEY = 'beblush_public_site_doc_v2';
const ADMIN_DRAFT_SITE_KEY = 'beblush_admin_draft_site_v1';

let memoryPublicSite: StudioSettingsRecord | null = null;
let memorySiteStatus: PublicSyncStatus = {
  source: 'cache',
  fromCache: true,
  isQuotaError: false,
  lastError: '',
};
let sharedSiteUnsubscribe: (() => void) | null = null;
const publicSiteListeners = new Set<(site: StudioSettingsRecord) => void>();
const siteStatusListeners = new Set<(status: PublicSyncStatus) => void>();

function readTimestampMs(raw: unknown): number | undefined {
  if (!raw) return undefined;
  if (raw instanceof Timestamp) return raw.toMillis();
  if (typeof (raw as { toMillis?: () => number }).toMillis === 'function') {
    return (raw as { toMillis: () => number }).toMillis();
  }
  return undefined;
}

function readCachedSite(): StudioSettingsRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PUBLIC_SITE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { settings?: StudioSettingsRecord };
    if (parsed && parsed.settings) {
      return sanitizeStudioSettings(parsed.settings);
    }
  } catch {
    // Ignore storage error
  }
  return null;
}

function writeCachedSite(settings: StudioSettingsRecord): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      PUBLIC_SITE_CACHE_KEY,
      JSON.stringify({ settings, cachedAt: Date.now() })
    );
  } catch {
    // Ignore quota error
  }
}

function publishSiteToSubscribers(
  settings: StudioSettingsRecord,
  status: PublicSyncStatus
): void {
  memoryPublicSite = settings;
  memorySiteStatus = status;
  publicSiteListeners.forEach((cb) => cb(settings));
  siteStatusListeners.forEach((cb) => cb(status));
}

function serializeSiteFirestorePayload(
  record: StudioSettingsRecord,
  isCreate: boolean
): Record<string, unknown> {
  const holidays = record.holidays.map((h) => {
    const entry: Record<string, unknown> = {
      date: h.date,
      label: h.label,
      chairScope: h.chairScope,
    };
    if (h.labelTa?.trim()) {
      entry.labelTa = h.labelTa.trim();
    }
    return entry;
  });

  const offers = record.offers.map((o) => ({
    id: o.id,
    enabled: Boolean(o.enabled),
    kickerEn: o.kickerEn,
    kickerTa: o.kickerTa,
    titleEn: o.titleEn,
    titleTa: o.titleTa,
    highlightEn: o.highlightEn,
    highlightTa: o.highlightTa,
    subtitleEn: o.subtitleEn,
    subtitleTa: o.subtitleTa,
    ctaEn: o.ctaEn,
    ctaTa: o.ctaTa,
    bookingServiceId: o.bookingServiceId,
  }));

  const payload: Record<string, unknown> = {
    id: PUBLIC_SITE_DOC_ID,
    published: Boolean(record.published),
    studioName: record.studioName,
    taglineEn: record.taglineEn,
    taglineTa: record.taglineTa,
    phonePrimary: record.phonePrimary,
    phoneSecondary: record.phoneSecondary,
    whatsappNumber: record.whatsappNumber,
    addressLine: record.addressLine,
    cityShort: record.cityShort,
    instagramHandle: record.instagramHandle,
    instagramUrl: record.instagramUrl,
    mapsUrl: record.mapsUrl,
    salonOpenHour: record.salonOpenHour,
    salonCloseHour: record.salonCloseHour,
    bridalOpenHour: record.bridalOpenHour,
    bridalCloseHour: record.bridalCloseHour,
    holidays,
    offers,
    updatedAt: serverTimestamp(),
  };

  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

/**
 * Starts ONE shared real-time onSnapshot listener on `public/site` per tab.
 * Falls back cleanly to cache or built-in defaults if empty or quota/network-limited.
 */
export function ensurePublicSiteListener(): void {
  if (sharedSiteUnsubscribe || typeof window === 'undefined') return;

  const ref = doc(db, 'public', PUBLIC_SITE_DOC_ID);
  sharedSiteUnsubscribe = onSnapshot(
    ref,
    (docSnap) => {
      if (!docSnap.exists()) {
        const fallback = readCachedSite() ?? DEFAULT_STUDIO_SETTINGS;
        publishSiteToSubscribers(fallback, {
          source: 'fallback_empty',
          fromCache: false,
          isQuotaError: false,
          lastError: '',
        });
        return;
      }

      const d = docSnap.data() as Record<string, unknown>;
      const parsed = sanitizeStudioSettings({
        ...(d as Partial<StudioSettingsRecord>),
        createdAtMs: readTimestampMs(d.createdAt),
        updatedAtMs: readTimestampMs(d.updatedAt),
      });

      writeCachedSite(parsed);
      const source: PublicDocSyncSource = docSnap.metadata.fromCache ? 'cache' : 'live';
      publishSiteToSubscribers(parsed, {
        source,
        fromCache: docSnap.metadata.fromCache,
        isQuotaError: false,
        lastError: '',
        updatedAtMs: parsed.updatedAtMs,
      });
    },
    (error) => {
      const fallback = memoryPublicSite ?? readCachedSite() ?? DEFAULT_STUDIO_SETTINGS;
      publishSiteToSubscribers(fallback, {
        source: 'fallback_error',
        fromCache: true,
        isQuotaError: isFirestoreQuotaOrUnavailableError(error),
        lastError: error instanceof Error ? error.message : String(error),
      });
    }
  );
}

export function getInitialPublicSettingsSync(): StudioSettingsRecord {
  if (memoryPublicSite) return memoryPublicSite;
  const cached = readCachedSite();
  if (cached) {
    memoryPublicSite = cached;
    return cached;
  }
  return DEFAULT_STUDIO_SETTINGS;
}

export function invalidateStudioSettingsCache(): void {
  memoryPublicSite = null;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(PUBLIC_SITE_CACHE_KEY);
    } catch {
      // Ignore
    }
  }
}

/**
 * Shared React hook backed by ONE shared onSnapshot listener on `public/site`.
 */
export function useStudioSettings(): StudioSettingsRecord {
  const [settings, setSettings] = useState<StudioSettingsRecord>(() =>
    getInitialPublicSettingsSync()
  );

  useEffect(() => {
    const listener = (next: StudioSettingsRecord) => setSettings(next);
    publicSiteListeners.add(listener);
    ensurePublicSiteListener();
    setSettings(getInitialPublicSettingsSync());
    return () => {
      publicSiteListeners.delete(listener);
    };
  }, []);

  return settings;
}

export function usePublicSiteSyncStatus(): PublicSyncStatus {
  const [status, setStatus] = useState<PublicSyncStatus>(() => memorySiteStatus);

  useEffect(() => {
    const listener = (next: PublicSyncStatus) => setStatus(next);
    siteStatusListeners.add(listener);
    ensurePublicSiteListener();
    return () => {
      siteStatusListeners.delete(listener);
    };
  }, []);

  return status;
}

/* ==========================================================================
 * ADMIN DRAFT BUFFER + SEED ONCE + PUBLISH TO `public/site`
 * ========================================================================== */

export function readSiteDraftBuffer(): StudioSettingsRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ADMIN_DRAFT_SITE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { settings?: StudioSettingsRecord };
    if (parsed && parsed.settings) {
      return sanitizeStudioSettings(parsed.settings);
    }
  } catch {
    // Ignore storage error
  }
  return null;
}

export function writeSiteDraftBuffer(site: StudioSettingsRecord): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      ADMIN_DRAFT_SITE_KEY,
      JSON.stringify({ settings: sanitizeStudioSettings(site), savedAt: Date.now() })
    );
  } catch {
    // Ignore quota error
  }
}

export function clearSiteDraftBuffer(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(ADMIN_DRAFT_SITE_KEY);
  } catch {
    // Ignore
  }
}

export async function publishAdminSiteSettings(
  next: StudioSettingsRecord
): Promise<StudioSettingsRecord> {
  const clean = sanitizeStudioSettings({ ...next, published: true });
  const ref = doc(db, 'public', PUBLIC_SITE_DOC_ID);
  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, serializeSiteFirestorePayload(clean, true));
    } else {
      await updateDoc(ref, serializeSiteFirestorePayload(clean, false));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `public/${PUBLIC_SITE_DOC_ID}`);
  }

  const saved: StudioSettingsRecord = {
    ...clean,
    updatedAtMs: Date.now(),
  };
  writeCachedSite(saved);
  publishSiteToSubscribers(saved, {
    source: 'live',
    fromCache: false,
    isQuotaError: false,
    lastError: '',
    updatedAtMs: saved.updatedAtMs,
  });
  clearSiteDraftBuffer();
  return saved;
}

export const saveAdminStudioSettings = publishAdminSiteSettings;

/**
 * Seeds `public/site` ONCE if missing (migrating legacy `/settings/studio` if present).
 * Never overwrites an already-existing `public/site` document.
 */
export async function seedDefaultStudioSettingsOnce(): Promise<{
  seeded: boolean;
  settings: StudioSettingsRecord;
}> {
  const ref = doc(db, 'public', PUBLIC_SITE_DOC_ID);
  const existing = await getDoc(ref);
  if (existing.exists()) {
    const d = existing.data() as Record<string, unknown>;
    return {
      seeded: false,
      settings: sanitizeStudioSettings({
        ...(d as Partial<StudioSettingsRecord>),
        createdAtMs: readTimestampMs(d.createdAt),
        updatedAtMs: readTimestampMs(d.updatedAt),
      }),
    };
  }

  let seedSource: StudioSettingsRecord = DEFAULT_STUDIO_SETTINGS;
  try {
    const legacySnap = await getDoc(doc(db, 'settings', 'studio'));
    if (legacySnap.exists()) {
      const ld = legacySnap.data() as Record<string, unknown>;
      seedSource = sanitizeStudioSettings({
        ...(ld as Partial<StudioSettingsRecord>),
      });
    }
  } catch {
    // Fallback cleanly to built-in defaults
  }

  const published = await publishAdminSiteSettings(seedSource);
  return { seeded: true, settings: published };
}

export async function fetchAdminStudioSettings(options?: {
  forceRefresh?: boolean;
}): Promise<{ settings: StudioSettingsRecord; fromCache: boolean; seededNow: boolean }> {
  if (!options?.forceRefresh && memoryPublicSite && memorySiteStatus.source === 'live') {
    return { settings: memoryPublicSite, fromCache: true, seededNow: false };
  }

  try {
    const ref = doc(db, 'public', PUBLIC_SITE_DOC_ID);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const seededRes = await seedDefaultStudioSettingsOnce();
      return {
        settings: seededRes.settings,
        fromCache: false,
        seededNow: seededRes.seeded,
      };
    }

    const d = snap.data() as Record<string, unknown>;
    const parsed = sanitizeStudioSettings({
      ...(d as Partial<StudioSettingsRecord>),
      createdAtMs: readTimestampMs(d.createdAt),
      updatedAtMs: readTimestampMs(d.updatedAt),
    });

    writeCachedSite(parsed);
    publishSiteToSubscribers(parsed, {
      source: snap.metadata.fromCache ? 'cache' : 'live',
      fromCache: snap.metadata.fromCache,
      isQuotaError: false,
      lastError: '',
      updatedAtMs: parsed.updatedAtMs,
    });
    return { settings: parsed, fromCache: snap.metadata.fromCache, seededNow: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `public/${PUBLIC_SITE_DOC_ID}`);
  }
}
