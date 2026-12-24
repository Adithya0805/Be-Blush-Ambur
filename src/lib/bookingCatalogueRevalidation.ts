import type { CatalogServiceRecord } from './serviceCatalogRules';
import { isBridalServiceSelection, validateBookingDurationMinutes } from './bookingRules';

export interface AcknowledgedServiceSnapshot {
  id: string;
  name: string;
  nameTa?: string;
  price: number;
  isOnwards: boolean;
  estimatedMinutes: number;
  isBridalResource: boolean;
}

export type ServiceRevalidationChangeKind =
  | 'unpublished'
  | 'price-changed'
  | 'duration-changed'
  | 'resource-changed'
  | 'missing-snapshot';

export interface ServiceRevalidationIssue {
  id: string;
  name: string;
  nameTa?: string;
  kinds: ServiceRevalidationChangeKind[];
  previousPrice: number | null;
  currentPrice: number | null;
  previousIsOnwards: boolean | null;
  currentIsOnwards: boolean | null;
  previousMinutes: number | null;
  currentMinutes: number | null;
  previousResource: 'bridal' | 'salon' | null;
  currentResource: 'bridal' | 'salon' | null;
}

export interface BookingCatalogueRevalidationResult {
  hasChanges: boolean;
  hasUnpublished: boolean;
  allUnpublished: boolean;
  hasMissingSnapshot: boolean;
  requiresSlotReselection: boolean;
  exceedsOnlineLimit: boolean;
  issues: ServiceRevalidationIssue[];
}

export function captureServiceSnapshot(
  services: readonly CatalogServiceRecord[]
): Map<string, AcknowledgedServiceSnapshot> {
  const map = new Map<string, AcknowledgedServiceSnapshot>();
  for (const svc of services) {
    map.set(svc.id, {
      id: svc.id,
      name: svc.name,
      nameTa: svc.nameTa,
      price: svc.price,
      isOnwards: Boolean(svc.isOnwards),
      estimatedMinutes: svc.estimatedMinutes,
      isBridalResource: isBridalServiceSelection(svc.id, svc.name),
    });
  }
  return map;
}

/**
 * Compares the services the customer previously saw/acknowledged against the
 * latest authoritative published catalogue.
 * - Never treats a missing acknowledgement snapshot as accepted.
 * - Never silently drops an unpublished service.
 * - Never silently accepts changed price, starting-price semantics, duration,
 *   or resource eligibility.
 */
export function revalidateBookingSelectionAgainstCatalogue(
  selectedIds: readonly string[],
  acknowledged: ReadonlyMap<string, AcknowledgedServiceSnapshot>,
  publishedServices: readonly CatalogServiceRecord[]
): BookingCatalogueRevalidationResult {
  const liveById = new Map(
    publishedServices.filter((s) => s.published).map((s) => [s.id, s])
  );
  const issues: ServiceRevalidationIssue[] = [];
  let hasUnpublished = false;
  let hasMissingSnapshot = false;
  let unpublishedCount = 0;
  let prevTotalMinutes = 0;
  let nextTotalMinutes = 0;

  for (const id of selectedIds) {
    const ack = acknowledged.get(id);
    const live = liveById.get(id);

    if (!ack) {
      hasMissingSnapshot = true;
      if (!live) {
        hasUnpublished = true;
        unpublishedCount += 1;
      } else {
        nextTotalMinutes += live.estimatedMinutes;
      }
      issues.push({
        id,
        name: live?.name ?? id,
        nameTa: live?.nameTa,
        kinds: live ? ['missing-snapshot'] : ['missing-snapshot', 'unpublished'],
        previousPrice: null,
        currentPrice: live?.price ?? null,
        previousIsOnwards: null,
        currentIsOnwards: live ? Boolean(live.isOnwards) : null,
        previousMinutes: null,
        currentMinutes: live?.estimatedMinutes ?? null,
        previousResource: null,
        currentResource: live
          ? isBridalServiceSelection(live.id, live.name)
            ? 'bridal'
            : 'salon'
          : null,
      });
      continue;
    }

    prevTotalMinutes += ack.estimatedMinutes;

    if (!live) {
      hasUnpublished = true;
      unpublishedCount += 1;
      issues.push({
        id,
        name: ack.name,
        nameTa: ack.nameTa,
        kinds: ['unpublished'],
        previousPrice: ack.price,
        currentPrice: null,
        previousIsOnwards: ack.isOnwards,
        currentIsOnwards: null,
        previousMinutes: ack.estimatedMinutes,
        currentMinutes: null,
        previousResource: ack.isBridalResource ? 'bridal' : 'salon',
        currentResource: null,
      });
      continue;
    }

    nextTotalMinutes += live.estimatedMinutes;
    const liveIsBridal = isBridalServiceSelection(live.id, live.name);
    const kinds: ServiceRevalidationChangeKind[] = [];
    if (live.price !== ack.price || Boolean(live.isOnwards) !== ack.isOnwards) {
      kinds.push('price-changed');
    }
    if (live.estimatedMinutes !== ack.estimatedMinutes) {
      kinds.push('duration-changed');
    }
    if (liveIsBridal !== ack.isBridalResource) {
      kinds.push('resource-changed');
    }

    if (kinds.length > 0) {
      issues.push({
        id,
        name: live.name,
        nameTa: live.nameTa,
        kinds,
        previousPrice: ack.price,
        currentPrice: live.price,
        previousIsOnwards: ack.isOnwards,
        currentIsOnwards: Boolean(live.isOnwards),
        previousMinutes: ack.estimatedMinutes,
        currentMinutes: live.estimatedMinutes,
        previousResource: ack.isBridalResource ? 'bridal' : 'salon',
        currentResource: liveIsBridal ? 'bridal' : 'salon',
      });
    }
  }

  const prevSlots = validateBookingDurationMinutes(prevTotalMinutes);
  const nextSlots = validateBookingDurationMinutes(nextTotalMinutes);
  const requiresSlotReselection =
    hasUnpublished ||
    issues.some((i) => i.kinds.includes('duration-changed') || i.kinds.includes('resource-changed')) ||
    prevSlots.slotCount !== nextSlots.slotCount ||
    !nextSlots.valid;

  return {
    hasChanges: issues.length > 0,
    hasUnpublished,
    allUnpublished: selectedIds.length > 0 && unpublishedCount === selectedIds.length,
    hasMissingSnapshot,
    requiresSlotReselection,
    exceedsOnlineLimit: nextTotalMinutes > 360,
    issues,
  };
}
