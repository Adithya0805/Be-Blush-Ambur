import { useCallback, useEffect, useRef, useState } from 'react';
import { getAdminCacheSessionEpoch } from '../../../lib/adminCache';
import {
  fetchVerifiedAdminCatalogue,
  refreshPublicServicesFromAuthoritativeServer,
} from '../../../lib/servicesCatalog';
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
import {
  planCatalogueChanges,
} from '../../../lib/catalogueChangePlan';
import {
  createPublishRequestId,
  executeAtomicCataloguePublish,
  isLiveCataloguePublishingEnabled,
  isUncertainPublishOutcome,
  type CataloguePublishOutcome,
} from '../../../lib/cataloguePublishingService';

export { isUncertainPublishOutcome };

export interface PendingCataloguePublish {
  epoch: number;
  requestId: string;
  approvedBase: CatalogServiceRecord[];
  approvedDraft: CatalogServiceRecord[];
  status: 'unknown-outcome' | 'network-error' | 'refresh-failed' | 'reconciliation-required';
  affectedIds?: string[];
  mismatchedIds?: string[];
  message: string;
}

const cloneRows = (rows: readonly CatalogServiceRecord[]): CatalogServiceRecord[] =>
  rows.map((row) => ({ ...row }));

export function useCatalogueDraftWorkspace(reloadSignal: number) {
  const [workspace, setWorkspace] = useState(() =>
    readCatalogueDraftSession(getAdminCacheSessionEpoch())
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [publishOutcome, setPublishOutcome] = useState<CataloguePublishOutcome | null>(null);
  const [pendingPublish, setPendingPublish] = useState<PendingCataloguePublish | null>(null);

  const request = useRef(0);
  const publishingRef = useRef(false);
  const pendingPublishRef = useRef<PendingCataloguePublish | null>(null);
  const activeEpochRef = useRef(getAdminCacheSessionEpoch());

  const syncEpochState = useCallback(() => {
    const currentEpoch = getAdminCacheSessionEpoch();
    if (activeEpochRef.current !== currentEpoch) {
      activeEpochRef.current = currentEpoch;
      request.current += 1;
      pendingPublishRef.current = null;
      setPendingPublish(null);
      setPublishOutcome(null);
      setPublishing(false);
      setError('');
      setWorkspace(readCatalogueDraftSession(currentEpoch));
    }
    return currentEpoch;
  }, []);

  const refresh = useCallback(async () => {
    if (publishingRef.current) return;
    const epoch = syncEpochState();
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
    if (publishingRef.current) {
      throw new Error('Catalogue publication is in progress. Please wait.');
    }
    if (pendingPublishRef.current && pendingPublishRef.current.epoch === epoch) {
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

  const runPublish = useCallback(
    async (
      epoch: number,
      requestId: string,
      approvedBase: CatalogServiceRecord[],
      approvedDraft: CatalogServiceRecord[]
    ): Promise<CataloguePublishOutcome | null> => {
      if (publishingRef.current) return null;
      if (!isLiveCataloguePublishingEnabled()) {
        const disabledOutcome: CataloguePublishOutcome = {
          status: 'rpc-unavailable',
          stage: 'pre-submission',
          requestId,
          message:
            'Live atomic catalogue publishing is disabled until the database contract is approved and deployed.',
        };
        if (epoch === getAdminCacheSessionEpoch()) {
          setPublishOutcome(disabledOutcome);
        }
        return disabledOutcome;
      }

      publishingRef.current = true;
      const ticket = ++request.current;
      const isSameSession = () => epoch === getAdminCacheSessionEpoch();
      const isCurrentTicket = () => ticket === request.current && isSameSession();

      if (isSameSession()) {
        setPublishing(true);
        setPublishOutcome(null);
      }

      try {
        const outcome = await executeAtomicCataloguePublish({
          base: approvedBase,
          draft: approvedDraft,
          requestId,
          allowLiveRpc: true,
          fetchFreshCatalogue: fetchVerifiedAdminCatalogue,
          onAfterVerifiedPublish: async () => {
            await refreshPublicServicesFromAuthoritativeServer();
          },
        });

        // Never mutate state or clear drafts if the administrator session changed in flight.
        if (!isSameSession()) return null;

        if (outcome.status === 'success') {
          const cleanSession = createCatalogueDraftSession(epoch, outcome.authoritativeRows);
          if (saveCatalogueDraftSession(cleanSession, getAdminCacheSessionEpoch())) {
            setWorkspace(cleanSession);
          }
          pendingPublishRef.current = null;
          setPendingPublish(null);
          setPublishOutcome(outcome);
          return outcome;
        }

        // Preserve drafts on EVERY non-success outcome.
        if (outcome.status === 'conflict' && outcome.freshRows.length >= 0) {
          const previous = readCatalogueDraftSession(epoch);
          if (previous && outcome.freshRows.length > 0) {
            const updated = refreshCatalogueDraft(previous, outcome.freshRows);
            if (saveCatalogueDraftSession(updated, getAdminCacheSessionEpoch())) {
              setWorkspace(updated);
            }
          } else if (previous && outcome.issues.some((i) => i.kind === 'removed-on-server')) {
            const updated = refreshCatalogueDraft(previous, outcome.freshRows);
            if (saveCatalogueDraftSession(updated, getAdminCacheSessionEpoch())) {
              setWorkspace(updated);
            }
          }
          pendingPublishRef.current = null;
          setPendingPublish(null);
          setPublishOutcome(outcome);
          return outcome;
        }

        if (isUncertainPublishOutcome(outcome)) {
          const retained: PendingCataloguePublish = {
            epoch,
            requestId: outcome.requestId,
            approvedBase: cloneRows(approvedBase),
            approvedDraft: cloneRows(approvedDraft),
            status: outcome.status as PendingCataloguePublish['status'],
            affectedIds: 'affectedIds' in outcome ? outcome.affectedIds : undefined,
            mismatchedIds: 'mismatchedIds' in outcome ? outcome.mismatchedIds : undefined,
            message: outcome.message,
          };
          pendingPublishRef.current = retained;
          setPendingPublish(retained);
          setPublishOutcome(outcome);
          return outcome;
        }

        // Confirmed pre-submission / confirmed rejection (validation, unauthorized, rpc-unavailable, pre-submission network)
        pendingPublishRef.current = null;
        setPendingPublish(null);
        setPublishOutcome(outcome);
        return outcome;
      } finally {
        publishingRef.current = false;
        if (isCurrentTicket() || isSameSession()) {
          setPublishing(false);
        }
      }
    },
    []
  );

  const publish = useCallback(async (): Promise<CataloguePublishOutcome | null> => {
    const epoch = syncEpochState();
    if (publishingRef.current) return null;
    if (pendingPublishRef.current && pendingPublishRef.current.epoch === epoch) {
      return runPublish(
        epoch,
        pendingPublishRef.current.requestId,
        pendingPublishRef.current.approvedBase,
        pendingPublishRef.current.approvedDraft
      );
    }
    const previous = readCatalogueDraftSession(epoch);
    if (!previous || loading || error) return null;
    const requestId = createPublishRequestId();
    return runPublish(epoch, requestId, cloneRows(previous.base), cloneRows(previous.draft));
  }, [error, loading, runPublish, syncEpochState]);

  const reconcilePublish = useCallback(async (): Promise<CataloguePublishOutcome | null> => {
    const epoch = syncEpochState();
    const pending = pendingPublishRef.current;
    if (!pending || pending.epoch !== epoch || publishingRef.current) return null;

    publishingRef.current = true;
    const ticket = ++request.current;
    const isSameSession = () => epoch === getAdminCacheSessionEpoch();
    if (isSameSession()) {
      setPublishing(true);
      setPublishOutcome(null);
    }

    let alreadyCommittedRows: CatalogServiceRecord[] | null = null;
    try {
      const freshRows = await fetchVerifiedAdminCatalogue();
      if (!isSameSession()) return null;
      const reconPlan = planCatalogueChanges(pending.approvedBase, pending.approvedDraft, freshRows);
      if (reconPlan.changes.length === 0 && reconPlan.issues.length === 0) {
        await refreshPublicServicesFromAuthoritativeServer();
        if (!isSameSession()) return null;
        alreadyCommittedRows = freshRows;
      }
    } catch {
      if (!isSameSession()) return null;
      // Fall through to retry same requestId safely below, or keep pending if refresh failed.
      const netOutcome: CataloguePublishOutcome = {
        status: 'refresh-failed',
        requestId: pending.requestId,
        affectedIds: pending.affectedIds ?? [],
        message: 'Unable to verify the catalogue right now. Try reconciling again.',
      };
      setPublishOutcome(netOutcome);
      publishingRef.current = false;
      setPublishing(false);
      return netOutcome;
    }

    if (alreadyCommittedRows) {
      const cleanSession = createCatalogueDraftSession(epoch, alreadyCommittedRows);
      if (saveCatalogueDraftSession(cleanSession, getAdminCacheSessionEpoch())) {
        setWorkspace(cleanSession);
      }
      const successOutcome: CataloguePublishOutcome = {
        status: 'success',
        requestId: pending.requestId,
        affectedIds: pending.affectedIds ?? [],
        authoritativeRows: alreadyCommittedRows,
        enquiryOnlyIds: [],
      };
      pendingPublishRef.current = null;
      setPendingPublish(null);
      setPublishOutcome(successOutcome);
      publishingRef.current = false;
      if (ticket === request.current || isSameSession()) {
        setPublishing(false);
      }
      return successOutcome;
    }

    // Not yet committed on server — release lock and replay exact same requestId + payload.
    publishingRef.current = false;
    return runPublish(epoch, pending.requestId, pending.approvedBase, pending.approvedDraft);
  }, [runPublish, syncEpochState]);

  const currentEpoch = getAdminCacheSessionEpoch();
  const scoped = workspace?.epoch === currentEpoch ? workspace : null;
  const scopedPending = pendingPublish?.epoch === currentEpoch ? pendingPublish : null;
  const scopedOutcome =
    publishOutcome && activeEpochRef.current === currentEpoch ? publishOutcome : null;

  return {
    workspace: scoped,
    loading,
    error,
    publishing,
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
