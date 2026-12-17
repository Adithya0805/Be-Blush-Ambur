import React, { useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  ShieldCheck,
  LogOut,
  Download,
  FileText,
  Table2,
  MessageSquarePlus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Lock,
  Sparkles,
} from 'lucide-react';
import { getSupabaseClient } from '../lib/supabaseClient';
import type {
  InternalReviewComment,
  PortalLanguage,
  RequirementsSubmission,
  ReviewStatus,
} from './types';
import { ONBOARDING_SECTIONS, UI_COPY } from './i18n';
import {
  analyzeSubmission,
  downloadJsonReport,
  downloadMarkdownReport,
  downloadServicesCsv,
  isSupabaseConfigured,
} from './storageAndReport';
import { createBeBlushDraftSubmission } from './initialData';
import { SupabaseDiagnosticCard } from './SupabaseDiagnosticCard';
import { BrandLogo } from '../components/BrandLogo';
import { LanguageSwitcher } from '../components/LanguageSwitcher';

interface AdminReviewPortalProps {
  lang: PortalLanguage;
  onChangeLang: (lang: PortalLanguage) => void;
  submissions: RequirementsSubmission[];
  onSaveSubmission: (next: RequirementsSubmission) => void;
  onAddDemoSample: (sample: RequirementsSubmission) => void;
  onOpenClientPortal: () => void;
  onOpenPrototype: () => void;
}

const STATUS_OPTIONS: Array<{ value: ReviewStatus; label: string }> = [
  { value: 'not_started', label: 'Not Started' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'clarification_required', label: 'Clarification Required' },
  { value: 'approved', label: 'Approved' },
];

function createLabeledDemoSample(): RequirementsSubmission {
  const base = createBeBlushDraftSubmission();
  const now = new Date().toISOString();
  return {
    ...base,
    id: 'demo-sample-velvet-rose',
    tenantSlug: 'demo-sample-salon',
    tenantName: 'Sample Salon (Demonstration Only)',
    isDemoSample: true,
    status: 'under_review',
    submittedAt: now,
    updatedAt: now,
    clientConfirmedAccuracy: true,
    clientAdditionalComments:
      'Demonstration sample record created to test the internal team review workflow.',
    business: {
      ...base.business,
      officialName: 'Sample Salon & Academy (Demo Record)',
      publicDisplayName: 'Sample Salon Demo',
      ownerName: 'Demo Owner',
      phone: '+91 90000 00000',
      whatsappNumber: '+91 90000 00000',
      email: 'demo@example.com',
      fullAddress: '12 Main Road (Demonstration Address)',
      openingTime: '09:30 AM',
      closingTime: '08:30 PM',
      branchCount: '1',
      yearsInBusiness: '8',
      businessIntroduction: 'Sample introduction text used for testing Phase 1 review exports.',
    },
    staff: {
      ...base.staff,
      currentStaffCount: '4',
      oneStaffMultipleServices: 'yes',
      multipleStaffOneCustomer: 'yes',
      staffMembers: [
        {
          id: 'demo-staff-1',
          fullName: 'Demo Senior Stylist',
          contactNumber: '+91 90000 00001',
          jobRole: 'Senior Bridal & Hair Artist',
          skillsAndQualifications: 'Bridal Makeup, Saree Draping, Keratin',
          servicesPerformed: 'Makeup & Draping, Hair Services',
          workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          startTime: '09:30 AM',
          endTime: '08:00 PM',
          breakPeriods: '1:30 PM – 2:15 PM',
          weeklyHoliday: 'Tuesday',
          leaveManagementNotes: 'Informed 3 days in advance',
          joiningDate: '2022-04-01',
          active: true,
          payModelPreference: 'salary_plus_commission',
          photoFileName: '',
        },
      ],
    },
    bookingRules: {
      ...base.bookingRules,
      bookingOpenTime: '09:30 AM',
      bookingCloseTime: '08:00 PM',
      cancellationDeadline: '24 hours prior',
      reschedulingDeadline: '6 hours prior',
      autoStaffPriority: 'first_available_qualified',
      approvalRequirement: 'owner_approval_bridal_only',
    },
    internalComments: [
      {
        id: 'demo-note-1',
        author: 'Business Analyst (Demo)',
        sectionKey: 'services',
        note: 'Sample internal review note: confirm bridal travel fee per km before Phase 2.',
        createdAt: now,
      },
    ],
  };
}

