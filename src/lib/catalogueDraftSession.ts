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
