import { createBeBlushDraftSubmission } from './initialData';
import type {
  RequirementsSubmission,
  SubmissionAnalysis,
  SubmissionFileRecord,
} from './types';

const STORAGE_KEY = 'beblush_phase1_submissions_v1';

export const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'text/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export function isSupabaseConfigured(): boolean {
  const url = String(import.meta.env.VITE_SUPABASE_URL || '').trim();
  const anon = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  return Boolean(url.startsWith('https://') && anon.length > 20);
}

export function loadAllSubmissions(): RequirementsSubmission[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as RequirementsSubmission[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fall back to fresh pilot draft
  }

  const primaryPilot = createBeBlushDraftSubmission();
  const initialList = [primaryPilot];
  saveAllSubmissions(initialList);
  return initialList;
}

export function saveAllSubmissions(list: RequirementsSubmission[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota overflow (e.g. large base64 previews)
  }
}

export function upsertSubmission(updated: RequirementsSubmission): RequirementsSubmission[] {
  const current = loadAllSubmissions();
  const stamped: RequirementsSubmission = {
    ...updated,
    updatedAt: new Date().toISOString(),
  };
  const idx = current.findIndex((item) => item.id === stamped.id);
  const next =
    idx >= 0
      ? current.map((item, i) => (i === idx ? stamped : item))
      : [stamped, ...current];
  saveAllSubmissions(next);
  return next;
}

export async function validateAndBuildFileRecord(
  file: File,
  sectionKey: string,
  bucketLabel: string
): Promise<{ ok: true; record: SubmissionFileRecord } | { ok: false; error: string }> {
  const cleanName = file.name.replace(/[/\\?%*:|"<>]/g, '_').slice(0, 120);
  const extAllowed = /\.(jpe?g|png|webp|pdf|csv|xlsx?)$/i.test(cleanName);

  if (!ALLOWED_UPLOAD_MIME_TYPES.has(file.type) && !extAllowed) {
    return {
      ok: false,
      error: `"${cleanName}" is not an allowed file type. Upload JPG, PNG, WebP, PDF, CSV, or Excel files only.`,
    };
  }

  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      error: `"${cleanName}" exceeds the 5 MB file size limit.`,
    };
  }

  let previewDataUrl: string | undefined;
  if (file.type.startsWith('image/') && file.size <= 1.2 * 1024 * 1024) {
    previewDataUrl = await new Promise<string | undefined>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
      reader.onerror = () => resolve(undefined);
      reader.readAsDataURL(file);
    });
  }

  const record: SubmissionFileRecord = {
    id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    sectionKey,
    bucketLabel,
    fileName: cleanName,
    mimeType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
    uploadedAt: new Date().toISOString(),
    storageMode: isSupabaseConfigured() ? 'supabase_private' : 'demo_local',
    storagePath: `private/be-blush-ambur/${sectionKey}/${cleanName}`,
    previewDataUrl,
  };

  return { ok: true, record };
}

function isFilled(value: string | undefined | null): boolean {
  return Boolean(value && value.trim().length > 0);
}

