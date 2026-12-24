import type { CatalogServiceRecord } from './serviceCatalogRules';
import { planCatalogueChanges } from './catalogueChangePlan';

export interface CatalogueDraftSession {
  epoch: number;
  base: CatalogServiceRecord[];
  current: CatalogServiceRecord[];
  draft: CatalogServiceRecord[];
}
const copyRows = (rows: readonly CatalogServiceRecord[]) => rows.map(row => ({ ...row }));

export function createCatalogueDraftSession(epoch: number, rows: readonly CatalogServiceRecord[]): CatalogueDraftSession {
  return { epoch, base: copyRows(rows), current: copyRows(rows), draft: copyRows(rows) };
}
export function stageCatalogueDraft(session: CatalogueDraftSession, rows: readonly CatalogServiceRecord[]): CatalogueDraftSession {
  const ids = new Set(rows.map(row => row.id));
  if (ids.size !== rows.length || rows.some(row => !row.id.trim())) throw new Error('Duplicate or invalid service ID.');
  if (session.base.some(row => !ids.has(row.id))) throw new Error('Existing services cannot be deleted. Stage an unpublish instead.');
  return { ...session, draft: copyRows(rows) };
}
export function refreshCatalogueDraft(session: CatalogueDraftSession, rows: readonly CatalogServiceRecord[]): CatalogueDraftSession {
  const pending = planCatalogueChanges(session.base, session.draft, session.base);
  if (!pending.changes.length && !pending.issues.length) return createCatalogueDraftSession(session.epoch, rows);
  return { ...session, current: copyRows(rows) };
}
export function discardCatalogueDraft(session: CatalogueDraftSession): CatalogueDraftSession {
  return createCatalogueDraftSession(session.epoch, session.current);
}

/**
 * Discards only a single service's pending draft change while preserving all
 * unrelated draft edits in the session.
 * - If the service exists on the latest verified server snapshot (`current`),
 *   both `base` and `draft` for that ID are reset to `current`.
 * - If the service was a newly staged draft (not in `base` or `current`), it
 *   is removed from `draft` cleanly.
 */
export function discardCatalogueDraftItem(
  session: CatalogueDraftSession,
  serviceId: string
): CatalogueDraftSession {
  const id = serviceId.trim();
  if (!id) return session;
  const serverRow = session.current.find((r) => r.id === id);
  const wasInBase = session.base.some((r) => r.id === id);

  if (!serverRow && !wasInBase) {
    return {
      ...session,
      draft: copyRows(session.draft.filter((r) => r.id !== id)),
    };
  }

  if (!serverRow) {
    // Removed remotely: keep base/draft intact until administrator resolves explicitly
    return session;
  }

  const nextBase = session.base.some((r) => r.id === id)
    ? session.base.map((r) => (r.id === id ? { ...serverRow } : { ...r }))
    : [...copyRows(session.base), { ...serverRow }];

  const nextDraft = session.draft.some((r) => r.id === id)
    ? session.draft.map((r) => (r.id === id ? { ...serverRow } : { ...r }))
    : [...copyRows(session.draft), { ...serverRow }];

  return {
    ...session,
    base: nextBase,
    draft: nextDraft,
  };
}

/**
 * Explicitly re-bases a single conflicting service's original snapshot to the
 * latest verified server record while preserving the administrator's local
 * draft values so they can consciously review and re-confirm the edit.
 */
export function rebaseCatalogueDraftItemToCurrent(
  session: CatalogueDraftSession,
  serviceId: string
): CatalogueDraftSession {
  const id = serviceId.trim();
  const serverRow = session.current.find((r) => r.id === id);
  if (!serverRow) {
    throw new Error('Cannot rebase a service that is missing from the latest verified catalogue.');
  }
  const nextBase = session.base.some((r) => r.id === id)
    ? session.base.map((r) => (r.id === id ? { ...serverRow } : { ...r }))
    : [...copyRows(session.base), { ...serverRow }];
  return {
    ...session,
    base: nextBase,
  };
}

let workspace: CatalogueDraftSession | null = null;
export function clearCatalogueDraftSession(): void { workspace = null; }
export function readCatalogueDraftSession(epoch: number): CatalogueDraftSession | null {
  return workspace?.epoch === epoch ? workspace : null;
}
export function saveCatalogueDraftSession(session: CatalogueDraftSession, activeEpoch: number): boolean {
  if (session.epoch !== activeEpoch) return false;
  workspace = session;
  return true;
}
