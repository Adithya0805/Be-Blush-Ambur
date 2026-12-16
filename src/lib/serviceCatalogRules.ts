import type {
  EnrichedMenuServiceItem,
  ServiceCategoryId,
  WaxingVariantId,
} from '../data/serviceMenuData';

export interface CatalogServiceRecord extends EnrichedMenuServiceItem {
  nameTa?: string;
  benefitHintTa?: string;
  published: boolean;
  sortOrder: number;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export const PUBLIC_SERVICES_DOC_ID = 'services';
export const MAX_CATALOG_SERVICES = 350;

export const VALID_SERVICE_CATEGORIES: readonly ServiceCategoryId[] = [
  'makeup',
  'skincare',
  'hair',
  'spa',
  'threading',
  'handfoot',
  'nailart',
  'additional',
];

export const CATEGORY_LABELS_TA: Record<ServiceCategoryId, string> = {
  makeup: 'ஒப்பனை & புடவை',
  skincare: 'சருமம் & வாக்ஸ்',
  hair: 'கூந்தல் பராமரிப்பு',
  spa: 'ஸ்பா & மசாஜ்',
  threading: 'த்ரெடிங்',
  handfoot: 'கை & கால்',
  nailart: 'நெயில் ஆர்ட்',
  additional: 'கூடுதல் சேவைகள்',
};

export const DEFAULT_SERVICE_TA_NAMES: Record<string, string> = {
  'th-eyebrow': 'ஐப்ரோ த்ரெடிங்',
  'th-upperlips': 'மேல் உதடு த்ரெடிங்',
  'th-forehead': 'நெற்றி த்ரெடிங்',
  'th-chin': 'தாடை த்ரெடிங்',
  'th-fullface': 'முழு முக த்ரெடிங்',
  'sk-cleanup-detan': 'டி-டேன் கிளீன்-அப்',
  'sk-hydrafacial': 'கொரியன் ஹைட்ரா ஃபேஷியல்',
  'dt-face-neck': 'முகம் & கழுத்து டி-டேன்',
  'dt-feet': 'பாதம் டி-டேன்',
  'wx-hot-underarms': 'ஹாட் வாக்ஸ் (அக்குள்)',
  'wx-hot-fullarms': 'ஹாட் வாக்ஸ் (முழு கை)',
  'hr-straight': 'ஸ்ட்ரெய்ட் ஹேர்கட்',
  'hr-deep-cond': 'டீப் கண்டிஷனிங்',
  'hr-keratin': 'கெராட்டின் ஸ்மூத்தனிங்',
  'ad-wash-blowdry': 'ஹேர் வாஷ் & ப்ளோ ட்ரை',
  'ad-blastdry': 'பிளாஸ்ட் ட்ரை',
  'sp-foot': 'ரிலாக்ஸ் ஃபுட் ஸ்பா',
  'hf-cutfile': 'நெயில் கட் & ஃபைல்',
  'mk-kids': 'குழந்தைகள் மேக்கப்',
  'mk-party': 'பார்ட்டி மேக்கப் & புடவை உடுத்தல்',
  'mk-classic': 'கிளாசிக் மேக்கப்',
  'mk-hd': 'HD மணப்பெண் மேக்கப்',
  'mk-goddess': 'காடஸ் மணப்பெண் மேக்கப்',
  'mk-glassy': 'கிளாஸி மேக்கப்',
  'mk-signature': 'சிக்னேச்சர் மணப்பெண் மேக்கப்',
  'mk-nomakeup': 'நேச்சுரல் லுக் மேக்கப்',
  'mk-dewy': 'முகூர்த்த பட்டுப் புடவை மணப்பெண்',
  'mk-celebrity': 'செலிபிரிட்டி மேக்கப்',
  'mk-airbrush': 'ஏர்பிரஷ் மணப்பெண் மேக்கப்',
  'sr-draping': 'புடவை உடுத்தல்',
  'sr-prepleating': 'புடவை ப்ரீ-ப்ளீட்டிங்',
  'sr-fluffy': 'புடவை ஃப்ளஃப்பி ப்ளீட்ஸ்',
};

export function formatServicePriceDisplay(price: number, isOnwards: boolean): string {
  const safePrice = Math.max(0, Math.round(price));
  const base = `₹${safePrice.toLocaleString('en-IN')}`;
  return isOnwards ? `${base} onwards` : base;
}

export function formatServicePriceLocalized(
  price: number,
  isOnwards: boolean,
  lang: 'en' | 'ta'
): string {
  const safePrice = Math.max(0, Math.round(price));
  const base = `₹${safePrice.toLocaleString('en-IN')}`;
  if (!isOnwards) return base;
  return lang === 'ta' ? `${base} முதல்` : `${base} onwards`;
}

export function getLocalizedServiceName(
  svc: Pick<CatalogServiceRecord, 'id' | 'name' | 'nameTa'>,
  lang: 'en' | 'ta'
): string {
  if (lang === 'ta') {
    const custom = svc.nameTa?.trim();
    if (custom) return custom;
    const builtinTa = DEFAULT_SERVICE_TA_NAMES[svc.id];
    if (builtinTa) return builtinTa;
  }
  return svc.name;
}

export function getLocalizedServiceBenefit(
  svc: Pick<CatalogServiceRecord, 'benefitHint' | 'benefitHintTa'>,
  lang: 'en' | 'ta'
): string | undefined {
  if (lang === 'ta' && svc.benefitHintTa?.trim()) {
    return svc.benefitHintTa.trim();
  }
  return svc.benefitHint?.trim() || undefined;
}

export function getLocalizedCategoryLabel(
  categoryId: ServiceCategoryId,
  fallbackEn: string,
  lang: 'en' | 'ta'
): string {
  if (lang === 'ta') {
    return CATEGORY_LABELS_TA[categoryId] || fallbackEn;
  }
  return fallbackEn;
}

export function generateServiceId(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const rand = Math.random().toString(36).slice(2, 6);
  return `svc-${slug || 'item'}-${rand}`;
}

export function sortServicesByOrder(items: CatalogServiceRecord[]): CatalogServiceRecord[] {
  return [...items].sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.name.localeCompare(b.name);
  });
}