export function analyzeSubmission(sub: RequirementsSubmission): SubmissionAnalysis {
  const openQuestions: string[] = [];
  let pendingCount = 0;

  const countPendingMap = (map: Record<string, string>, labelPrefix: string) => {
    for (const [k, v] of Object.entries(map)) {
      if (v === 'not_decided') {
        pendingCount++;
        openQuestions.push(`${labelPrefix}: ${k} (marked "Not decided yet")`);
      }
    }
  };

  countPendingMap(sub.business.pendingFields, 'Section 1 Business');
  countPendingMap(sub.staff.pendingFields, 'Section 3 Staff');
  countPendingMap(sub.bookingRules.pendingFields, 'Section 4 Booking');
  countPendingMap(sub.bridalEvents.pendingFields, 'Section 5 Bridal');
  countPendingMap(sub.payments.pendingFields, 'Section 6 Payments');
  countPendingMap(sub.whatsapp.pendingFields, 'Section 7 WhatsApp');
  countPendingMap(sub.academy.pendingFields, 'Section 8 Academy');
  countPendingMap(sub.crm.pendingFields, 'Section 9 CRM');
  countPendingMap(sub.branding.pendingFields, 'Section 10 Branding');
  countPendingMap(sub.workflow.pendingFields, 'Section 11 Workflow');

  // Section 1 Business
  const bizCore = [
    sub.business.officialName,
    sub.business.ownerName,
    sub.business.phone,
    sub.business.whatsappNumber,
    sub.business.fullAddress,
    sub.business.openingTime,
    sub.business.closingTime,
  ];
  const bizFilled = bizCore.filter(isFilled).length;
  const sec1: 'complete' | 'partial' | 'pending' =
    bizFilled >= 6 ? 'complete' : bizFilled >= 2 ? 'partial' : 'pending';
  if (!isFilled(sub.business.ownerName)) openQuestions.push('Business: Owner full name not entered');
  if (!isFilled(sub.business.fullAddress)) openQuestions.push('Business: Full street address not confirmed');
  if (!isFilled(sub.business.openingTime) || !isFilled(sub.business.closingTime)) {
    openQuestions.push('Business: Opening and closing hours not confirmed');
  }

  // Section 2 Services
  const unverifiedServiceCount = sub.services.items.filter(
    (s) => s.active && s.verificationStatus === 'unverified_prototype'
  ).length;
  const servicesMissingDuration = sub.services.items.filter(
    (s) => s.active && !isFilled(s.estimatedDurationMin)
  ).length;
  const servicesMissingTamil = sub.services.items.filter(
    (s) => s.active && !isFilled(s.nameTa)
  ).length;
  if (sub.services.prototypeListAccurate === 'not_decided') {
    pendingCount++;
    openQuestions.push('Services: Owner has not confirmed whether the 115 prototype services are accurate');
  }
  if (sub.services.pricesCurrent === 'not_decided') {
    pendingCount++;
    openQuestions.push('Services: Owner has not confirmed whether prototype prices are current');
  }
  if (unverifiedServiceCount > 0) {
    openQuestions.push(`Services: ${unverifiedServiceCount} active prototype service prices still awaiting confirmation`);
  }
  const sec2: 'complete' | 'partial' | 'pending' =
    sub.services.prototypeListAccurate !== 'not_decided' &&
    sub.services.pricesCurrent !== 'not_decided' &&
    unverifiedServiceCount === 0
      ? 'complete'
      : sub.services.prototypeListAccurate !== 'not_decided' || unverifiedServiceCount < sub.services.items.length
      ? 'partial'
      : 'pending';

  // Section 3 Staff
  const missingStaffInfo = sub.staff.staffMembers.length === 0;
  if (missingStaffInfo) {
    openQuestions.push('Staff: No staff member profiles added yet');
  }
  if (sub.staff.oneStaffMultipleServices === 'not_decided') pendingCount++;
  if (sub.staff.multipleStaffOneCustomer === 'not_decided') pendingCount++;
  const sec3: 'complete' | 'partial' | 'pending' =
    !missingStaffInfo && isFilled(sub.staff.currentStaffCount)
      ? 'complete'
      : isFilled(sub.staff.currentStaffCount) || !missingStaffInfo
      ? 'partial'
      : 'pending';

  // Section 4 Booking Rules
  const bookingChecks = [
    sub.bookingRules.bookingOpenTime,
    sub.bookingRules.bookingCloseTime,
    sub.bookingRules.cancellationDeadline,
    sub.bookingRules.autoStaffPriority !== 'not_decided' ? 'yes' : '',
    sub.bookingRules.approvalRequirement !== 'not_decided' ? 'yes' : '',
  ].filter(isFilled).length;
  if (sub.bookingRules.autoStaffPriority === 'not_decided') {
    pendingCount++;
    openQuestions.push('Booking Rules: Preferred automatic staff assignment priority not selected');
  }
  const sec4: 'complete' | 'partial' | 'pending' =
    bookingChecks >= 4 ? 'complete' : bookingChecks >= 1 ? 'partial' : 'pending';

  // Section 5 Bridal
  const bridalChecks = [
    sub.bridalEvents.bridalPackagesSummary,
    sub.bridalEvents.homeServiceAvailable !== 'not_decided' ? 'yes' : '',
    sub.bridalEvents.advancePaymentPolicy,
  ].filter(isFilled).length;
  const sec5: 'complete' | 'partial' | 'pending' =
    bridalChecks >= 3 ? 'complete' : bridalChecks >= 1 ? 'partial' : 'pending';

  // Section 6 Payments
  const paymentChecks = [
    sub.payments.preferredGateway,
    sub.payments.bankAccountSetupStatus !== 'not_decided' ? 'yes' : '',
    sub.payments.paymentCollectionMode !== 'not_decided' ? 'yes' : '',
    sub.payments.refundPolicy,
  ].filter(isFilled).length;
  const sec6: 'complete' | 'partial' | 'pending' =
    paymentChecks >= 3 ? 'complete' : paymentChecks >= 1 ? 'partial' : 'pending';

  // Section 7 WhatsApp
  const waChecks = [
    sub.whatsapp.whatsappBusinessNumber,
    sub.whatsapp.currentWhatsAppType !== 'not_decided' ? 'yes' : '',
    sub.whatsapp.messageLanguagePreference !== 'not_decided' ? 'yes' : '',
    sub.whatsapp.preferredReminderTiming,
  ].filter(isFilled).length;
  const sec7: 'complete' | 'partial' | 'pending' =
    waChecks >= 3 ? 'complete' : waChecks >= 1 ? 'partial' : 'pending';

  // Section 8 Academy
  const unverifiedCourses = sub.academy.courses.filter(
    (c) => c.verificationStatus === 'unverified_prototype'
  ).length;
  const missingAcademyVerification =
    sub.academy.prototypeCoursesVerified === 'not_decided' || unverifiedCourses > 0;
  if (missingAcademyVerification) {
    openQuestions.push('Academy: Prototype diploma courses and fees still need owner verification');
  }
  const sec8: 'complete' | 'partial' | 'pending' =
    !missingAcademyVerification && sub.academy.studentPortalPreference !== 'not_decided'
      ? 'complete'
      : sub.academy.studentPortalPreference !== 'not_decided' || unverifiedCourses < sub.academy.courses.length
      ? 'partial'
      : 'pending';

  // Section 9 CRM
  const sec9: 'complete' | 'partial' | 'pending' =
    isFilled(sub.crm.necessaryCustomerFields) && isFilled(sub.crm.whoCanAccessCustomerData)
      ? 'complete'
      : isFilled(sub.crm.necessaryCustomerFields) || isFilled(sub.crm.whoCanAccessCustomerData)
      ? 'partial'
      : 'pending';

  // Section 10 Branding
  const sec10: 'complete' | 'partial' | 'pending' =
    sub.branding.languagePresentationOrder !== 'not_decided' && isFilled(sub.branding.salonIntroCopy)
      ? 'complete'
      : sub.branding.languagePresentationOrder !== 'not_decided'
      ? 'partial'
      : 'pending';

  // Section 11 Workflow
  const wfFields = [
    sub.workflow.howAppointmentsRecorded,
    sub.workflow.howCustomersPay,
    sub.workflow.mostTimeConsumingTasks,
    sub.workflow.singleMostImportantProblem,
  ].filter(isFilled).length;
  const sec11: 'complete' | 'partial' | 'pending' =
    wfFields >= 3 ? 'complete' : wfFields >= 1 ? 'partial' : 'pending';

  // Section 12 Final
  const sec12: 'complete' | 'partial' | 'pending' = sub.clientConfirmedAccuracy
    ? 'complete'
    : 'pending';

  const sectionStatuses: Record<number, 'complete' | 'partial' | 'pending'> = {
    1: sec1,
    2: sec2,
    3: sec3,
    4: sec4,
    5: sec5,
    6: sec6,
    7: sec7,
    8: sec8,
    9: sec9,
    10: sec10,
    11: sec11,
    12: sec12,
  };

  // Weighted completion calculation across 12 sections
  let score = 0;
  for (let i = 1; i <= 12; i++) {
    if (sectionStatuses[i] === 'complete') score += 1;
    else if (sectionStatuses[i] === 'partial') score += 0.5;
  }
  const completionPercent = Math.round((score / 12) * 100);

  // Missing required brand/photo files check
  const expectedBuckets = [
    'Official Logo',
    'Salon Photographs',
    'Interior Photographs',
    'Exterior Photographs',
    'Team Photographs',
  ];
  const uploadedBuckets = new Set(sub.files.map((f) => f.bucketLabel));
  const missingFiles = expectedBuckets.filter((b) => !uploadedBuckets.has(b));

  return {
    completionPercent,
    pendingQuestionCount: pendingCount,
    unverifiedServiceCount,
    servicesMissingDuration,
    servicesMissingTamil,
    missingStaffInfo,
    missingAcademyVerification,
    missingFiles,
    sectionStatuses,
    openQuestions,
  };
}

