import { useCallback, useEffect, useRef, useState } from 'react';
import { getAdminCacheSessionEpoch } from '../../../lib/adminCache';
import {
  fetchVerifiedAdminCatalogue,
  refreshPublicServicesFromAuthoritativeServer,
} from '../../../lib/servicesCatalog';
import type { CatalogServiceRecord } from '../../../lib/serviceCatalogRules';
import {
  acquireCataloguePublishLock,
  clearPendingCataloguePublish,
  createCatalogueDraftSession,
  discardCatalogueDraft,
  discardCatalogueDraftItem,
  isCataloguePublishInFlight,
  readCatalogueDraftSession,
  readPendingCataloguePublish,
  rebaseCatalogueDraftItemToCurrent,
  refreshCatalogueDraft,
  releaseCataloguePublishLock,
  saveCatalogueDraftSession,
  savePendingCataloguePublish,
  stageCatalogueDraft,
  type PendingCataloguePublish,
} from '../../../lib/catalogueDraftSession';
import {
  createPublishRequestId,
  executeAtomicCataloguePublish,
  isLiveCataloguePublishingEnabled,
  isUncertainPublishOutcome,
  replayExactCataloguePublish,
  type CataloguePublishOutcome,
} from '../../../lib/cataloguePublishingService';

export { isUncertainPublishOutcome, type PendingCataloguePublish };

const cloneRows = (rows: readonly CatalogServiceRecord[]): CatalogServiceRecord[] =>
  rows.map((row) => ({ ...row }));

