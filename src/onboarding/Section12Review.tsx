import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Edit3,
  Download,
  FileText,
  Printer,
  Send,
} from 'lucide-react';
import type { PortalLanguage, RequirementsSubmission, SubmissionAnalysis } from './types';
import { ONBOARDING_SECTIONS, UI_COPY } from './i18n';
import { downloadJsonReport, downloadMarkdownReport } from './storageAndReport';
import { SectionCard } from './FormControls';

interface Section12ReviewProps {
  lang: PortalLanguage;
  submission: RequirementsSubmission;
  analysis: SubmissionAnalysis;
  onJumpToSection: (sectionNumber: number) => void;
  onUpdateMeta: (patch: {
    clientAdditionalComments?: string;
    clientConfirmedAccuracy?: boolean;
  }) => void;
  onSaveDraft: () => void;
  onSubmitFinal: () => void;
  justSubmitted: boolean;
}

export const Section12Review: React.FC<Section12ReviewProps> = ({
  lang,
  submission,
  analysis,
  onJumpToSection,
  onUpdateMeta,
  onSaveDraft,
  onSubmitFinal,
  justSubmitted,
}) => {
  const copy = UI_COPY[lang];

  return (
    <div className="space-y-6">
      {/* Submission Confirmation State */}
      {(justSubmitted || submission.status === 'submitted' || submission.status === 'approved') && (
        <div
          role="status"
          className="p-6 rounded-2xl bg-secondary-container/55 border border-secondary/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-secondary shrink-0 mt-0.5" />
            <div>
              <h3 className="font-serif-display text-xl font-semibold text-on-secondary-fixed">
                Requirements Submitted Successfully
              </h3>
              <p className="text-sm text-on-secondary-fixed-variant mt-1">
                Thank you! Your BE BLUSH Phase 1 requirements are recorded
                {submission.submittedAt
                  ? ` (${new Date(submission.submittedAt).toLocaleString('en-IN')})`
                  : ''}
                . Download your complete report below for your records.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => downloadMarkdownReport(submission)}
              className="min-h-[42px] px-4 py-2 rounded-full bg-secondary text-on-secondary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>{copy.exportMarkdown}</span>
            </button>
            <button
              type="button"
              onClick={() => downloadJsonReport(submission)}
              className="min-h-[42px] px-4 py-2 rounded-full bg-surface-container-lowest border border-secondary/40 text-secondary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{copy.exportJson}</span>
            </button>
          </div>
        </div>
      )}

      {/* Completeness Summary */}
      <SectionCard
        title="Completion & Pending Items Summary"
        description="You can submit even if some items are still marked pending—our team will review open items with you before Phase 2 starts."
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/30">
            <span className="text-xs text-on-surface-variant block">Completion</span>
            <span className="font-serif-display text-2xl font-bold text-primary">
              {analysis.completionPercent}%
            </span>
          </div>
          <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/30">
            <span className="text-xs text-on-surface-variant block">Unverified Services</span>
            <span className="font-serif-display text-2xl font-bold text-tertiary">
              {analysis.unverifiedServiceCount}
            </span>
          </div>
          <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/30">
            <span className="text-xs text-on-surface-variant block">Staff Added</span>
            <span className="font-serif-display text-2xl font-bold text-on-surface">
              {submission.staff.staffMembers.length}
            </span>
          </div>
          <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/30">
            <span className="text-xs text-on-surface-variant block">Uploaded Files</span>
            <span className="font-serif-display text-2xl font-bold text-secondary">
              {submission.files.length}
            </span>
          </div>
        </div>

        {analysis.openQuestions.length > 0 && (
          <div className="p-4 rounded-xl bg-tertiary-fixed/55 border border-tertiary/30 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-tertiary">
              <AlertTriangle className="w-4 h-4" />
              <span>Items Still Pending or Unverified ({analysis.openQuestions.length})</span>
            </div>
            <ul className="text-xs text-on-tertiary-fixed space-y-1 list-disc pl-5">
              {analysis.openQuestions.slice(0, 10).map((item, i) => (
                <li key={i}>{item}</li>
              ))}
              {analysis.openQuestions.length > 10 && (
                <li>...and {analysis.openQuestions.length - 10} more items in full report.</li>
              )}
            </ul>
          </div>
        )}
      </SectionCard>

      {/* Section-by-Section Readable Review */}
      <SectionCard title="Review Every Section">
        <div className="divide-y divide-outline-variant/25 border border-outline-variant/35 rounded-xl overflow-hidden">
          {ONBOARDING_SECTIONS.filter((s) => s.number <= 11).map((sec) => {
            const st = analysis.sectionStatuses[sec.number];
            let summaryLine = '';
            switch (sec.number) {
              case 1:
                summaryLine = `${submission.business.officialName || 'Name pending'} · Owner: ${
                  submission.business.ownerName || 'Pending'
                } · Hours: ${submission.business.openingTime || '?'}–${
                  submission.business.closingTime || '?'
                }`;
                break;
              case 2:
                summaryLine = `${submission.services.items.length} services listed · ${analysis.unverifiedServiceCount} awaiting confirmation · ${analysis.servicesMissingDuration} missing duration`;
                break;
              case 3:
                summaryLine = `${submission.staff.staffMembers.length} staff profiles entered · Salon count: ${
                  submission.staff.currentStaffCount || 'Pending'
                }`;
                break;
              case 4:
                summaryLine = `Auto staff priority: ${submission.bookingRules.autoStaffPriority.replace(
                  /_/g,
                  ' '
                )} · Approval: ${submission.bookingRules.approvalRequirement.replace(/_/g, ' ')}`;
                break;
              case 5:
                summaryLine = `Home service: ${submission.bridalEvents.homeServiceAvailable.replace(
                  /_/g,
                  ' '
                )} · Bridal notes: ${submission.bridalEvents.bridalPackagesSummary ? 'Entered' : 'Pending'}`;
                break;
              case 6:
                summaryLine = `Gateway: ${
                  submission.payments.preferredGateway || 'Pending'
                } · Collection: ${submission.payments.paymentCollectionMode.replace(/_/g, ' ')}`;
                break;
              case 7:
                summaryLine = `WhatsApp: ${
                  submission.whatsapp.whatsappBusinessNumber || 'Pending'
                } · Language: ${submission.whatsapp.messageLanguagePreference.replace(/_/g, ' ')}`;
                break;
              case 8:
                summaryLine = `${submission.academy.courses.length} courses · Student portal: ${submission.academy.studentPortalPreference.replace(
                  /_/g,
                  ' '
                )}`;
                break;
              case 9:
                summaryLine = `Enabled CRM items: ${
                  Object.values(submission.crm.features).filter(Boolean).length
                } of 12`;
                break;
              case 10:
                summaryLine = `Language priority: ${submission.branding.languagePresentationOrder.replace(
                  /_/g,
                  ' '
                )} · Uploaded files: ${submission.files.length}`;
                break;
              case 11:
                summaryLine = submission.workflow.singleMostImportantProblem
                  ? `Top priority: "${submission.workflow.singleMostImportantProblem.slice(0, 90)}"`
                  : 'Workflow questions still pending';
                break;
            }

            return (
              <div
                key={sec.number}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-container-lowest"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-tertiary tabular-nums">
                      {String(sec.number).padStart(2, '0')}.
                    </span>
                    <span className="font-semibold text-on-surface">
                      {lang === 'ta' ? sec.titleTa : sec.titleEn}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        st === 'complete'
                          ? 'text-secondary font-semibold'
                          : st === 'partial'
                          ? 'text-tertiary font-medium'
                          : 'text-on-surface-variant'
                      }
                    >
                      {st === 'complete' ? 'Ready' : st === 'partial' ? 'In progress' : 'Pending'}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-1 truncate">{summaryLine}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onJumpToSection(sec.number)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-primary text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-center shrink-0 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Section</span>
                </button>
              </div>
            );
          })}
        </div>
      </SectionCard>

      {/* Final Comments, Confirmation & Export */}
      <SectionCard title="Additional Comments & Owner Confirmation">
        <div>
          <label
            htmlFor="clientAdditionalComments"
            className="text-sm font-semibold text-on-surface block mb-1"
          >
            Any additional comments, questions, or special requests?
          </label>
          <textarea
            id="clientAdditionalComments"
            rows={3}
            value={submission.clientAdditionalComments}
            onChange={(e) => onUpdateMeta({ clientAdditionalComments: e.target.value })}
            placeholder="Add any extra notes for our project team..."
            className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-outline-variant/55 text-sm"
          />
        </div>

        <label className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/45 flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={submission.clientConfirmedAccuracy}
            onChange={(e) => onUpdateMeta({ clientConfirmedAccuracy: e.target.checked })}
            className="mt-1 w-4 h-4 accent-primary shrink-0"
          />
          <span className="text-sm text-on-surface leading-relaxed">
            I confirm that the business details entered above are accurate to the best of my
            knowledge, and understand that items marked &ldquo;Pending&rdquo; or &ldquo;Not
            decided yet&rdquo; will be finalized together before launch.
          </span>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadMarkdownReport(submission)}
              className="min-h-[42px] px-4 py-2 rounded-full bg-surface-container-low hover:bg-surface-container border border-outline-variant/50 text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-4 h-4 text-primary" />
              <span>{copy.exportMarkdown}</span>
            </button>
            <button
              type="button"
              onClick={() => downloadJsonReport(submission)}
              className="min-h-[42px] px-4 py-2 rounded-full bg-surface-container-low hover:bg-surface-container border border-outline-variant/50 text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4 text-primary" />
              <span>{copy.exportJson}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[42px] px-4 py-2 rounded-full bg-surface-container-low hover:bg-surface-container border border-outline-variant/50 text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-on-surface-variant" />
              <span>{copy.printSummary}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onSaveDraft}
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-surface-container-low hover:bg-surface-container border border-outline-variant/55 text-sm font-semibold text-on-surface cursor-pointer"
            >
              {copy.saveDraft}
            </button>
            <button
              type="button"
              disabled={!submission.clientConfirmedAccuracy}
              onClick={onSubmitFinal}
              className="min-h-[44px] px-6 py-2.5 rounded-full bg-primary hover:bg-primary-container disabled:opacity-45 disabled:cursor-not-allowed text-on-primary text-sm font-semibold inline-flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{copy.submitNow}</span>
            </button>
          </div>
        </div>
      </SectionCard>
    </div>
  );
};