export function filterPublishedCatalogServices(
  items: CatalogServiceRecord[]
): CatalogServiceRecord[] {
  return sortServicesByOrder(items.filter((item) => item.published));
}

export function isValidWaxingVariant(val: unknown): val is WaxingVariantId {
  return val === 'hot' || val === 'flavour' || val === 'rollon';
}

export function validateServiceRecordBounds(svc: CatalogServiceRecord): boolean {
  return (
    svc.id.length >= 2 &&
    svc.id.length <= 64 &&
    /^[a-zA-Z0-9_-]+$/.test(svc.id) &&
    svc.name.length >= 2 &&
    svc.name.length <= 80 &&
    VALID_SERVICE_CATEGORIES.includes(svc.categoryId) &&
    Number.isInteger(svc.price) &&
    svc.price >= 0 &&
    svc.price <= 500000 &&
    svc.estimatedMinutes >= 5 &&
    svc.estimatedMinutes <= 480 &&
    typeof svc.published === 'boolean'
  );
}

export function sanitizeCatalogServiceItem(
  raw: Partial<CatalogServiceRecord> & { id?: string },
  fallbackSortOrder = 1000
): CatalogServiceRecord | null {
  const id = String(raw.id || '').trim().slice(0, 64);
  const name = String(raw.name || '').trim().slice(0, 80);
  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id) || name.length < 2) return null;

  const categoryId: ServiceCategoryId = VALID_SERVICE_CATEGORIES.includes(
    raw.categoryId as ServiceCategoryId
  )
    ? (raw.categoryId as ServiceCategoryId)
    : 'additional';

  const price = Math.max(0, Math.min(500000, Math.round(Number(raw.price ?? 0))));
  const isOnwards = Boolean(raw.isOnwards);
  const priceDisplay = formatServicePriceDisplay(price, isOnwards);
  const estimatedMinutes = Math.min(
    480,
    Math.max(5, Math.round(Number(raw.estimatedMinutes ?? 30)))
  );
  const sortOrder = Math.min(
    10000,
    Math.max(0, Math.round(Number(raw.sortOrder ?? fallbackSortOrder)))
  );

  const nameTaRaw = String(raw.nameTa || '').trim().slice(0, 100);
  const nameTa = nameTaRaw || DEFAULT_SERVICE_TA_NAMES[id] || undefined;
  const qualifier = String(raw.qualifier || '').trim().slice(0, 40) || undefined;
  const benefitHint = String(raw.benefitHint || '').trim().slice(0, 140) || undefined;
  const benefitHintTa = String(raw.benefitHintTa || '').trim().slice(0, 160) || undefined;
  const waxingVariant = isValidWaxingVariant(raw.waxingVariant)
    ? raw.waxingVariant
    : undefined;

  const clean: CatalogServiceRecord = {
    id,
    name,
    price,
    priceDisplay,
    isOnwards,
    bookingServiceId: String(raw.bookingServiceId || 'hydrafacial').trim().slice(0, 40) || 'hydrafacial',
    categoryId,
    categoryLabel: String(raw.categoryLabel || categoryId).trim().slice(0, 40) || categoryId,
    subgroupTitle: String(raw.subgroupTitle || 'Services').trim().slice(0, 60) || 'Services',
    estimatedMinutes,
    isRegularEssential: Boolean(raw.isRegularEssential),
    isEffectivePick: Boolean(raw.isEffectivePick),
    published: raw.published !== false,
    sortOrder,
  };

  if (nameTa) clean.nameTa = nameTa;
  if (qualifier) clean.qualifier = qualifier;
  if (waxingVariant) clean.waxingVariant = waxingVariant;
  if (benefitHint) clean.benefitHint = benefitHint;
  if (benefitHintTa) clean.benefitHintTa = benefitHintTa;
  if (typeof raw.createdAtMs === 'number') clean.createdAtMs = raw.createdAtMs;
  if (typeof raw.updatedAtMs === 'number') clean.updatedAtMs = raw.updatedAtMs;

  return clean;
}

