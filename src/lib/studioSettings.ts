import { useEffect, useState } from 'react';
import { getSupabaseClient } from './supabaseClient';
import type { PublicDocSyncSource, PublicSyncStatus } from './servicesCatalog';
import {
  DEFAULT_STUDIO_SETTINGS,
  HolidayChairScope,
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
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string') {
    const ms = Date.parse(raw);
    return Number.isNaN(ms) ? undefined : ms;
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

function mapSiteRowToDb(record: StudioSettingsRecord): Record<string, unknown> {
  return {
    id: PUBLIC_SITE_DOC_ID,
    published: Boolean(record.published),
    studio_name: record.studioName,
    tagline_en: record.taglineEn,
    tagline_ta: record.taglineTa,
    phone_primary: record.phonePrimary,
    phone_secondary: record.phoneSecondary,
    whatsapp_number: record.whatsappNumber,
    address_line: record.addressLine,
    city_short: record.cityShort,
    instagram_handle: record.instagramHandle,
    instagram_url: record.instagramUrl,
    maps_url: record.mapsUrl,
    salon_open_hour: record.salonOpenHour,
    salon_close_hour: record.salonCloseHour,
    bridal_open_hour: record.bridalOpenHour,
    bridal_close_hour: record.bridalCloseHour,
  };
}

function mapOfferRowFromDb(o: Record<string, unknown>): Record<string, unknown> {
  return {
    id: String(o.id || ''),
    enabled: o.enabled !== false,
    kickerEn: String(o.kicker_en ?? o.kickerEn ?? ''),
    kickerTa: String(o.kicker_ta ?? o.kickerTa ?? ''),
    titleEn: String(o.title_en ?? o.titleEn ?? ''),
    titleTa: String(o.title_ta ?? o.titleTa ?? ''),
    highlightEn: String(o.highlight_en ?? o.highlightEn ?? ''),
    highlightTa: String(o.highlight_ta ?? o.highlightTa ?? ''),
    subtitleEn: String(o.subtitle_en ?? o.subtitleEn ?? ''),
    subtitleTa: String(o.subtitle_ta ?? o.subtitleTa ?? ''),
    ctaEn: String(o.cta_en ?? o.ctaEn ?? 'Book An Appointment'),
    ctaTa: String(o.cta_ta ?? o.ctaTa ?? 'நேரம் முன்பதிவு செய்க'),
    bookingServiceId: String(o.booking_service_id ?? o.bookingServiceId ?? 'mk-hd'),
  };
}

function mapHolidayRowFromDb(h: Record<string, unknown>): Record<string, unknown> {
  return {
    date: String(h.date || ''),
    label: String(h.label || ''),
    labelTa: (h.label_ta ?? h.labelTa) ? String(h.label_ta ?? h.labelTa) : undefined,
    chairScope: (h.chair_scope ?? h.chairScope ?? 'all') as HolidayChairScope,
  };
}

function mapSiteSettingsFromDb(
  siteRow: Record<string, unknown>,
  offersRows: Record<string, unknown>[],
  holidayRows: Record<string, unknown>[]
): StudioSettingsRecord {
  return sanitizeStudioSettings({
    id: PUBLIC_SITE_DOC_ID,
    published: siteRow.published !== false,
    studioName: String(siteRow.studio_name ?? siteRow.studioName ?? DEFAULT_STUDIO_SETTINGS.studioName),
    taglineEn: String(siteRow.tagline_en ?? siteRow.taglineEn ?? DEFAULT_STUDIO_SETTINGS.taglineEn),
    taglineTa: String(siteRow.tagline_ta ?? siteRow.taglineTa ?? DEFAULT_STUDIO_SETTINGS.taglineTa),
    phonePrimary: String(siteRow.phone_primary ?? siteRow.phonePrimary ?? DEFAULT_STUDIO_SETTINGS.phonePrimary),
    phoneSecondary: String(siteRow.phone_secondary ?? siteRow.phoneSecondary ?? DEFAULT_STUDIO_SETTINGS.phoneSecondary),
    whatsappNumber: String(siteRow.whatsapp_number ?? siteRow.whatsappNumber ?? DEFAULT_STUDIO_SETTINGS.whatsappNumber),
    addressLine: String(siteRow.address_line ?? siteRow.addressLine ?? DEFAULT_STUDIO_SETTINGS.addressLine),
    cityShort: String(siteRow.city_short ?? siteRow.cityShort ?? DEFAULT_STUDIO_SETTINGS.cityShort),
    instagramHandle: String(siteRow.instagram_handle ?? siteRow.instagramHandle ?? DEFAULT_STUDIO_SETTINGS.instagramHandle),
    instagramUrl: String(siteRow.instagram_url ?? siteRow.instagramUrl ?? DEFAULT_STUDIO_SETTINGS.instagramUrl),
    mapsUrl: String(siteRow.maps_url ?? siteRow.mapsUrl ?? DEFAULT_STUDIO_SETTINGS.mapsUrl),
    salonOpenHour: Number(siteRow.salon_open_hour ?? siteRow.salonOpenHour ?? DEFAULT_STUDIO_SETTINGS.salonOpenHour),
    salonCloseHour: Number(siteRow.salon_close_hour ?? siteRow.salonCloseHour ?? DEFAULT_STUDIO_SETTINGS.salonCloseHour),
    bridalOpenHour: Number(siteRow.bridal_open_hour ?? siteRow.bridalOpenHour ?? DEFAULT_STUDIO_SETTINGS.bridalOpenHour),
    bridalCloseHour: Number(siteRow.bridal_close_hour ?? siteRow.bridalCloseHour ?? DEFAULT_STUDIO_SETTINGS.bridalCloseHour),
    offers: offersRows.map(mapOfferRowFromDb) as unknown as StudioSettingsRecord['offers'],
    holidays: holidayRows.map(mapHolidayRowFromDb) as unknown as StudioSettingsRecord['holidays'],
    createdAtMs: readTimestampMs(siteRow.created_at),
    updatedAtMs: readTimestampMs(siteRow.updated_at),
  });
}

async function fetchSiteBundleFromSupabase() {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const [siteRes, offersRes, holidaysRes] = await Promise.all([
    supabase.from('site_settings').select('*').eq('id', PUBLIC_SITE_DOC_ID).maybeSingle(),
    supabase.from('offers').select('*').order('sort_order', { ascending: true }),
    supabase.from('holidays').select('*').order('date', { ascending: true }),
  ]);
  if (siteRes.error) throw siteRes.error;
  if (!siteRes.data) return null;
  return mapSiteSettingsFromDb(
    siteRes.data as Record<string, unknown>,
    (offersRes.data ?? []) as Record<string, unknown>[],
    (holidaysRes.data ?? []) as Record<string, unknown>[]
  );
}

/**
 * Starts ONE shared public site settings listener per tab.
 * Falls back cleanly to cache or built-in defaults if Supabase is unconfigured or offline.
 */
export function ensurePublicSiteListener(): void {
  if (sharedSiteUnsubscribe || typeof window === 'undefined') return;

  const supabase = getSupabaseClient();
  if (!supabase) {
    const fallback = readCachedSite() ?? DEFAULT_STUDIO_SETTINGS;
    publishSiteToSubscribers(fallback, {
      source: 'fallback_empty',
      fromCache: true,
      isQuotaError: false,
      lastError: '',
    });
    return;
  }

  let active = true;
  const loadSite = async () => {
    try {
      const parsed = await fetchSiteBundleFromSupabase();
      if (!active) return;
      if (!parsed) {
        const fallback = readCachedSite() ?? DEFAULT_STUDIO_SETTINGS;
        publishSiteToSubscribers(fallback, {
          source: 'fallback_empty',
          fromCache: false,
          isQuotaError: false,
          lastError: '',
        });
        return;
      }
      writeCachedSite(parsed);
      publishSiteToSubscribers(parsed, {
        source: 'live',
        fromCache: false,
        isQuotaError: false,
        lastError: '',
        updatedAtMs: parsed.updatedAtMs,
      });
    } catch (error) {
      if (!active) return;
      const fallback = memoryPublicSite ?? readCachedSite() ?? DEFAULT_STUDIO_SETTINGS;
      publishSiteToSubscribers(fallback, {
        source: 'fallback_error',
        fromCache: true,
        isQuotaError: false,
        lastError: error instanceof Error ? error.message : String(error),
      });
    }
  };

  void loadSite();

  const channel = supabase
    .channel('public-site-realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'site_settings' },
      () => {
        void loadSite();
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'offers' },
      () => {
        void loadSite();
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'holidays' },
      () => {
        void loadSite();
      }
    )
    .subscribe();

  sharedSiteUnsubscribe = () => {
    active = false;
    void supabase.removeChannel(channel);
  };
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
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data: siteRows, error: siteErr } = await supabase
      .from('site_settings')
      .upsert(mapSiteRowToDb(clean), { onConflict: 'id' })
      .select('id');
    if (siteErr) throw siteErr;
    if (!siteRows || siteRows.length === 0) {
      throw new Error('Save failed: 0 site_settings rows updated (verify admin permissions).');
    }

    const { data: existingOffers } = await supabase.from('offers').select('id');
    const keepOfferIds = new Set(clean.offers.map((o) => o.id));
    const removeOfferIds = (existingOffers ?? [])
      .map((r: { id: string }) => r.id)
      .filter((id) => !keepOfferIds.has(id));
    if (removeOfferIds.length > 0) {
      const { error: delOfferErr } = await supabase.from('offers').delete().in('id', removeOfferIds);
      if (delOfferErr) throw delOfferErr;
    }

    if (clean.offers.length > 0) {
      const offerRows = clean.offers.map((o, idx) => ({
        id: o.id,
        enabled: Boolean(o.enabled),
        kicker_en: o.kickerEn,
        kicker_ta: o.kickerTa,
        title_en: o.titleEn,
        title_ta: o.titleTa,
        highlight_en: o.highlightEn,
        highlight_ta: o.highlightTa,
        subtitle_en: o.subtitleEn,
        subtitle_ta: o.subtitleTa,
        cta_en: o.ctaEn,
        cta_ta: o.ctaTa,
        booking_service_id: o.bookingServiceId,
        sort_order: (idx + 1) * 10,
      }));
      const { data: offerUpserted, error: offersErr } = await supabase
        .from('offers')
        .upsert(offerRows, { onConflict: 'id' })
        .select('id');
      if (offersErr) throw offersErr;
      if (!offerUpserted || offerUpserted.length === 0) {
        throw new Error('Save failed: 0 offer rows updated.');
      }
    }

    const { error: delHolErr } = await supabase.from('holidays').delete().neq('date', '1900-01-01');
    if (delHolErr) throw delHolErr;
    if (clean.holidays.length > 0) {
      const holidayRows = clean.holidays.map((h) => ({
        date: h.date,
        chair_scope: h.chairScope,
        label: h.label,
        label_ta: h.labelTa?.trim() || null,
        published: true,
      }));
      const { error: holErr } = await supabase
        .from('holidays')
        .upsert(holidayRows, { onConflict: 'date,chair_scope' });
      if (holErr) throw holErr;
    }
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

export async function seedDefaultStudioSettingsOnce(): Promise<{
  seeded: boolean;
  settings: StudioSettingsRecord;
}> {
  const existing = await fetchSiteBundleFromSupabase();
  if (existing) {
    return { seeded: false, settings: existing };
  }

  const published = await publishAdminSiteSettings(DEFAULT_STUDIO_SETTINGS);
  return { seeded: true, settings: published };
}

export async function fetchAdminStudioSettings(options?: {
  forceRefresh?: boolean;
}): Promise<{ settings: StudioSettingsRecord; fromCache: boolean; seededNow: boolean }> {
  if (!options?.forceRefresh && memoryPublicSite && memorySiteStatus.source === 'live') {
    return { settings: memoryPublicSite, fromCache: true, seededNow: false };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      settings: readCachedSite() ?? DEFAULT_STUDIO_SETTINGS,
      fromCache: true,
      seededNow: false,
    };
  }

  const parsed = await fetchSiteBundleFromSupabase();
  if (!parsed) {
    const seededRes = await seedDefaultStudioSettingsOnce();
    return {
      settings: seededRes.settings,
      fromCache: false,
      seededNow: seededRes.seeded,
    };
  }

  writeCachedSite(parsed);
  publishSiteToSubscribers(parsed, {
    source: 'live',
    fromCache: false,
    isQuotaError: false,
    lastError: '',
    updatedAtMs: parsed.updatedAtMs,
  });
  return { settings: parsed, fromCache: false, seededNow: false };
}
