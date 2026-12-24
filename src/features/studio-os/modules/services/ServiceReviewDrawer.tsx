import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, RefreshCw, RotateCcw, Send } from 'lucide-react';
import type { PortalLanguage } from '../../../../onboarding/types';
import {
  formatServicePriceLocalized,
  getLocalizedCategoryLabel,
  getLocalizedServiceName,
  type CatalogServiceRecord,
} from '../../../../lib/serviceCatalogRules';
import { validateBookingDurationMinutes } from '../../../../lib/bookingRules';
import type { CataloguePublishPlan } from '../../../../lib/catalogueChangePlan';
import {
  buildAtomicPublishPayload,
  isLiveCataloguePublishingEnabled,
  type CataloguePublishOutcome,
} from '../../../../lib/cataloguePublishingService';
import type { PendingCataloguePublish } from '../../hooks/useCatalogueDraftWorkspace';
import { AdminButton, AdminDrawer, AdminStatusBadge } from '../../components/ui';
import {
  conflictKindCopy,
  fieldLabelCopy,
  groupLabel,
  reviewDrawerCopy,
  servicesCopy,
} from './servicesI18n';

interface ServiceReviewDrawerProps {
  open: boolean;
  lang: PortalLanguage;
  plan: CataloguePublishPlan | null;
  base: readonly CatalogServiceRecord[];
  current: readonly CatalogServiceRecord[];
  draft: readonly CatalogServiceRecord[];
  ready: boolean;
  liveEnabled?: boolean;
  publishing?: boolean;
  publishOutcome?: CataloguePublishOutcome | null;
  pendingPublish?: PendingCataloguePublish | null;
  onClose: () => void;
  onPublish: () => void | Promise<unknown>;
  onReconcile: () => void | Promise<unknown>;
  onDiscardItem: (serviceId: string) => void;
  onRebaseItem: (serviceId: string) => void;
}

function formatSlotRequirement(
  minutes: number,
  slotsLabel: string,
  enquiryLabel: string
): string {
  const check = validateBookingDurationMinutes(minutes);
  if (!check.valid) return enquiryLabel;
  return `${check.slotCount} ${slotsLabel}`;
}

function localizedOutcomeMessage(
  outcome: CataloguePublishOutcome,
  r: (typeof reviewDrawerCopy)['en']
): string {
  switch (outcome.status) {
    case 'success':
      return r.outcomeSuccess;
    case 'unauthorized':
      return r.outcomeUnauthorized;
    case 'conflict':
      return r.outcomeConflict;
    case 'validation-error':
      return r.outcomeValidation;
    case 'rpc-unavailable':
      return r.outcomeRpcUnavailable;
    case 'network-error':
      return outcome.stage === 'pre-submission' ? r.outcomeNetworkPre : r.outcomeNetworkUnknown;
    case 'unknown-outcome':
      return r.outcomeUnknown;
    case 'refresh-failed':
      return r.outcomeRefreshFailed;
    case 'reconciliation-required':
      return r.outcomeReconciliation;
  }
}