export function serializeServiceItemForFirestore(
  svc: CatalogServiceRecord
): Record<string, unknown> {
  const clean: Record<string, unknown> = {
    id: svc.id,
    name: svc.name.trim().slice(0, 80),
    price: Math.max(0, Math.min(500000, Math.round(svc.price))),
    priceDisplay: formatServicePriceDisplay(svc.price, Boolean(svc.isOnwards)),
    isOnwards: Boolean(svc.isOnwards),
    bookingServiceId: svc.bookingServiceId.trim().slice(0, 40),
    categoryId: svc.categoryId,
    categoryLabel: svc.categoryLabel.trim().slice(0, 40),
    subgroupTitle: svc.subgroupTitle.trim().slice(0, 60),
    estimatedMinutes: Math.min(480, Math.max(5, Math.round(svc.estimatedMinutes))),
    isRegularEssential: Boolean(svc.isRegularEssential),
    isEffectivePick: Boolean(svc.isEffectivePick),
    published: Boolean(svc.published),
    sortOrder: Math.min(10000, Math.max(0, Math.round(svc.sortOrder))),
  };
  if (svc.nameTa?.trim()) clean.nameTa = svc.nameTa.trim().slice(0, 100);
  if (svc.qualifier?.trim()) clean.qualifier = svc.qualifier.trim().slice(0, 40);
  if (isValidWaxingVariant(svc.waxingVariant)) clean.waxingVariant = svc.waxingVariant;
  if (svc.benefitHint?.trim()) clean.benefitHint = svc.benefitHint.trim().slice(0, 140);
  if (svc.benefitHintTa?.trim()) clean.benefitHintTa = svc.benefitHintTa.trim().slice(0, 160);
  return clean;
}

export function sanitizePublicServicesList(items: CatalogServiceRecord[]): CatalogServiceRecord[] {
  const map = new Map<string, CatalogServiceRecord>();
  items.forEach((raw, idx) => {
    const clean = sanitizeCatalogServiceItem(raw, (idx + 1) * 10);
    if (clean) {
      map.set(clean.id, clean);
    }
  });
  return sortServicesByOrder(Array.from(map.values())).slice(0, MAX_CATALOG_SERVICES);
}

export function diffServicesCatalog(
  draftItems: CatalogServiceRecord[],
  liveItems: CatalogServiceRecord[]
): { changedCount: number; hasChanges: boolean } {
  const liveMap = new Map(liveItems.map((item) => [item.id, serializeServiceItemForFirestore(item)]));
  const draftMap = new Map(
    draftItems.map((item) => [item.id, serializeServiceItemForFirestore(item)])
  );

  let changedCount = 0;
  for (const [id, dObj] of draftMap) {
    const lObj = liveMap.get(id);
    if (!lObj || JSON.stringify(dObj) !== JSON.stringify(lObj)) {
      changedCount += 1;
    }
  }
  for (const id of liveMap.keys()) {
    if (!draftMap.has(id)) {
      changedCount += 1;
    }
  }

  return { changedCount, hasChanges: changedCount > 0 };
}
