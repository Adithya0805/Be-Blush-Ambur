import React from 'react';
import { ArrowRight, CheckCircle2, Clock, ShieldCheck, FileDown } from 'lucide-react';
import type { PortalLanguage, RequirementsSubmission, SubmissionAnalysis } from './types';
import { ONBOARDING_SECTIONS, UI_COPY } from './i18n';
import { isSupabaseConfigured } from './storageAndReport';

interface WelcomeViewProps {
  lang: PortalLanguage;
  submission: RequirementsSubmission;
  analysis: SubmissionAnalysis;
  onStartQuestionnaire: (sectionNumber?: number) => void;
  onOpenInternalReview: () => void;
  onOpenPrototype: () => void;
}

export const WelcomeView: React.FC<WelcomeViewProps> = ({
  lang,
  submission,
  analysis,
  onStartQuestionnaire,
  onOpenInternalReview,
  onOpenPrototype,
}) => {
  const copy = UI_COPY[lang];
  const isLive = isSupabaseConfigured();

  return (
    <div className="w-full max-w-[1200px] mx-auto px-5 lg:px-10 py-10 lg:py-14">
      {/* Honest Demonstration / Storage Notice */}
      <div
        className={`mb-8 p-4 rounded-xl border text-xs sm:text-sm leading-relaxed ${
          isLive
            ? 'bg-secondary-container/40 border-secondary/30 text-on-secondary-fixed'
            : 'bg-tertiary-fixed/65 border-tertiary/35 text-on-tertiary-fixed'
        }`}
      >
        {isLive ? copy.supabaseLiveNotice : copy.demoNotice}
      </div>

      {/* Welcome Hero */}
      <div className="bg-surface-container-lowest rounded-3xl border border-outline-variant/40 p-7 sm:p-10 bridal-hero-wash">
        <p className="text-xs uppercase tracking-[0.16em] text-tertiary font-semibold mb-3">
          {copy.portalBadge} · Ambur, Tamil Nadu
        </p>

        <h1 className="font-serif-display text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.14] font-semibold text-on-surface text-balance max-w-3xl mb-4">
          {copy.welcomeTitle}
        </h1>

        <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed max-w-2xl mb-8">
          {copy.welcomeSubtitle}
        </p>

        <div className="flex flex-wrap items-center gap-3.5 mb-8">
          <button
            type="button"
            onClick={() => onStartQuestionnaire(1)}
            className="min-h-[48px] px-7 py-3 rounded-full bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <span>{copy.startButton}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenInternalReview}
            className="min-h-[48px] px-6 py-3 rounded-full bg-surface-container-lowest border border-outline-variant/60 hover:border-primary text-on-surface text-sm font-semibold transition-colors cursor-pointer"
          >
            {copy.internalReviewLink}
          </button>

          <button
            type="button"
            onClick={onOpenPrototype}
            className="min-h-[44px] px-4 py-2 text-sm font-semibold text-primary hover:underline cursor-pointer"
          >
            {copy.prototypeLink} →
          </button>
        </div>

        {/* Plain-Language Reassurance Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6 border-t border-outline-variant/30 text-xs sm:text-sm text-on-surface-variant">
          <div className="flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <span>
              <strong className="text-on-surface block">Save &amp; Return Anytime</strong>
              Answer one section at a time. Mark anything uncertain as &ldquo;Not decided yet&rdquo;.
            </span>
          </div>
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
            <span>
              <strong className="text-on-surface block">No Sensitive Passwords Asked</strong>
              {copy.noSecretsWarning}
            </span>
          </div>
          <div className="flex items-start gap-2.5">
            <FileDown className="w-4 h-4 text-tertiary shrink-0 mt-0.5" />
            <span>
              <strong className="text-on-surface block">Exportable Business Record</strong>
              Download a clean copy of everything you submit for your own records.
            </span>
          </div>
        </div>
      </div>

      {/* Current Progress Overview & Direct Jump to All 12 Sections */}
      <div className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-3 mb-5">
          <div>
            <h2 className="font-serif-display text-2xl font-semibold text-on-surface">
              {lang === 'ta' ? '12 கேள்விப் பகுதிகள்' : 'All 12 Questionnaire Sections'}
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
              {lang === 'ta'
                ? 'எந்தப் பகுதியையும் தேர்ந்தெடுத்து உடனே நிரப்பலாம்.'
                : 'Jump into any section below, or step through from Section 1 to Section 12.'}
            </p>
          </div>
          <p className="text-sm font-semibold text-primary tabular-nums">
            {copy.progressLabel}: {analysis.completionPercent}% · Status:{' '}
            {submission.status.replace(/_/g, ' ')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ONBOARDING_SECTIONS.map((sec) => {
            const st = analysis.sectionStatuses[sec.number];
            return (
              <button
                key={sec.number}
                type="button"
                onClick={() => onStartQuestionnaire(sec.number)}
                className="text-left p-5 rounded-2xl bg-surface-container-lowest border border-outline-variant/40 hover:border-primary/60 transition-colors flex flex-col justify-between gap-3 cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                    <span className="font-semibold text-tertiary tabular-nums">
                      {String(sec.number).padStart(2, '0')}. {lang === 'ta' ? sec.shortTa : sec.shortEn}
                    </span>
                    <span
                      className={
                        st === 'complete'
                          ? 'text-secondary font-semibold inline-flex items-center gap-1'
                          : st === 'partial'
                          ? 'text-tertiary font-medium'
                          : 'text-on-surface-variant'
                      }
                    >
                      {st === 'complete' && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {st === 'complete' ? 'Ready' : st === 'partial' ? 'In progress' : 'Pending'}
                    </span>
                  </div>
                  <h3 className="font-serif-display text-base font-semibold text-on-surface">
                    {lang === 'ta' ? sec.titleTa : sec.titleEn}
                  </h3>
                  <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                    {lang === 'ta' ? sec.subtitleTa : sec.subtitleEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
