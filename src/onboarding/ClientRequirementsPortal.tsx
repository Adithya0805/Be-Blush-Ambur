import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Save,
  Globe,
  ClipboardList,
  ShieldCheck,
  ExternalLink,
  Home,
} from 'lucide-react';
import type {
  PortalLanguage,
  RequirementsSubmission,
  SubmissionFileRecord,
} from './types';
import { ONBOARDING_SECTIONS, UI_COPY } from './i18n';
import { analyzeSubmission, isSupabaseConfigured } from './storageAndReport';
import { WelcomeView } from './WelcomeView';
import { Section2Services } from './Section2Services';
import { Section3Staff } from './Section3Staff';
import {
  Section1Business,
  Section4BookingRules,
  Section5Bridal,
  Section6Payments,
  Section7WhatsApp,
} from './Sections1To7';
import {
  Section8Academy,
  Section9Crm,
  Section10Branding,
  Section11Workflow,
} from './Sections8To11';
import { Section12Review } from './Section12Review';

interface ClientRequirementsPortalProps {
  lang: PortalLanguage;
  onChangeLang: (lang: PortalLanguage) => void;
  submission: RequirementsSubmission;
  onUpdateSubmission: (next: RequirementsSubmission) => void;
  onSaveDraft: (next?: RequirementsSubmission) => void;
  onOpenInternalReview: () => void;
  onOpenPrototype: () => void;
}