export const AdminReviewPortal: React.FC<AdminReviewPortalProps> = ({
  lang,
  onChangeLang,
  submissions,
  onSaveSubmission,
  onAddDemoSample,
  onOpenClientPortal,
  onOpenPrototype,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [demoUnlocked, setDemoUnlocked] = useState(false);

  const [selectedId, setSelectedId] = useState<string>(submissions[0]?.id || '');
  const [auditTab, setAuditTab] = useState<'overview' | 'answers' | 'notes'>('overview');
  const [newNoteSection, setNewNoteSection] = useState<string>('services');
  const [newNoteText, setNewNoteText] = useState<string>('');

  const copy = UI_COPY[lang];
  const isLiveSupabase = isSupabaseConfigured();

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setUser(data.session?.user ?? null);
      setAuthReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthReady(true);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!submissions.some((s) => s.id === selectedId) && submissions[0]) {
      setSelectedId(submissions[0].id);
    }
  }, [submissions, selectedId]);

  const isAuthorizedAdmin =
    Boolean(user?.email) || (!isLiveSupabase && demoUnlocked);

  const activeSubmission =
    submissions.find((s) => s.id === selectedId) || submissions[0] || null;

  const analysis = useMemo(
    () => (activeSubmission ? analyzeSubmission(activeSubmission) : null),
    [activeSubmission]
  );

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthError('Supabase is not configured. Use Demonstration Reviewer Preview below.');
      return;
    }
    setLoginBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      if (error) {
        setAuthError(error.message);
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to sign in right now. Please try again.'
      );
    } finally {
      setLoginBusy(false);
    }
  };

  const handleStatusChange = (status: ReviewStatus) => {
    if (!activeSubmission) return;
    const reviewerEmail = user?.email || 'Internal Team (Demo Reviewer)';
    const next: RequirementsSubmission = {
      ...activeSubmission,
      status,
      approvedBy: status === 'approved' ? reviewerEmail : activeSubmission.approvedBy,
      approvedAt: status === 'approved' ? new Date().toISOString() : activeSubmission.approvedAt,
    };
    onSaveSubmission(next);
  };

  const handleAddInternalNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubmission || !newNoteText.trim()) return;
    const note: InternalReviewComment = {
      id: `note-${Date.now()}`,
      author: user?.email || 'Internal Reviewer (Demo)',
      sectionKey: newNoteSection,
      note: newNoteText.trim(),
      createdAt: new Date().toISOString(),
    };
    onSaveSubmission({
      ...activeSubmission,
      internalComments: [note, ...activeSubmission.internalComments],
    });
    setNewNoteText('');
  };

  const handleDeleteNote = (noteId: string) => {
    if (!activeSubmission) return;
    onSaveSubmission({
      ...activeSubmission,
      internalComments: activeSubmission.internalComments.filter((n) => n.id !== noteId),
    });
  };

  const hasDemoSample = submissions.some((s) => s.isDemoSample);

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Top Bar — Luxury Emerald & Official BE BLUSH Logo */}
      <header className="sticky top-0 z-40 h-16 md:h-[72px] bg-[#003b35] text-[#f8f5ec] border-b border-[#d6ad45]/25 shadow-sm">
        <div className="max-w-[1280px] mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onOpenPrototype}
            className="flex items-center gap-3 shrink-0 cursor-pointer text-left"
          >
            <BrandLogo variant="compact" />
            <span className="hidden md:inline text-xs text-[#f8f5ec]/80 border-l border-[#d6ad45]/35 pl-3">
              Internal Requirements Review Desk
            </span>
          </button>

          <nav className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={onOpenClientPortal}
              className="min-h-[38px] px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium text-[#f8f5ec]/85 hover:text-white hover:bg-white/10 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <ClipboardList className="w-3.5 h-3.5 text-[#d6ad45]" />
              <span>{copy.clientPortalLink}</span>
            </button>

            <button
              type="button"
              className="min-h-[38px] px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold bg-[#d6ad45] text-[#003b35] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{copy.internalReviewLink}</span>
            </button>

            <button
              type="button"
              onClick={onOpenPrototype}
              className="min-h-[38px] px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium text-[#f8f5ec]/85 hover:text-[#d6ad45] hover:bg-white/10 hidden lg:inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#d6ad45]" />
              <span>{lang === 'ta' ? 'பொது இணையதளம்' : 'Public Website'}</span>
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageSwitcher lang={lang} onChange={onChangeLang} tone="emerald" />

            {(user || demoUnlocked) && (
              <button
                type="button"
                onClick={() => {
                  setDemoUnlocked(false);
                  const supabase = getSupabaseClient();
                  if (user && supabase) void supabase.auth.signOut();
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-full border border-[#f8f5ec]/25 text-xs font-semibold text-[#f8f5ec] hover:border-[#d6ad45] hover:text-[#d6ad45] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-8">
        {!authReady ? (
          <div className="py-20 text-center text-sm text-on-surface-variant">
            Checking reviewer authentication...
          </div>
        ) : !isAuthorizedAdmin ? (
          /* Internal Review Authentication Gate */
          <div className="max-w-lg mx-auto my-8 bg-surface-container-lowest rounded-3xl border border-outline-variant/45 p-7 sm:p-9">
            <div className="flex items-center gap-2.5 text-primary mb-3">
              <Lock className="w-5 h-5" />
              <span className="text-xs uppercase tracking-[0.14em] font-semibold">
                Internal Team Access Only
              </span>
            </div>
            <h1 className="font-serif-display text-2xl sm:text-3xl font-semibold text-on-surface mb-3">
              Requirements Review Desk
            </h1>
            <p className="text-sm text-on-surface-variant leading-relaxed mb-6">
              This internal review workspace is restricted to project administrators and business
              analysts. Internal notes entered here are strictly hidden from salon owners and client
              exports.
            </p>

            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-error/10 border border-error/30 text-xs text-error">
                {authError}
              </div>
            )}

            <div className="space-y-3">
              <form onSubmit={handleEmailSignIn} className="space-y-3">
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Reviewer email"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-outline-variant/60 bg-surface text-sm text-on-surface"
                />
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-outline-variant/60 bg-surface text-sm text-on-surface"
                />
                <button
                  type="submit"
                  disabled={loginBusy}
                  className="w-full min-h-[48px] px-6 py-3 rounded-full bg-primary hover:bg-primary-container disabled:opacity-60 text-on-primary text-sm font-semibold transition-colors cursor-pointer"
                >
                  {loginBusy ? 'Signing in…' : 'Sign In with Supabase Reviewer Account'}
                </button>
              </form>

              {!isLiveSupabase && (
                <div className="pt-4 border-t border-outline-variant/30">
                  <p className="text-xs text-on-surface-variant mb-2.5 leading-relaxed">
                    <strong>Demonstration Mode:</strong> Supabase Auth is not yet configured in
                    environment variables. You can preview the internal review desk locally below.
                    Before client launch, enforce Supabase Auth +{' '}
                    <code className="text-[11px]">tenant_memberships</code> RLS.
                  </p>
                  <button
                    type="button"
                    onClick={() => setDemoUnlocked(true)}
                    className="w-full min-h-[44px] px-5 py-2.5 rounded-full border border-tertiary/50 bg-tertiary-fixed/40 hover:bg-tertiary-fixed/70 text-on-tertiary-fixed text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Enter Demonstration Reviewer Preview (Local Only)
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Authorized Internal Review Dashboard */
          <div className="space-y-6">
            {/* Mode & Reviewer Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-tertiary font-semibold">
                  Internal BA &amp; Engineering Review ·{' '}
                  {user?.email ? `Signed in as ${user.email}` : 'Demonstration Reviewer Preview'}
                </p>
                <h1 className="font-serif-display text-2xl sm:text-3xl font-semibold text-on-surface mt-1">
                  Client Requirements Submissions
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {!hasDemoSample && (
                  <button
                    type="button"
                    onClick={() => {
                      const sample = createLabeledDemoSample();
                      onAddDemoSample(sample);
                      setSelectedId(sample.id);
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-full border border-outline-variant/60 bg-surface-container-lowest hover:border-tertiary text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-tertiary" />
                    <span>Load Sample Demo Submission</span>
                  </button>
                )}
              </div>
            </div>

            {!isLiveSupabase && (
              <div className="p-3.5 rounded-xl bg-tertiary-fixed/60 border border-tertiary/30 text-xs text-on-tertiary-fixed">
                <strong>Local Demonstration Storage Active:</strong> Submissions shown here are
                stored in this browser&apos;s local storage until{' '}
                <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> are
                configured and <code>supabase/migrations/001_phase1_requirements.sql</code> is
                applied.
              </div>
            )}

            {/* Live Supabase Connection & Test Record Diagnostic */}
            <SupabaseDiagnosticCard />

            {/* Layout: Left Submissions List + Right Detailed Review */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Submissions Sidebar */}
              <div className="lg:col-span-4 space-y-3">
                <h2 className="text-xs uppercase tracking-[0.14em] font-semibold text-on-surface-variant px-1">
                  All Submissions ({submissions.length})
                </h2>

                {submissions.map((sub) => {
                  const subAnalysis = analyzeSubmission(sub);
                  const active = sub.id === activeSubmission?.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setSelectedId(sub.id)}
                      className={`w-full text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-surface-container-lowest border-primary shadow-sm'
                          : 'bg-surface-container-low/60 border-outline-variant/40 hover:border-primary/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <p className="font-serif-display text-base font-semibold text-on-surface">
                          {sub.business.officialName || sub.tenantName}
                        </p>
                        <span className="text-xs font-semibold text-primary tabular-nums">
                          {subAnalysis.completionPercent}%
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant">
                        Status:{' '}
                        <strong className="text-on-surface uppercase">
                          {sub.status.replace(/_/g, ' ')}
                        </strong>
                        {sub.isDemoSample ? ' · Demo Sample' : ' · Pilot Client'}
                      </p>
                      <p className="text-[11px] text-on-surface-variant mt-1.5 tabular-nums">
                        Updated: {new Date(sub.updatedAt).toLocaleString('en-IN')}
                      </p>
                      <p className="text-[11px] text-on-surface-variant mt-0.5 tabular-nums">
                        {subAnalysis.pendingQuestionCount} pending ·{' '}
                        {subAnalysis.unverifiedServiceCount} unverified services ·{' '}
                        {sub.internalComments.length} internal notes
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Active Submission Review Panel */}
              {activeSubmission && analysis && (
                <div className="lg:col-span-8 space-y-6">
                  {/* Status, Approval & Export Bar */}
                  <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-outline-variant/30">
                      <div>
                        <p className="text-xs uppercase tracking-[0.14em] text-tertiary font-semibold">
                          Tenant: {activeSubmission.tenantSlug}
                          {activeSubmission.isDemoSample ? ' · DEMONSTRATION SAMPLE' : ''}
                        </p>
                        <h2 className="font-serif-display text-2xl font-semibold text-on-surface mt-0.5">
                          {activeSubmission.business.officialName || activeSubmission.tenantName}
                        </h2>
                        <p className="text-xs text-on-surface-variant mt-1 tabular-nums">
                          Submitted:{' '}
                          {activeSubmission.submittedAt
                            ? new Date(activeSubmission.submittedAt).toLocaleString('en-IN')
                            : 'Not yet submitted'}
                          {' · '}
                          Owner accuracy confirmed:{' '}
                          <strong>{activeSubmission.clientConfirmedAccuracy ? 'Yes' : 'No'}</strong>
                        </p>
                        {activeSubmission.approvedAt && (
                          <p className="text-xs text-secondary font-medium mt-1">
                            Approved by {activeSubmission.approvedBy} on{' '}
                            {new Date(activeSubmission.approvedAt).toLocaleString('en-IN')}
                          </p>
                        )}
                      </div>

                      <div className="min-w-[210px]">
                        <label
                          htmlFor="review-status-select"
                          className="block text-[11px] uppercase tracking-[0.12em] font-semibold text-on-surface-variant mb-1"
                        >
                          Review Status
                        </label>
                        <select
                          id="review-status-select"
                          value={activeSubmission.status}
                          onChange={(e) => handleStatusChange(e.target.value as ReviewStatus)}
                          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-outline-variant/60 bg-surface-container-lowest text-sm font-semibold text-on-surface"
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* KPI Metrics Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5">
                      <div className="p-3.5 rounded-xl bg-surface-container-low">
                        <p className="text-[11px] text-on-surface-variant">Completion</p>
                        <p className="font-serif-display text-2xl font-semibold text-primary tabular-nums mt-0.5">
                          {analysis.completionPercent}%
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-surface-container-low">
                        <p className="text-[11px] text-on-surface-variant">Pending Answers</p>
                        <p className="font-serif-display text-2xl font-semibold text-on-surface tabular-nums mt-0.5">
                          {analysis.pendingQuestionCount}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-surface-container-low">
                        <p className="text-[11px] text-on-surface-variant">Unverified Services</p>
                        <p className="font-serif-display text-2xl font-semibold text-tertiary tabular-nums mt-0.5">
                          {analysis.unverifiedServiceCount}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-surface-container-low">
                        <p className="text-[11px] text-on-surface-variant">Missing Photo Sets</p>
                        <p className="font-serif-display text-2xl font-semibold text-on-surface tabular-nums mt-0.5">
                          {analysis.missingFiles.length}
                        </p>
                      </div>
                    </div>

                    {/* Export Buttons */}
                    <div className="flex flex-wrap items-center gap-2.5 pt-5 mt-5 border-t border-outline-variant/30">
                      <button
                        type="button"
                        onClick={() => downloadJsonReport(activeSubmission)}
                        className="min-h-[40px] px-4 py-2 rounded-full border border-outline-variant/60 hover:border-primary text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-primary" />
                        <span>Export JSON Report</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadMarkdownReport(activeSubmission)}
                        className="min-h-[40px] px-4 py-2 rounded-full border border-outline-variant/60 hover:border-primary text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-primary" />
                        <span>Export Readable Report (.md)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadServicesCsv(activeSubmission)}
                        className="min-h-[40px] px-4 py-2 rounded-full border border-outline-variant/60 hover:border-primary text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Table2 className="w-3.5 h-3.5 text-primary" />
                        <span>Export Services CSV</span>
                      </button>
                    </div>
                  </div>

                  {/* Sub-Navigation Tabs */}
                  <div className="flex items-center gap-2 border-b border-outline-variant/40 pb-2">
                    {[
                      { id: 'overview', label: 'Gap & Readiness Audit' },
                      { id: 'answers', label: 'Submitted Data Summary' },
                      {
                        id: 'notes',
                        label: `Internal Team Notes (${activeSubmission.internalComments.length})`,
                      },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setAuditTab(t.id as typeof auditTab)}
                        className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                          auditTab === t.id
                            ? 'bg-primary text-on-primary'
                            : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {/* TAB 1: GAP & READINESS AUDIT */}
                  {auditTab === 'overview' && (
                    <div className="space-y-4">
                      {/* Risk Checklist */}
                      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-5 space-y-3">
                        <h3 className="font-serif-display text-lg font-semibold text-on-surface">
                          Phase 2 Readiness Checklist
                        </h3>
                        <ul className="space-y-2 text-xs sm:text-sm">
                          <li className="flex items-start gap-2">
                            {analysis.unverifiedServiceCount === 0 ? (
                              <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                            ) : (
                              <AlertTriangle className="w-4 h-4 text-tertiary shrink-0 mt-0.5" />
                            )}
                            <span>
                              <strong>Service Prices &amp; Durations:</strong>{' '}
                              {analysis.unverifiedServiceCount} unverified prototype services ·{' '}
                              {analysis.servicesMissingDuration} missing durations ·{' '}
                              {analysis.servicesMissingTamil} missing Tamil names.
                            </span>
                          </li>
                          <li className="flex items-start gap-2">
                            {!analysis.missingStaffInfo ? (
                              <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                            ) : (
                              <AlertTriangle className="w-4 h-4 text-tertiary shrink-0 mt-0.5" />
                            )}
                            <span>
                              <strong>Staff Profiles:</strong>{' '}
                              {activeSubmission.staff.staffMembers.length} staff profiles entered
                              (reported headcount:{' '}
                              {activeSubmission.staff.currentStaffCount || 'Not entered'}).
                            </span>
                          </li>
                          <li className="flex items-start gap-2">
                            {!analysis.missingAcademyVerification ? (
                              <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                            ) : (
                              <AlertTriangle className="w-4 h-4 text-tertiary shrink-0 mt-0.5" />
                            )}
                            <span>
                              <strong>Academy Courses:</strong>{' '}
                              {activeSubmission.academy.courses.length} courses listed · Prototype
                              verification: {activeSubmission.academy.prototypeCoursesVerified}.
                            </span>
                          </li>
                          <li className="flex items-start gap-2">
                            {analysis.missingFiles.length === 0 ? (
                              <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                            ) : (
                              <AlertTriangle className="w-4 h-4 text-tertiary shrink-0 mt-0.5" />
                            )}
                            <span>
                              <strong>Brand &amp; Salon Photos:</strong>{' '}
                              {activeSubmission.files.length} uploaded · Missing:{' '}
                              {analysis.missingFiles.join(', ') || 'None'}.
                            </span>
                          </li>
                        </ul>
                      </div>

                      {/* Client Additional Comments */}
                      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-5">
                        <h3 className="font-serif-display text-lg font-semibold text-on-surface mb-2">
                          Client Additional Comments
                        </h3>
                        <p className="text-sm text-on-surface-variant whitespace-pre-wrap">
                          {activeSubmission.clientAdditionalComments ||
                            'No additional client comments entered yet.'}
                        </p>
                      </div>

                      {/* Open Questions List */}
                      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-5">
                        <h3 className="font-serif-display text-lg font-semibold text-on-surface mb-3">
                          Open Questions &amp; Follow-Up Items ({analysis.openQuestions.length})
                        </h3>
                        {analysis.openQuestions.length === 0 ? (
                          <p className="text-sm text-secondary font-medium">
                            All core requirement questions have been answered.
                          </p>
                        ) : (
                          <ul className="space-y-1.5 text-xs sm:text-sm text-on-surface-variant list-disc pl-5">
                            {analysis.openQuestions.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 2: SUBMITTED DATA SUMMARY */}
                  {auditTab === 'answers' && (
                    <div className="space-y-4">
                      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-5 space-y-4 text-xs sm:text-sm">
                        <div>
                          <h3 className="font-serif-display text-base font-semibold text-on-surface mb-1">
                            1. Business Profile
                          </h3>
                          <p className="text-on-surface-variant">
                            Owner: {activeSubmission.business.ownerName || 'Pending'} · Phone:{' '}
                            {activeSubmission.business.phone || 'Pending'} · WhatsApp:{' '}
                            {activeSubmission.business.whatsappNumber || 'Pending'} · Hours:{' '}
                            {activeSubmission.business.openingTime || '?'} –{' '}
                            {activeSubmission.business.closingTime || '?'}
                          </p>
                          <p className="text-on-surface-variant mt-0.5">
                            Address: {activeSubmission.business.fullAddress || 'Pending'},{' '}
                            {activeSubmission.business.city}, {activeSubmission.business.district},{' '}
                            {activeSubmission.business.state} {activeSubmission.business.pinCode}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-outline-variant/30">
                          <h3 className="font-serif-display text-base font-semibold text-on-surface mb-1">
                            4 &amp; 5. Booking Rules &amp; Bridal
                          </h3>
                          <p className="text-on-surface-variant">
                            Auto-assign priority: {activeSubmission.bookingRules.autoStaffPriority}{' '}
                            · Approval: {activeSubmission.bookingRules.approvalRequirement} · Home
                            bridal service: {activeSubmission.bridalEvents.homeServiceAvailable}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-outline-variant/30">
                          <h3 className="font-serif-display text-base font-semibold text-on-surface mb-1">
                            6 &amp; 7. Payments &amp; WhatsApp
                          </h3>
                          <p className="text-on-surface-variant">
                            Gateway: {activeSubmission.payments.preferredGateway || 'Pending'} ·
                            Collection: {activeSubmission.payments.paymentCollectionMode} · WhatsApp
                            Type: {activeSubmission.whatsapp.currentWhatsAppType} · Language:{' '}
                            {activeSubmission.whatsapp.messageLanguagePreference}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-outline-variant/30">
                          <h3 className="font-serif-display text-base font-semibold text-on-surface mb-1">
                            11. Top Client Pain Point
                          </h3>
                          <p className="text-on-surface-variant">
                            {activeSubmission.workflow.singleMostImportantProblem ||
                              'Not yet described by owner.'}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-outline-variant/30">
                          <h3 className="font-serif-display text-base font-semibold text-on-surface mb-1">
                            Uploaded Files ({activeSubmission.files.length})
                          </h3>
                          {activeSubmission.files.length === 0 ? (
                            <p className="text-on-surface-variant">No files uploaded yet.</p>
                          ) : (
                            <ul className="space-y-1 text-xs text-on-surface-variant">
                              {activeSubmission.files.map((f) => (
                                <li key={f.id}>
                                  <strong className="text-on-surface">{f.bucketLabel}:</strong>{' '}
                                  {f.fileName} ({Math.round(f.sizeBytes / 1024)} KB ·{' '}
                                  {f.storageMode})
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: INTERNAL TEAM NOTES (STRICTLY HIDDEN FROM CLIENT) */}
                  {auditTab === 'notes' && (
                    <div className="space-y-4">
                      <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/25 text-xs text-primary font-medium">
                        Internal Team Only: Notes added here are strictly hidden from the salon
                        owner questionnaire and excluded from client-facing JSON/Markdown exports.
                      </div>

                      <form
                        onSubmit={handleAddInternalNote}
                        className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-5 space-y-3"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label
                              htmlFor="note-section"
                              className="block text-xs font-semibold text-on-surface mb-1"
                            >
                              Related Section
                            </label>
                            <select
                              id="note-section"
                              value={newNoteSection}
                              onChange={(e) => setNewNoteSection(e.target.value)}
                              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-outline-variant/60 bg-surface-container-lowest text-sm"
                            >
                              {ONBOARDING_SECTIONS.map((s) => (
                                <option key={s.key} value={s.key}>
                                  {String(s.number).padStart(2, '0')}. {s.shortEn}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="sm:col-span-2">
                            <label
                              htmlFor="note-text"
                              className="block text-xs font-semibold text-on-surface mb-1"
                            >
                              Internal Note for BA / Developers
                            </label>
                            <input
                              id="note-text"
                              type="text"
                              value={newNoteText}
                              onChange={(e) => setNewNoteText(e.target.value)}
                              placeholder="e.g. Confirm whether Bridal Advance is refundable before Phase 2 schema freeze"
                              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-outline-variant/60 bg-surface-container-lowest text-sm"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="min-h-[42px] px-5 py-2 rounded-full bg-primary hover:bg-primary-container text-on-primary text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <MessageSquarePlus className="w-4 h-4" />
                          <span>Add Internal Note</span>
                        </button>
                      </form>

                      <div className="space-y-3">
                        {activeSubmission.internalComments.length === 0 ? (
                          <p className="text-sm text-on-surface-variant p-4">
                            No internal team notes recorded yet.
                          </p>
                        ) : (
                          activeSubmission.internalComments.map((comment) => (
                            <div
                              key={comment.id}
                              className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-4 flex items-start justify-between gap-3"
                            >
                              <div>
                                <p className="text-xs font-semibold text-tertiary uppercase tracking-wider">
                                  Section: {comment.sectionKey} · {comment.author}
                                </p>
                                <p className="text-sm text-on-surface mt-1 leading-relaxed">
                                  {comment.note}
                                </p>
                                <p className="text-[11px] text-on-surface-variant mt-1.5 tabular-nums">
                                  {new Date(comment.createdAt).toLocaleString('en-IN')}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteNote(comment.id)}
                                aria-label="Delete internal note"
                                className="p-2 rounded-lg text-on-surface-variant hover:text-error hover:bg-error/10 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