export function ServiceReviewDrawer({
  open,
  lang,
  plan,
  base,
  current,
  draft,
  ready,
  liveEnabled = isLiveCataloguePublishingEnabled(),
  publishing = false,
  publishOutcome = null,
  pendingPublish = null,
  onClose,
  onPublish,
  onReconcile,
  onDiscardItem,
  onRebaseItem,
}: ServiceReviewDrawerProps) {
  const c = servicesCopy[lang];
  const r = reviewDrawerCopy[lang];
  const fields = fieldLabelCopy[lang];
  const conflicts = conflictKindCopy[lang];
  const [confirmed, setConfirmed] = useState(false);

  const planSignature = useMemo(
    () =>
      JSON.stringify({
        changes: (plan?.changes ?? []).map((ch) => ({
          id: ch.id,
          kind: ch.kind,
          price: ch.after.price,
          isOnwards: ch.after.isOnwards,
          minutes: ch.after.estimatedMinutes,
          published: ch.after.published,
          categoryId: ch.after.categoryId,
          bookingServiceId: ch.after.bookingServiceId,
          name: ch.after.name,
          nameTa: ch.after.nameTa,
        })),
        issues: (plan?.issues ?? []).map((i) => `${i.id}:${i.kind}:${i.source}`),
      }),
    [plan]
  );

  // Reset confirmation whenever the reviewed payload changes or drawer toggles.
  useEffect(() => {
    setConfirmed(false);
  }, [planSignature, open]);

  // Also reset confirmation after a failed/conflicted publish attempt.
  useEffect(() => {
    if (publishOutcome && publishOutcome.status !== 'success') {
      setConfirmed(false);
    }
  }, [publishOutcome]);

  const baseById = useMemo(() => new Map(base.map((row) => [row.id, row])), [base]);
  const currentById = useMemo(() => new Map(current.map((row) => [row.id, row])), [current]);
  const draftById = useMemo(() => new Map(draft.map((row) => [row.id, row])), [draft]);

  const payloadCheck = useMemo(
    () => (plan ? buildAtomicPublishPayload(plan) : { entries: [], errors: [], enquiryOnlyIds: [] }),
    [plan]
  );

  const counts = useMemo(() => {
    const list = plan?.changes ?? [];
    return {
      newCount: list.filter((x) => x.kind === 'create').length,
      editedCount: list.filter((x) => x.kind === 'update').length,
      hiddenCount: list.filter((x) => x.kind === 'unpublish').length,
      conflictCount: plan?.issues.length ?? 0,
    };
  }, [plan]);

  const hasUncertainPending = Boolean(pendingPublish);
  const canEditItems = ready && !publishing && !hasUncertainPending;
  const canPublish =
    liveEnabled &&
    ready &&
    !publishing &&
    !hasUncertainPending &&
    confirmed &&
    Boolean(plan?.canPublish) &&
    (plan?.changes.length ?? 0) > 0 &&
    payloadCheck.errors.length === 0;

  return (
    <AdminDrawer
      open={open}
      title={c.reviewChanges}
      subtitle={liveEnabled ? c.liveReady : c.draftOnly}
      closeLabel={c.close}
      onClose={() => {
        if (!publishing) onClose();
      }}
      footer={
        <div className="space-y-3 w-full">
          {hasUncertainPending && pendingPublish ? (
            <>
              <div
                role="alert"
                className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900 space-y-1"
              >
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertCircle className="size-4 shrink-0" />
                  {r.reconcileTitle}
                </p>
                <p className="break-words">
                  {publishOutcome ? localizedOutcomeMessage(publishOutcome, r) : r.outcomeUnknown}
                </p>
                <p className="text-[11px] font-mono text-amber-800 break-all">
                  {r.requestRefLabel}: {pendingPublish.requestId}
                </p>
              </div>
              <AdminButton
                className="w-full"
                loading={publishing}
                disabled={publishing || !liveEnabled}
                icon={<RefreshCw className="size-4" />}
                onClick={() => void onReconcile()}
              >
                {publishing ? c.publishingNow : r.reconcileAction}
              </AdminButton>
            </>
          ) : (
            <>
              <label className="flex items-start gap-2.5 text-xs text-[#172421] cursor-pointer min-h-[44px]">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-[#0B3D2E] shrink-0"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  disabled={
                    !liveEnabled ||
                    !ready ||
                    publishing ||
                    !plan?.changes.length ||
                    Boolean(plan?.issues.length) ||
                    payloadCheck.errors.length > 0
                  }
                />
                <span>{r.confirmCheck}</span>
              </label>
              <AdminButton
                className="w-full"
                loading={publishing}
                disabled={!canPublish}
                icon={<Send className="size-4" />}
                onClick={() => {
                  if (canPublish) void onPublish();
                }}
              >
                {publishing ? c.publishingNow : liveEnabled ? c.publishAction : c.blocked}
              </AdminButton>
              <p className="text-[11px] text-[#64748B] leading-relaxed">
                {publishing
                  ? r.publishingLockHint
                  : liveEnabled
                    ? r.publishEnabledHint
                    : r.publishDisabledHint}
              </p>
            </>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {publishOutcome && !hasUncertainPending && (
          <div
            role={publishOutcome.status === 'success' ? 'status' : 'alert'}
            className={`rounded-lg border p-3 text-xs space-y-1 ${
              publishOutcome.status === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            <p className="font-semibold flex items-center gap-1.5">
              {publishOutcome.status === 'success' ? (
                <CheckCircle2 className="size-4 shrink-0 text-[#0B3D2E]" />
              ) : (
                <AlertCircle className="size-4 shrink-0" />
              )}
              {localizedOutcomeMessage(publishOutcome, r)}
            </p>
            {publishOutcome.requestId && (
              <p className="text-[11px] font-mono opacity-80 break-all">
                {r.requestRefLabel}: {publishOutcome.requestId}
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-lg bg-[#F6F7F5] border border-[#E2E8E5] p-2.5">
            <p className="text-[#64748B]">{r.summaryNew}</p>
            <p className="text-lg font-semibold tabular-nums text-[#062619]">{counts.newCount}</p>
          </div>
          <div className="rounded-lg bg-[#F6F7F5] border border-[#E2E8E5] p-2.5">
            <p className="text-[#64748B]">{r.summaryEdited}</p>
            <p className="text-lg font-semibold tabular-nums text-[#062619]">{counts.editedCount}</p>
          </div>
          <div className="rounded-lg bg-[#F6F7F5] border border-[#E2E8E5] p-2.5">
            <p className="text-[#64748B]">{r.summaryHidden}</p>
            <p className="text-lg font-semibold tabular-nums text-[#062619]">{counts.hiddenCount}</p>
          </div>
          <div
            className={`rounded-lg border p-2.5 ${
              counts.conflictCount
                ? 'bg-amber-50 border-amber-200'
                : 'bg-[#F6F7F5] border-[#E2E8E5]'
            }`}
          >
            <p className={counts.conflictCount ? 'text-amber-800' : 'text-[#64748B]'}>
              {r.summaryConflicts}
            </p>
            <p
              className={`text-lg font-semibold tabular-nums ${
                counts.conflictCount ? 'text-amber-900' : 'text-[#062619]'
              }`}
            >
              {counts.conflictCount}
            </p>
          </div>
        </div>

        {payloadCheck.errors.length > 0 && (
          <div
            role="alert"
            className="rounded-lg bg-red-50 border border-red-200 p-3 space-y-1.5 text-xs text-red-900"
          >
            <strong className="flex items-center gap-1.5">
              <AlertCircle className="size-4 shrink-0" />
              {r.validationErrorsTitle}
            </strong>
            {payloadCheck.errors.map((err, i) => (
              <p key={`${err.id}-${err.field}-${i}`} className="break-words">
                {err.id}: {fields[err.field] ?? err.field} — {err.message}
              </p>
            ))}
          </div>
        )}

        {Boolean(plan?.issues.length) && (
          <div role="alert" className="space-y-2.5">
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 flex gap-2">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{c.conflict}</span>
            </div>
            {plan!.issues.map((issue, idx) => {
              const b = baseById.get(issue.id);
              const s = currentById.get(issue.id);
              const d = draftById.get(issue.id);
              const explain = conflicts[issue.kind] ?? issue.kind;
              const canRebase = issue.kind === 'changed-on-server' && Boolean(s);
              return (
                <section
                  key={`${issue.id}-${issue.kind}-${idx}`}
                  className="rounded-lg border border-amber-300 bg-amber-50/40 p-3 space-y-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-[#172421] break-words">
                      {d
                        ? getLocalizedServiceName(d, lang)
                        : s
                          ? getLocalizedServiceName(s, lang)
                          : issue.id}
                    </h3>
                    <AdminStatusBadge tone="warning" label={r.summaryConflicts} />
                  </div>
                  <p className="text-amber-900">{explain}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      { label: r.baseLabel, row: b },
                      { label: r.serverLabel, row: s },
                      { label: r.draftLabel, row: d },
                    ].map(({ label, row }) => (
                      <div
                        key={label}
                        className="rounded-md bg-white border border-[#E2E8E5] p-2 space-y-0.5 break-words"
                      >
                        <strong className="text-[#172421]">{label}</strong>
                        <p>
                          {row
                            ? formatServicePriceLocalized(row.price, Boolean(row.isOnwards), lang)
                            : '—'}
                        </p>
                        <p>{row ? `${row.estimatedMinutes} ${c.mins}` : '—'}</p>
                        <p>{row ? (row.published ? c.visible : c.notVisible) : '—'}</p>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {issue.kind !== 'missing-from-draft' && issue.kind !== 'removed-on-server' && (
                      <AdminButton
                        variant="outline"
                        size="sm"
                        disabled={!canEditItems}
                        icon={<RotateCcw className="size-3.5" />}
                        onClick={() => onDiscardItem(issue.id)}
                      >
                        {r.discardItem}
                      </AdminButton>
                    )}
                    {canRebase && (
                      <AdminButton
                        variant="outline"
                        size="sm"
                        disabled={!canEditItems}
                        icon={<CheckCircle2 className="size-3.5" />}
                        onClick={() => onRebaseItem(issue.id)}
                      >
                        {r.rebaseItem}
                      </AdminButton>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {!plan?.changes.length && !plan?.issues.length && (
          <p className="text-sm text-[#64748B]">{c.noChanges}</p>
        )}

        {plan?.changes.map((change) => (
          <section key={change.id} className="rounded-lg border border-[#E2E8E5] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#172421] break-words">
                {getLocalizedServiceName(change.after, lang)}
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <AdminStatusBadge
                  tone={
                    change.kind === 'create'
                      ? 'success'
                      : change.kind === 'unpublish'
                        ? 'neutral'
                        : 'warning'
                  }
                  label={
                    change.kind === 'create'
                      ? c.new
                      : change.kind === 'unpublish'
                        ? c.archived
                        : c.edited
                  }
                />
                <AdminButton
                  variant="ghost"
                  size="sm"
                  disabled={!canEditItems}
                  onClick={() => onDiscardItem(change.id)}
                >
                  {r.discardItem}
                </AdminButton>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {[change.before, change.after].map((record, i) => (
                <div
                  key={i}
                  className="rounded-lg bg-[#F6F7F5] p-2.5 space-y-1 min-w-0 break-words"
                >
                  <strong className="text-[#172421]">{i ? c.after : c.before}</strong>
                  <p>
                    <span className="text-[#64748B]">{c.price}: </span>
                    {record
                      ? formatServicePriceLocalized(record.price, Boolean(record.isOnwards), lang)
                      : '—'}
                  </p>
                  <p>
                    <span className="text-[#64748B]">{c.duration}: </span>
                    {record ? `${record.estimatedMinutes} ${c.mins}` : '—'}
                  </p>
                  <p>
                    <span className="text-[#64748B]">{r.slotsRequired}: </span>
                    {record
                      ? formatSlotRequirement(record.estimatedMinutes, c.slots, c.enquiry)
                      : '—'}
                  </p>
                  <p>
                    <span className="text-[#64748B]">{c.category}: </span>
                    {record
                      ? getLocalizedCategoryLabel(record.categoryId, record.categoryLabel, lang)
                      : '—'}
                  </p>
                  <p>
                    <span className="text-[#64748B]">{c.group}: </span>
                    {record ? groupLabel(record.bookingServiceId, lang) : '—'}
                  </p>
                  <p>
                    <span className="text-[#64748B]">{c.visibility}: </span>
                    {record ? (record.published ? c.visible : c.notVisible) : '—'}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-xs text-[#64748B] break-words">
              <span className="font-medium text-[#172421]">{r.changedFieldsLabel}: </span>
              {change.fields.map((f) => fields[f] ?? f).join(', ')}
            </p>
          </section>
        ))}

        <p className="text-xs text-[#64748B]">{c.session}</p>
      </div>
    </AdminDrawer>
  );
}