function triggerDownload(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadJsonReport(sub: RequirementsSubmission): void {
  const analysis = analyzeSubmission(sub);
  // Omit internal reviewer notes from client-exported JSON report
  const sanitized = {
    reportVersion: '1.0-phase1',
    generatedAt: new Date().toISOString(),
    storageMode: isSupabaseConfigured() ? 'supabase' : 'demonstration_local',
    tenantSlug: sub.tenantSlug,
    approvalStatus: sub.status,
    submittedAt: sub.submittedAt,
    clientConfirmedAccuracy: sub.clientConfirmedAccuracy,
    clientAdditionalComments: sub.clientAdditionalComments,
    completenessSummary: analysis,
    businessProfile: sub.business,
    serviceCatalogue: sub.services,
    staffDetails: sub.staff,
    bookingPolicies: sub.bookingRules,
    bridalAndSpecialEvents: sub.bridalEvents,
    paymentRequirements: sub.payments,
    whatsappRequirements: sub.whatsapp,
    academyDetails: sub.academy,
    crmRequirements: sub.crm,
    brandingAndWebsiteContent: sub.branding,
    existingWorkflowAndProblems: sub.workflow,
    uploadedAssets: sub.files.map(({ previewDataUrl: _preview, ...meta }) => meta),
  };
  triggerDownload(
    JSON.stringify(sanitized, null, 2),
    `be-blush-phase1-requirements-${new Date().toISOString().slice(0, 10)}.json`,
    'application/json;charset=utf-8'
  );
}

export function downloadServicesCsv(sub: RequirementsSubmission): void {
  const headers = [
    'Service Name (English)',
    'Service Name (Tamil)',
    'Main Category',
    'Subcategory',
    'Base Price (INR)',
    'Price Type',
    'Minimum Price (INR)',
    'Final After Consultation',
    'Duration (Mins)',
    'Buffer (Mins)',
    'Required Staff Skills',
    'Available Staff',
    'Restrictions',
    'Advance Payment',
    'Active',
    'Verification Status',
  ];

  const escapeCsv = (val: unknown) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = sub.services.items.map((item) =>
    [
      item.nameEn,
      item.nameTa,
      item.mainCategory,
      item.subcategory,
      item.basePriceInr,
      item.priceType,
      item.minimumPriceInr,
      item.finalPriceAfterConsultation ? 'Yes' : 'No',
      item.estimatedDurationMin,
      item.bufferTimeMin,
      item.requiredSkills,
      item.availableStaff,
      item.genderAgeRestrictions,
      item.advancePaymentRequired,
      item.active ? 'Active' : 'Inactive',
      item.verificationStatus,
    ]
      .map(escapeCsv)
      .join(',')
  );

  triggerDownload(
    [headers.map(escapeCsv).join(','), ...rows].join('\n'),
    `be-blush-service-catalogue-${new Date().toISOString().slice(0, 10)}.csv`,
    'text/csv;charset=utf-8'
  );
}

export function downloadMarkdownReport(sub: RequirementsSubmission): void {
  const analysis = analyzeSubmission(sub);
  const val = (v?: string | null) => (v && v.trim() ? v.trim() : '_Pending / Not provided_');

  const lines: string[] = [
    `# BE BLUSH BEAUTY SALON & ACADEMY — Phase 1 Client Requirements Report`,
    ``,
    `- **Generated:** ${new Date().toLocaleString('en-IN')}`,
    `- **Submission Status:** ${sub.status.replace(/_/g, ' ').toUpperCase()}`,
    `- **Completion:** ${analysis.completionPercent}%`,
    `- **Client Confirmed Accuracy:** ${sub.clientConfirmedAccuracy ? 'Yes' : 'No'}`,
    `- **Storage Mode:** ${isSupabaseConfigured() ? 'Supabase Connected' : 'Demonstration Mode (Local Browser)'}`,
    ``,
    `---`,
    ``,
    `## 1. Business Profile`,
    `- **Official Name:** ${val(sub.business.officialName)}`,
    `- **Public Display Name:** ${val(sub.business.publicDisplayName)}`,
    `- **Owner Name:** ${val(sub.business.ownerName)}`,
    `- **Phone:** ${val(sub.business.phone)}`,
    `- **WhatsApp:** ${val(sub.business.whatsappNumber)}`,
    `- **Email:** ${val(sub.business.email)}`,
    `- **Address:** ${val(sub.business.fullAddress)}, ${val(sub.business.city)}, ${val(sub.business.district)}, ${val(sub.business.state)} ${val(sub.business.pinCode)}`,
    `- **Google Maps Link:** ${val(sub.business.googleMapsLink)}`,
    `- **Working Hours:** ${val(sub.business.openingTime)} – ${val(sub.business.closingTime)}`,
    `- **Weekly Holidays:** ${sub.business.weeklyHolidays.length > 0 ? sub.business.weeklyHolidays.join(', ') : '_None selected_'}`,
    `- **Branches:** ${val(sub.business.branchCount)} | **Years in Business:** ${val(sub.business.yearsInBusiness)}`,
    `- **Introduction:** ${val(sub.business.businessIntroduction)}`,
    ``,
    `## 2. Service Catalogue Summary`,
    `- **Total Services Listed:** ${sub.services.items.length} (${sub.services.items.filter((i) => i.active).length} active)`,
    `- **Prototype 115-Service List Accurate?:** ${sub.services.prototypeListAccurate}`,
    `- **Prototype Prices Current?:** ${sub.services.pricesCurrent}`,
    `- **Unverified Prototype Items Remaining:** ${analysis.unverifiedServiceCount}`,
    `- **Services Missing Duration:** ${analysis.servicesMissingDuration}`,
    `- **Services Missing Tamil Name:** ${analysis.servicesMissingTamil}`,
    `- **Waxing Offered:** Hot=${sub.services.waxingOptionsOffered.hotWax}, Flavour=${sub.services.waxingOptionsOffered.flavourWax}, Roll-On=${sub.services.waxingOptionsOffered.rollOnWax}`,
    `- **Missing Services Notes:** ${val(sub.services.missingServicesNotes)}`,
    ``,
    `## 3. Staff & Team (${sub.staff.staffMembers.length} profiles entered)`,
    `- **Current Staff Count:** ${val(sub.staff.currentStaffCount)}`,
    `- **Specialist-Only Services:** ${val(sub.staff.specialistOnlyServices)}`,
    `- **One Staff Handles Multiple Services:** ${sub.staff.oneStaffMultipleServices}`,
    `- **Multiple Staff on One Appointment:** ${sub.staff.multipleStaffOneCustomer}`,
    `- **Unavailable Staff Fallback:** ${val(sub.staff.staffUnavailableFallback)}`,
    ...sub.staff.staffMembers.map(
      (st) =>
        `  - **${st.fullName || 'Unnamed'}** (${val(st.jobRole)}) — ${st.workingDays.join(', ') || 'Days pending'}, ${val(st.startTime)}–${val(st.endTime)}, Skills: ${val(st.skillsAndQualifications)}`
    ),
    ``,
    `## 4. Appointment & Booking Policies`,
    `- **Booking Window:** ${val(sub.bookingRules.bookingOpenTime)} – ${val(sub.bookingRules.bookingCloseTime)}`,
    `- **Auto Staff Assignment Priority:** ${sub.bookingRules.autoStaffPriority}`,
    `- **Specific Staff Exception:** ${sub.bookingRules.allowSpecificStaffException}`,
    `- **Approval Mode:** ${sub.bookingRules.approvalRequirement}`,
    `- **Cancellation / Reschedule:** ${val(sub.bookingRules.cancellationDeadline)} / ${val(sub.bookingRules.reschedulingDeadline)}`,
    `- **Deposit & Special Bridal Rules:** ${val(sub.bookingRules.depositRequirement)} | ${val(sub.bookingRules.specialBridalRules)}`,
    ``,
    `## 5. Bridal & Special Events`,
    `- **Home Service Available:** ${sub.bridalEvents.homeServiceAvailable}`,
    `- **Travel Charges Policy:** ${val(sub.bridalEvents.travelChargesPolicy)}`,
    `- **Bridal Packages Summary:** ${val(sub.bridalEvents.bridalPackagesSummary)}`,
    ``,
    `## 6. Payment & Financial Preferences`,
    `- **Preferred Gateway:** ${val(sub.payments.preferredGateway)} | **Bank Ready:** ${sub.payments.bankAccountSetupStatus}`,
    `- **UPI:** ${sub.payments.upiEnabled} | **Collection Mode:** ${sub.payments.paymentCollectionMode}`,
    `- **Refund Policy:** ${val(sub.payments.refundPolicy)}`,
    ``,
    `## 7. WhatsApp & Notification Preferences`,
    `- **WhatsApp Number:** ${val(sub.whatsapp.whatsappBusinessNumber)} (${sub.whatsapp.currentWhatsAppType})`,
    `- **Message Language:** ${sub.whatsapp.messageLanguagePreference}`,
    `- **Reminder Timing:** ${val(sub.whatsapp.preferredReminderTiming)}`,
    `- **Triggers:** Auto-Confirm=${sub.whatsapp.wantsAutoConfirmation}, 1-Day=${sub.whatsapp.wantsOneDayBeforeReminder}, Same-Day=${sub.whatsapp.wantsSameDayReminder}, Follow-Up=${sub.whatsapp.wantsCustomerFollowUp}, Feedback=${sub.whatsapp.wantsFeedbackRequest}`,
    ``,
    `## 8. Academy & Student Management`,
    `- **Prototype 3 Courses Verified:** ${sub.academy.prototypeCoursesVerified}`,
    `- **Student Portal Preference:** ${sub.academy.studentPortalPreference}`,
    ...sub.academy.courses.map(
      (c) => `  - **${c.courseName}** (${val(c.duration)}, Fee: ₹${val(c.courseFeesInr)}, Status: ${c.verificationStatus})`
    ),
    ``,
    `## 9. Customer Management & CRM`,
    `- **Necessary Customer Info:** ${val(sub.crm.necessaryCustomerFields)}`,
    `- **Data Access Permission:** ${val(sub.crm.whoCanAccessCustomerData)}`,
    ``,
    `## 10. Branding & Language Presentation`,
    `- **Language Order:** ${sub.branding.languagePresentationOrder}`,
    `- **Brand Colors:** ${val(sub.branding.brandColorsPreference)}`,
    `- **Uploaded Files (${sub.files.length}):** ${sub.files.map((f) => `${f.bucketLabel}: ${f.fileName}`).join('; ') || '_None uploaded yet_'}`,
    ``,
    `## 11. Existing Workflow & Key Problems`,
    `- **Current Appointment Tracking:** ${val(sub.workflow.howAppointmentsRecorded)}`,
    `- **Most Time-Consuming Tasks:** ${val(sub.workflow.mostTimeConsumingTasks)}`,
    `- **Single Most Important Problem to Solve First:** ${val(sub.workflow.singleMostImportantProblem)}`,
    ``,
    `## 12. Open Questions & Missing Information`,
    `- **Pending Items Count:** ${analysis.pendingQuestionCount}`,
    `- **Missing Photo Buckets:** ${analysis.missingFiles.join(', ') || 'None'}`,
    ...(analysis.openQuestions.length > 0
      ? analysis.openQuestions.map((q) => `- [ ] ${q}`)
      : ['- All key items addressed!']),
    ``,
    `## Client Additional Comments`,
    `${val(sub.clientAdditionalComments)}`,
  ];

  triggerDownload(
    lines.join('\n'),
    `be-blush-phase1-requirements-report-${new Date().toISOString().slice(0, 10)}.md`,
    'text/markdown;charset=utf-8'
  );
}