export const ClientRequirementsPortal: React.FC<ClientRequirementsPortalProps> = ({
  lang,
  onChangeLang,
  submission,
  onUpdateSubmission,
  onSaveDraft,
  onOpenInternalReview,
  onOpenPrototype,
}) => {
  const [viewMode, setViewMode] = useState<'welcome' | 'wizard'>('welcome');
  const [activeSection, setActiveSection] = useState<number>(1);
  const [savedNotice, setSavedNotice] = useState<string>('');
  const [justSubmitted, setJustSubmitted] = useState<boolean>(false);

  const copy = UI_COPY[lang];
  const analysis = useMemo(() => analyzeSubmission(submission), [submission]);
  const currentMeta =
    ONBOARDING_SECTIONS.find((s) => s.number === activeSection) || ONBOARDING_SECTIONS[0];

  const triggerSaveFeedback = (nextSub?: RequirementsSubmission) => {
    onSaveDraft(nextSub);
    const timeLabel = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setSavedNotice(`${copy.draftSaved} · ${timeLabel}`);
    window.setTimeout(() => setSavedNotice(''), 4000);
  };

  const handleStartOrJump = (sectionNumber = 1) => {
    setActiveSection(sectionNumber);
    setViewMode('wizard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoToSection = (sectionNumber: number) => {
    const nextStatus =
      submission.status === 'not_started' ? 'in_progress' : submission.status;
    const stamped =
      nextStatus !== submission.status
        ? { ...submission, status: nextStatus }
        : submission;
    onSaveDraft(stamped);
    setActiveSection(sectionNumber);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddFile = (record: SubmissionFileRecord) => {
    const next: RequirementsSubmission = {
      ...submission,
      status: submission.status === 'not_started' ? 'in_progress' : submission.status,
      files: [...submission.files, record],
    };
    onUpdateSubmission(next);
    triggerSaveFeedback(next);
  };

  const handleRemoveFile = (fileId: string) => {
    const next: RequirementsSubmission = {
      ...submission,
      files: submission.files.filter((f) => f.id !== fileId),
    };
    onUpdateSubmission(next);
    triggerSaveFeedback(next);
  };

  const handleFieldPatch = (patch: Partial<RequirementsSubmission>) => {
    const nextStatus =
      submission.status === 'not_started' ? 'in_progress' : submission.status;
    onUpdateSubmission({
      ...submission,
      status: nextStatus,
      ...patch,
    });
  };

  const handleSubmitFinal = () => {
    if (!submission.clientConfirmedAccuracy) return;
    const submitted: RequirementsSubmission = {
      ...submission,
      status: 'submitted',
      submittedAt: new Date().toISOString(),
    };
    onUpdateSubmission(submitted);
    onSaveDraft(submitted);
    setJustSubmitted(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isLive = isSupabaseConfigured();

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Phase 1 Top Navigation Bar */}
      <header className="sticky top-0 z-40 h-16 bg-surface/95 backdrop-blur-md border-b border-outline-variant/40 print:hidden">
        <div className="max-w-[1280px] mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-3">
          {/* Brand */}
          <button
            type="button"
            onClick={() => {
              setViewMode('welcome');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 text-left shrink-0 cursor-pointer"
          >
            <span className="font-serif-display text-lg sm:text-xl font-bold tracking-tight text-primary">
              BE BLUSH
            </span>
            <span className="hidden md:inline text-xs text-on-surface-variant border-l border-outline-variant/60 pl-2.5">
              {lang === 'ta' ? 'நிலை 1 · தகவல் சேகரிப்பு' : 'Phase 1 · Requirements Portal'}
            </span>
          </button>

          {/* Navigation Links */}
          <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setViewMode('welcome')}
              className={`min-h-[38px] px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                viewMode === 'welcome'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>{lang === 'ta' ? 'முகப்பு' : 'Welcome'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleStartOrJump(activeSection)}
              className={`min-h-[38px] px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                viewMode === 'wizard'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>{copy.clientPortalLink}</span>
            </button>

            <button
              type="button"
              onClick={onOpenInternalReview}
              className="min-h-[38px] px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{copy.internalReviewLink}</span>
              <span className="sm:hidden">Review</span>
            </button>

            <button
              type="button"
              onClick={onOpenPrototype}
              className="min-h-[38px] px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium text-on-surface-variant hover:text-primary hover:bg-surface-container-low hidden lg:inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{copy.prototypeLink}</span>
            </button>
          </nav>

          {/* Language Toggle */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Globe className="w-3.5 h-3.5 text-on-surface-variant hidden sm:inline" />
            <div className="inline-flex rounded-full border border-outline-variant/60 bg-surface-container-lowest p-0.5">
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  lang === 'en'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('ta')}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  lang === 'ta'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                தமிழ்
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full">
        {viewMode === 'welcome' ? (
          <WelcomeView
            lang={lang}
            submission={submission}
            analysis={analysis}
            onStartQuestionnaire={handleStartOrJump}
            onOpenInternalReview={onOpenInternalReview}
            onOpenPrototype={onOpenPrototype}
          />
        ) : (
          <div className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
            {/* Compact Mode Banner */}
            {!isLive && (
              <div className="mb-5 px-4 py-2.5 rounded-xl bg-tertiary-fixed/55 border border-tertiary/30 text-xs text-on-tertiary-fixed flex flex-wrap items-center justify-between gap-2 print:hidden">
                <span>{copy.demoNotice}</span>
              </div>
            )}

            {/* Progress Bar + Section Stepper */}
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-4 sm:p-5 mb-6 print:hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-tertiary font-semibold tabular-nums">
                    {copy.sectionOf} {activeSection} {copy.of} 12
                  </p>
                  <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                    {copy.progressLabel}: <strong className="text-primary">{analysis.completionPercent}%</strong>
                    {' · '}
                    {analysis.pendingQuestionCount} pending
                    {' · '}
                    {submission.files.length} files uploaded
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {savedNotice && (
                    <span className="text-xs font-medium text-secondary inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {savedNotice}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => triggerSaveFeedback()}
                    className="min-h-[40px] px-4 py-2 rounded-full border border-outline-variant/60 bg-surface-container-lowest hover:border-primary text-xs sm:text-sm font-semibold text-on-surface inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5 text-primary" />
                    <span>{copy.saveDraft}</span>
                  </button>
                </div>
              </div>

              {/* Overall Progress Bar */}
              <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden mb-4">
                <div
                  className="h-full bg-primary transition-all duration-300"
                  style={{ width: `${Math.max(4, analysis.completionPercent)}%` }}
                />
              </div>

              {/* Horizontal Scrollable 12-Section Stepper */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {ONBOARDING_SECTIONS.map((sec) => {
                  const isActive = sec.number === activeSection;
                  const st = analysis.sectionStatuses[sec.number];
                  return (
                    <button
                      key={sec.number}
                      type="button"
                      onClick={() => handleGoToSection(sec.number)}
                      className={`shrink-0 min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-primary text-on-primary border-primary'
                          : st === 'complete'
                          ? 'bg-secondary-container/35 text-on-secondary-fixed border-secondary/35 hover:border-secondary'
                          : st === 'partial'
                          ? 'bg-tertiary-fixed/40 text-on-tertiary-fixed border-tertiary/30 hover:border-tertiary'
                          : 'bg-surface-container-low text-on-surface-variant border-outline-variant/40 hover:border-primary/50'
                      }`}
                    >
                      <span className="tabular-nums font-semibold">
                        {String(sec.number).padStart(2, '0')}
                      </span>
                      <span>{lang === 'ta' ? sec.shortTa : sec.shortEn}</span>
                      {!isActive && st === 'complete' && (
                        <CheckCircle2 className="w-3 h-3 text-secondary" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Section Title Header */}
            <div className="mb-6">
              <h1 className="font-serif-display text-2xl sm:text-3xl font-semibold text-on-surface">
                {String(currentMeta.number).padStart(2, '0')}.{' '}
                {lang === 'ta' ? currentMeta.titleTa : currentMeta.titleEn}
              </h1>
              <p className="text-sm text-on-surface-variant mt-1.5 max-w-3xl leading-relaxed">
                {lang === 'ta' ? currentMeta.subtitleTa : currentMeta.subtitleEn}
              </p>
            </div>

            {/* Section Body (1 Section at a Time) */}
            <div>
              {activeSection === 1 && (
                <Section1Business
                  lang={lang}
                  data={submission.business}
                  files={submission.files}
                  onChange={(business) => handleFieldPatch({ business })}
                  onAddFile={handleAddFile}
                  onRemoveFile={handleRemoveFile}
                />
              )}

              {activeSection === 2 && (
                <Section2Services
                  lang={lang}
                  submission={submission}
                  data={submission.services}
                  files={submission.files}
                  onChange={(services) => handleFieldPatch({ services })}
                  onAddFile={handleAddFile}
                  onRemoveFile={handleRemoveFile}
                />
              )}

              {activeSection === 3 && (
                <Section3Staff
                  lang={lang}
                  data={submission.staff}
                  files={submission.files}
                  onChange={(staff) => handleFieldPatch({ staff })}
                  onAddFile={handleAddFile}
                  onRemoveFile={handleRemoveFile}
                />
              )}

              {activeSection === 4 && (
                <Section4BookingRules
                  lang={lang}
                  data={submission.bookingRules}
                  onChange={(bookingRules) => handleFieldPatch({ bookingRules })}
                />
              )}

              {activeSection === 5 && (
                <Section5Bridal
                  lang={lang}
                  data={submission.bridalEvents}
                  files={submission.files}
                  onChange={(bridalEvents) => handleFieldPatch({ bridalEvents })}
                  onAddFile={handleAddFile}
                  onRemoveFile={handleRemoveFile}
                />
              )}

              {activeSection === 6 && (
                <Section6Payments
                  lang={lang}
                  data={submission.payments}
                  onChange={(payments) => handleFieldPatch({ payments })}
                />
              )}

              {activeSection === 7 && (
                <Section7WhatsApp
                  lang={lang}
                  data={submission.whatsapp}
                  onChange={(whatsapp) => handleFieldPatch({ whatsapp })}
                />
              )}

              {activeSection === 8 && (
                <Section8Academy
                  lang={lang}
                  data={submission.academy}
                  onChange={(academy) => handleFieldPatch({ academy })}
                />
              )}

              {activeSection === 9 && (
                <Section9Crm
                  lang={lang}
                  data={submission.crm}
                  onChange={(crm) => handleFieldPatch({ crm })}
                />
              )}

              {activeSection === 10 && (
                <Section10Branding
                  lang={lang}
                  data={submission.branding}
                  files={submission.files}
                  onChange={(branding) => handleFieldPatch({ branding })}
                  onAddFile={handleAddFile}
                  onRemoveFile={handleRemoveFile}
                />
              )}

              {activeSection === 11 && (
                <Section11Workflow
                  lang={lang}
                  data={submission.workflow}
                  onChange={(workflow) => handleFieldPatch({ workflow })}
                />
              )}

              {activeSection === 12 && (
                <Section12Review
                  lang={lang}
                  submission={submission}
                  analysis={analysis}
                  onJumpToSection={handleGoToSection}
                  onUpdateMeta={(patch) => handleFieldPatch(patch)}
                  onSaveDraft={() => triggerSaveFeedback()}
                  onSubmitFinal={handleSubmitFinal}
                  justSubmitted={justSubmitted}
                />
              )}
            </div>

            {/* Bottom Wizard Navigation */}
            <div className="mt-8 pt-6 border-t border-outline-variant/40 flex flex-wrap items-center justify-between gap-3 print:hidden">
              <button
                type="button"
                onClick={() =>
                  activeSection > 1
                    ? handleGoToSection(activeSection - 1)
                    : setViewMode('welcome')
                }
                className="min-h-[46px] px-5 py-2.5 rounded-full border border-outline-variant/60 bg-surface-container-lowest hover:border-primary text-sm font-semibold text-on-surface inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{activeSection > 1 ? copy.back : lang === 'ta' ? 'முகப்பு' : 'Back to Welcome'}</span>
              </button>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => triggerSaveFeedback()}
                  className="min-h-[46px] px-5 py-2.5 rounded-full border border-outline-variant/60 bg-surface-container-lowest hover:border-primary text-sm font-semibold text-on-surface inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4 text-primary" />
                  <span>{copy.saveDraft}</span>
                </button>

                {activeSection < 12 && (
                  <button
                    type="button"
                    onClick={() => handleGoToSection(activeSection + 1)}
                    className="min-h-[46px] px-6 py-2.5 rounded-full bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
                  >
                    <span>{copy.next}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Subtle Footer */}
      <footer className="border-t border-outline-variant/30 py-6 mt-10 print:hidden">
        <div className="max-w-[1200px] mx-auto px-5 lg:px-10 flex flex-wrap items-center justify-between gap-3 text-xs text-on-surface-variant">
          <p>
            BE BLUSH Beauty Salon &amp; Academy · Ambur, Tamil Nadu · Phase 1 Client Discovery Portal
          </p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onOpenInternalReview}
              className="hover:text-primary font-medium cursor-pointer"
            >
              {copy.internalReviewLink}
            </button>
            <button
              type="button"
              onClick={onOpenPrototype}
              className="hover:text-primary font-medium cursor-pointer"
            >
              {copy.prototypeLink}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
