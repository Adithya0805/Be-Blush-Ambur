import { useCallback, useEffect, useRef, useState } from 'react';
import { getAdminCacheSessionEpoch } from '../../../lib/adminCache';
import { fetchVerifiedAdminCatalogue } from '../../../lib/servicesCatalog';
import type { CatalogServiceRecord } from '../../../lib/serviceCatalogRules';
import {
  createCatalogueDraftSession,
  discardCatalogueDraft,
  discardCatalogueDraftItem,
  readCatalogueDraftSession,
  rebaseCatalogueDraftItemToCurrent,
  refreshCatalogueDraft,
  saveCatalogueDraftSession,
  stageCatalogueDraft,
} from '../../../lib/catalogueDraftSession';

export function useCatalogueDraftWorkspace(reloadSignal: number) {
  const [workspace, setWorkspace] = useState(() => readCatalogueDraftSession(getAdminCacheSessionEpoch()));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const request = useRef(0);
  const refresh = useCallback(async () => {
    const ticket = ++request.current;
    const epoch = getAdminCacheSessionEpoch();
    const isCurrent = () => ticket === request.current && epoch === getAdminCacheSessionEpoch();
    setLoading(true);
    setError('');
    try {
      const rows = await fetchVerifiedAdminCatalogue();
      if (!isCurrent()) return;
      const previous = readCatalogueDraftSession(epoch);
      const next = previous ? refreshCatalogueDraft(previous, rows) : createCatalogueDraftSession(epoch, rows);
      if (saveCatalogueDraftSession(next, getAdminCacheSessionEpoch())) setWorkspace(next);
    } catch (err) {
      if (isCurrent()) setError(err instanceof Error ? err.message : 'Unable to verify catalogue.');
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, []);
  useEffect(() => {
    void refresh();
    return () => { request.current += 1; };
  }, [refresh, reloadSignal]);
  const stage = (rows: readonly CatalogServiceRecord[]) => {
    const epoch = getAdminCacheSessionEpoch();
    const previous = readCatalogueDraftSession(epoch);
    if (!previous || loading || error) throw new Error('Refresh the verified catalogue before editing.');
    const next = stageCatalogueDraft(previous, rows);
    if (!saveCatalogueDraftSession(next, getAdminCacheSessionEpoch())) throw new Error('Administrator session changed.');
    setWorkspace(next);
  };
  const discard = () => {
    const epoch = getAdminCacheSessionEpoch();
    const previous = readCatalogueDraftSession(epoch);
    if (!previous || loading || error) throw new Error('Refresh the verified catalogue before discarding drafts.');
    const next = discardCatalogueDraft(previous);
    if (saveCatalogueDraftSession(next, getAdminCacheSessionEpoch())) setWorkspace(next);
  };
  const discardItem = (serviceId: string) => {
    const epoch = getAdminCacheSessionEpoch();
    const previous = readCatalogueDraftSession(epoch);
    if (!previous || loading || error) throw new Error('Refresh the verified catalogue before discarding a draft change.');
    const next = discardCatalogueDraftItem(previous, serviceId);
    if (saveCatalogueDraftSession(next, getAdminCacheSessionEpoch())) setWorkspace(next);
  };
  const rebaseItem = (serviceId: string) => {
    const epoch = getAdminCacheSessionEpoch();
    const previous = readCatalogueDraftSession(epoch);
    if (!previous || loading || error) throw new Error('Refresh the verified catalogue before rebasing a draft change.');
    const next = rebaseCatalogueDraftItemToCurrent(previous, serviceId);
    if (saveCatalogueDraftSession(next, getAdminCacheSessionEpoch())) setWorkspace(next);
  };
  const scoped = workspace?.epoch === getAdminCacheSessionEpoch() ? workspace : null;
  return { workspace: scoped, loading, error, refresh, stage, discard, discardItem, rebaseItem };
}
