import type { CatalogServiceRecord } from '../../../../lib/serviceCatalogRules';
import { isBridalServiceSelection, validateBookingDurationMinutes } from '../../../../lib/bookingRules';

export type CatalogueFilter = 'all' | 'published' | 'hidden' | 'changed' | 'review';
export type CatalogueSort = 'order' | 'name' | 'price' | 'duration';
export type CatalogueResourceFilter = 'all' | 'salon' | 'bridal';
export type CatalogueDurationFilter = 'all' | 'short' | 'medium' | 'long' | 'enquiry';
export type QualityIssue = 'missing-tamil' | 'missing-benefit' | 'invalid-price' | 'invalid-duration' | 'enquiry-only' | 'missing-group';

export function catalogueQuality(service: CatalogServiceRecord): QualityIssue[] {
  const issues: QualityIssue[] = [];
  if (!service.nameTa?.trim()) issues.push('missing-tamil');
  if (!service.benefitHint?.trim()) issues.push('missing-benefit');
  if (!Number.isInteger(service.price) || service.price < 0 || service.price > 500000) issues.push('invalid-price');
  if (!Number.isInteger(service.estimatedMinutes) || service.estimatedMinutes < 5 || service.estimatedMinutes > 480) issues.push('invalid-duration');
  else if (!validateBookingDurationMinutes(service.estimatedMinutes).valid) issues.push('enquiry-only');
  if (!service.bookingServiceId.trim()) issues.push('missing-group');
  return issues;
}

export function selectCatalogueRows(rows: readonly CatalogServiceRecord[], options: {
  search: string; category: string; filter: CatalogueFilter; sort: CatalogueSort;
  priceType: 'all' | 'fixed' | 'starting';
  resource?: CatalogueResourceFilter;
  durationBucket?: CatalogueDurationFilter;
  changedIds: ReadonlySet<string>;
  publishedIds: ReadonlySet<string>; lang: 'en' | 'ta';
}): CatalogServiceRecord[] {
  const q = options.search.trim().normalize('NFC').toLocaleLowerCase();
  return rows.filter(row => {
    if (options.category !== 'all' && row.categoryId !== options.category) return false;
    if (options.filter === 'published' && !options.publishedIds.has(row.id)) return false;
    if (options.filter === 'hidden' && options.publishedIds.has(row.id)) return false;
    if (options.filter === 'changed' && !options.changedIds.has(row.id)) return false;
    if (options.filter === 'review' && !catalogueQuality(row).length) return false;
    if (options.priceType === 'fixed' && row.isOnwards) return false;
    if (options.priceType === 'starting' && !row.isOnwards) return false;
    if (options.resource && options.resource !== 'all') {
      const isBridal = isBridalServiceSelection(row.id, row.name);
      if (options.resource === 'bridal' && !isBridal) return false;
      if (options.resource === 'salon' && isBridal) return false;
    }
    if (options.durationBucket && options.durationBucket !== 'all') {
      if (options.durationBucket === 'short' && row.estimatedMinutes > 30) return false;
      if (options.durationBucket === 'medium' && (row.estimatedMinutes <= 30 || row.estimatedMinutes > 90)) return false;
      if (options.durationBucket === 'long' && (row.estimatedMinutes <= 90 || row.estimatedMinutes > 360)) return false;
      if (options.durationBucket === 'enquiry' && row.estimatedMinutes <= 360) return false;
    }
    return !q || [row.id,row.name,row.nameTa,row.categoryLabel,row.subgroupTitle,row.benefitHint,row.benefitHintTa,row.qualifier]
      .some(value => value?.normalize('NFC').toLocaleLowerCase().includes(q));
  }).sort((a,b) => {
    let result = 0;
    if (options.sort === 'price') result = a.price - b.price;
    else if (options.sort === 'duration') result = a.estimatedMinutes - b.estimatedMinutes;
    else if (options.sort === 'name') result = (options.lang === 'ta' ? a.nameTa || a.name : a.name).localeCompare(options.lang === 'ta' ? b.nameTa || b.name : b.name, options.lang);
    else result = a.sortOrder - b.sortOrder;
    return result || a.id.localeCompare(b.id);
  });
}

export function catalogueCsv(rows: readonly CatalogServiceRecord[]): string {
  const cell = (value: unknown) => {
    let s = String(value ?? '');
    if (/^[\s\u0000-\u001f]*[=+@-]/.test(s) || /^[\t\r\n]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const headers = ['ID','English name','Tamil name','Category','Price INR','Starting price','Minutes','Booking group','Proposed visibility','Display order'];
  return '\uFEFF' + [headers, ...rows.map(row => [row.id,row.name,row.nameTa,row.categoryId,row.price,Boolean(row.isOnwards),row.estimatedMinutes,row.bookingServiceId,row.published ? 'published' : 'hidden',row.sortOrder])].map(row => row.map(cell).join(',')).join('\r\n');
}
