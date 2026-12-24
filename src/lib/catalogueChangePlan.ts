import type { CatalogServiceRecord } from './serviceCatalogRules';

// Only persisted editable fields; server timestamps and derived display prices are excluded.
const editableFields = ["name","nameTa","categoryId","categoryLabel","subgroupTitle","price","isOnwards","qualifier","waxingVariant","bookingServiceId","estimatedMinutes","isRegularEssential","isEffectivePick","benefitHint","benefitHintTa","published","sortOrder"] as const satisfies readonly (keyof CatalogServiceRecord)[];
type EditableField = (typeof editableFields)[number];
type Source = 'base' | 'draft' | 'current';
export type CataloguePlanIssue = { id: string; kind: 'invalid-id' | 'duplicate-id' | 'missing-from-draft' | 'id-already-exists' | 'removed-on-server' | 'changed-on-server'; source: Source };
export type CatalogueChange = { id: string; kind: 'create' | 'update' | 'unpublish'; before: CatalogServiceRecord | null; after: CatalogServiceRecord; fields: EditableField[] };
export type CataloguePublishPlan = { issues: CataloguePlanIssue[]; changes: CatalogueChange[]; canPublish: boolean; upserts: CatalogServiceRecord[] };

function changedFields(before: CatalogServiceRecord, after: CatalogServiceRecord): EditableField[] {
  return editableFields.filter((key) => (before[key] ?? null) !== (after[key] ?? null));
}

/** Pure three-way preflight. Requires complete, validated snapshots. Does not write to the database. A future transactional write must recheck conflicts at commit time. */
export function planCatalogueChanges(base: readonly CatalogServiceRecord[], draft: readonly CatalogServiceRecord[], current: readonly CatalogServiceRecord[]): CataloguePublishPlan {
  const issues: CataloguePlanIssue[] = [];
  const changes: CatalogueChange[] = [];
  function indexRows(rows: readonly CatalogServiceRecord[], source: Source) {
    const map = new Map<string, CatalogServiceRecord>();
    for (const row of rows) {
      if (!row.id || !row.id.trim()) {
        issues.push({ id: row.id, kind: 'invalid-id', source });
        continue;
      }
      if (map.has(row.id)) issues.push({ id: row.id, kind: 'duplicate-id', source });
      else map.set(row.id, row);
    }
    return map;
  }
  const baseById = indexRows(base, 'base');
  const draftById = indexRows(draft, 'draft');
  const currentById = indexRows(current, 'current');
  for (const id of baseById.keys()) {
    if (!draftById.has(id)) issues.push({ id, kind: 'missing-from-draft', source: 'draft' });
  }
  for (const [id, next] of draftById) {
    const original = baseById.get(id);
    const live = currentById.get(id);
    if (!original) {
      if (live) issues.push({ id, kind: 'id-already-exists', source: 'current' });
      else changes.push({ id, kind: 'create', before: null, after: next, fields: [...editableFields] });
      continue;
    }
    const fields = changedFields(original, next);
    if (!fields.length) continue;
    if (!live) {
      issues.push({ id, kind: 'removed-on-server', source: 'current' });
      continue;
    }
    if (!changedFields(live, next).length) continue;
    if (changedFields(original, live).length) {
      issues.push({ id, kind: 'changed-on-server', source: 'current' });
      continue;
    }
    changes.push({ id, kind: original.published && !next.published ? 'unpublish' : 'update', before: original, after: next, fields });
  }
  return { issues, changes, canPublish: issues.length === 0, upserts: issues.length ? [] : changes.map((change) => change.after) };
}