export function useCatalogueDraftWorkspace(reloadSignal: number) {
  const initialEpoch = getAdminCacheSessionEpoch();
  const initialPending = readPendingCataloguePublish(initialEpoch);

  const [workspace, setWorkspace] = useState(() => readCatalogueDraftSession(initialEpoch));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [publishing, setPublishing] = useState(() => isCataloguePublishInFlight(initialEpoch));
  const [publishOutcome, setPublishOutcome] = useState<CataloguePublishOutcome | null>(
    () => initialPending?.lastOutcome ?? null
  );
  const [pendingPublish, setPendingPublish] = useState<PendingCataloguePublish | null>(
    () => initialPending
  );

  const request = useRef(0);
  const publishingRef = useRef(false);
  const activeEpochRef = useRef(initialEpoch);

  const syncEpochState = useCallback(() => {
    const currentEpoch = getAdminCacheSessionEpoch();
    if (activeEpochRef.current !== currentEpoch) {
      activeEpochRef.current = currentEpoch;
      request.current += 1;
      const nextPending = readPendingCataloguePublish(currentEpoch);
      setPendingPublish(nextPending);
      setPublishOutcome(nextPending?.lastOutcome ?? null);
      setPublishing(isCataloguePublishInFlight(currentEpoch));
      setError('');
      setWorkspace(readCatalogueDraftSession(currentEpoch));
    }
    return currentEpoch;
  }, []);

  const refresh = useCallback(async () => {
    const epoch = syncEpochState();
    if (publishingRef.current || isCataloguePublishInFlight(epoch)) return;
    const ticket = ++request.current;
    const isCurrent = () => ticket === request.current && epoch === getAdminCacheSessionEpoch();
    setLoading(true);
    setError('');
    try {
      const rows = await fetchVerifiedAdminCatalogue();
      if (!isCurrent()) return;
      const previous = readCatalogueDraftSession(epoch);
      const next = previous
        ? refreshCatalogueDraft(previous, rows)
        : createCatalogueDraftSession(epoch, rows);
      if (saveCatalogueDraftSession(next, getAdminCacheSessionEpoch())) {
        setWorkspace(next);
      }
    } catch (err) {
      if (isCurrent()) {
        setError(err instanceof Error ? err.message : 'Unable to verify catalogue.');
      }
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [syncEpochState]);

  useEffect(() => {
    void refresh();
    return () => {
      request.current += 1;
    };
  }, [refresh, reloadSignal]);

  const assertEditable = (epoch: number) => {
    if (publishingRef.current || isCataloguePublishInFlight(epoch)) {
      throw new Error('Catalogue publication is in progress. Please wait.');
    }
    if (readPendingCataloguePublish(epoch)) {
      throw new Error('Reconcile the pending publish attempt before making further edits.');
    }
  };

  const stage = (rows: readonly CatalogServiceRecord[]) => {
    const epoch = syncEpochState();
    assertEditable(epoch);
    const previous = readCatalogueDraftSession(epoch);
    if (!previous || loading || error) {
      throw new Error('Refresh the verified catalogue before editing.');
    }
    const next = stageCatalogueDraft(previous, rows);
    if (!saveCatalogueDraftSession(next, getAdminCacheSessionEpoch())) {
      throw new Error('Administrator session changed.');
    }
    setWorkspace(next);
    setPublishOutcome(null);
  };

  const discard = () => {
    const epoch = syncEpochState();
    assertEditable(epoch);
    const previous = readCatalogueDraftSession(epoch);
    if (!previous || loading || error) {
      throw new Error('Refresh the verified catalogue before discarding drafts.');
    }
    const next = discardCatalogueDraft(previous);
    if (saveCatalogueDraftSession(next, getAdminCacheSessionEpoch())) {
      setWorkspace(next);
      setPublishOutcome(null);
    }
  };

  const discardItem = (serviceId: string) => {
    const epoch = syncEpochState();
    assertEditable(epoch);
    const previous = readCatalogueDraftSession(epoch);
    if (!previous || loading || error) {
      throw new Error('Refresh the verified catalogue before discarding a draft change.');
    }
    const next = discardCatalogueDraftItem(previous, serviceId);
    if (saveCatalogueDraftSession(next, getAdminCacheSessionEpoch())) {
      setWorkspace(next);
      setPublishOutcome(null);
    }
  };

  const rebaseItem = (serviceId: string) => {
    const epoch = syncEpochState();
    assertEditable(epoch);
    const previous = readCatalogueDraftSession(epoch);
    if (!previous || loading || error) {
      throw new Error('Refresh the verified catalogue before rebasing a draft change.');
    }
    const next = rebaseCatalogueDraftItemToCurrent(previous, serviceId);
    if (saveCatalogueDraftSession(next, getAdminCacheSessionEpoch())) {
      setWorkspace(next);
      setPublishOutcome(null);
    }
  };

  const applyPublishOutcome = useCallback(
    (
      epoch: number,
      outcome: CataloguePublishOutcome,
      approvedBase: CatalogServiceRecord[],
      approvedDraft: CatalogServiceRecord[],
      fallbackEntries: PendingCataloguePublish['submittedEntries'] = []
    ): CataloguePublishOutcome | null => {
      // Never mutate state, pending records, or clear drafts if session changed.
      if (epoch !== getAdminCacheSessionEpoch()) return null;

      if (outcome.status === 'success') {
        const cleanSession = createCatalogueDraftSession(epoch, outcome.authoritativeRows);
        if (saveCatalogueDraftSession(cleanSession, getAdminCacheSessionEpoch())) {
          setWorkspace(cleanSession);
        }
        clearPendingCataloguePublish();
        setPendingPublish(null);
        setPublishOutcome(outcome);
        return outcome;
      }

      // Preserve drafts on EVERY non-success outcome.
      if (outcome.status === 'conflict') {
        const previous = readCatalogueDraftSession(epoch);
        if (
          previous &&
          (outcome.freshRows.length > 0 ||
            outcome.issues.some((i) => i.kind === 'removed-on-server'))
        ) {
          const updated = refreshCatalogueDraft(previous, outcome.freshRows);
          if (saveCatalogueDraftSession(updated, getAdminCacheSessionEpoch())) {
            setWorkspace(updated);
          }
        }
        clearPendingCataloguePublish();
        setPendingPublish(null);
        setPublishOutcome(outcome);
        return outcome;
      }

      if (isUncertainPublishOutcome(outcome)) {
        const retainedEntries =
          'submittedEntries' in outcome && outcome.submittedEntries?.length
            ? outcome.submittedEntries
            : fallbackEntries;
        const retained: PendingCataloguePublish = {
          epoch,
          requestId: outcome.requestId,
          approvedBase: cloneRows(approvedBase),
          approvedDraft: cloneRows(approvedDraft),
          submittedEntries: retainedEntries,
          status: outcome.status as PendingCataloguePublish['status'],
          affectedIds: 'affectedIds' in outcome ? outcome.affectedIds : undefined,
          mismatchedIds: 'mismatchedIds' in outcome ? outcome.mismatchedIds : undefined,
          message: outcome.message,
          lastOutcome: outcome,
        };
        if (savePendingCataloguePublish(retained, getAdminCacheSessionEpoch())) {
          setPendingPublish(retained);
        }
        setPublishOutcome(outcome);
        return outcome;
      }

      // Confirmed pre-submission / confirmed rejection (validation, unauthorized, rpc-unavailable, pre-submission network)
      clearPendingCataloguePublish();
      setPendingPublish(null);
      setPublishOutcome(outcome);
      return outcome;
    },
    []
  );

  const publish = useCallback(async (): Promise<CataloguePublishOutcome | null> => {
    const epoch = syncEpochState();
    if (publishingRef.current || !acquireCataloguePublishLock(epoch)) return null;

    if (!isLiveCataloguePublishingEnabled()) {
      try {
        const disabledOutcome: CataloguePublishOutcome = {
          status: 'rpc-unavailable',
          stage: 'pre-submission',
          requestId: createPublishRequestId(),
          message:
            'Live atomic catalogue publishing is disabled until the database contract is approved and deployed.',
        };
        if (epoch === getAdminCacheSessionEpoch()) {
          setPublishOutcome(disabledOutcome);
        }
        return disabledOutcome;
      } finally {
        releaseCataloguePublishLock(epoch);
      }
    }

    const existingPending = readPendingCataloguePublish(epoch);
    if (existingPending) {
      releaseCataloguePublishLock(epoch);
      return null;
    }

    const previous = readCatalogueDraftSession(epoch);
    if (!previous || loading || error) {
      releaseCataloguePublishLock(epoch);
      return null;
    }

    const approvedBase = cloneRows(previous.base);
    const approvedDraft = cloneRows(previous.draft);
    const requestId = createPublishRequestId();
    publishingRef.current = true;
    request.current += 1;

    if (epoch === getAdminCacheSessionEpoch()) {
      setPublishing(true);
      setPublishOutcome(null);
    }

    try {
      const outcome = await executeAtomicCataloguePublish({
        base: approvedBase,
        draft: approvedDraft,
        requestId,
        allowLiveRpc: true,
        beforeRpcSubmit: () => epoch === getAdminCacheSessionEpoch(),
        fetchFreshCatalogue: fetchVerifiedAdminCatalogue,
        onAfterVerifiedPublish: async () => {
          await refreshPublicServicesFromAuthoritativeServer();
        },
      });
      return applyPublishOutcome(epoch, outcome, approvedBase, approvedDraft);
    } finally {
      publishingRef.current = false;
      releaseCataloguePublishLock(epoch);
      if (epoch === getAdminCacheSessionEpoch()) {
        setPublishing(false);
      }
    }
  }, [applyPublishOutcome, error, loading, syncEpochState]);

  const reconcilePublish = useCallback(async (): Promise<CataloguePublishOutcome | null> => {
    const epoch = syncEpochState();
    const pending = readPendingCataloguePublish(epoch);
    if (!pending) return null;
    if (publishingRef.current || !acquireCataloguePublishLock(epoch)) return null;

    publishingRef.current = true;
    request.current += 1;

    if (epoch === getAdminCacheSessionEpoch()) {
      setPublishing(true);
      setPublishOutcome(null);
    }

    try {
      const outcome = await replayExactCataloguePublish({
        requestId: pending.requestId,
        entries: pending.submittedEntries,
        baseForConflictCheck: pending.approvedBase,
        draftForConflictCheck: pending.approvedDraft,
        allowLiveRpc: true,
        beforeRpcSubmit: () => epoch === getAdminCacheSessionEpoch(),
        fetchFreshCatalogue: fetchVerifiedAdminCatalogue,
        onAfterVerifiedPublish: async () => {
          await refreshPublicServicesFromAuthoritativeServer();
        },
      });
      return applyPublishOutcome(
        epoch,
        outcome,
        pending.approvedBase,
        pending.approvedDraft,
        pending.submittedEntries
      );
    } finally {
      publishingRef.current = false;
      releaseCataloguePublishLock(epoch);
      if (epoch === getAdminCacheSessionEpoch()) {
        setPublishing(false);
      }
    }
  }, [applyPublishOutcome, syncEpochState]);

  const currentEpoch = getAdminCacheSessionEpoch();
  const scoped = workspace?.epoch === currentEpoch ? workspace : null;
  const scopedPending = readPendingCataloguePublish(currentEpoch) ?? (pendingPublish?.epoch === currentEpoch ? pendingPublish : null);
  const scopedOutcome =
    publishOutcome && activeEpochRef.current === currentEpoch
      ? publishOutcome
      : scopedPending?.lastOutcome ?? null;

  return {
    workspace: scoped,
    loading,
    error,
    publishing: publishing || isCataloguePublishInFlight(currentEpoch),
    publishOutcome: scopedOutcome,
    pendingPublish: scopedPending,
    refresh,
    stage,
    discard,
    discardItem,
    rebaseItem,
    publish,
    reconcilePublish,
  };
}
