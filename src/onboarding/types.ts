export type PortalLanguage = 'en' | 'ta';

export type FieldAnswerState = 'answered' | 'not_decided' | 'not_applicable';

export type ReviewStatus =
  | 'not_started'
  | 'in_progress'
  | 'submitted'
  | 'under_review'
  | 'clarification_required'
  | 'approved';

export type PriceType =
  | 'fixed'
  | 'starting_from'
  | 'depends_on_consultation'
  | 'depends_on_hair_length';

export interface SubmissionFileRecord {
  id: string;
  sectionKey: string;
  bucketLabel: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
  storageMode: 'demo_local' | 'supabase_private';
  storagePath?: string;
  previewDataUrl?: string;
}

export interface BusinessProfileData {
  officialName: string;
  publicDisplayName: string;
  ownerName: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  fullAddress: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  googleMapsLink: string;
  instagramUrl: string;
  facebookUrl: string;
  websiteUrl: string;
  branchCount: string;
  openingTime: string;
  closingTime: string;
  weeklyHolidays: string[];
  specialHolidaySchedule: string;
  yearsInBusiness: string;
  businessIntroduction: string;
  pendingFields: Record<string, FieldAnswerState>;
}

export interface OnboardingServiceItem {
  id: string;
  nameEn: string;
  nameTa: string;
  mainCategory: string;
  subcategory: string;
  descriptionEn: string;
  descriptionTa: string;
  basePriceInr: string;
  priceType: PriceType;
  minimumPriceInr: string;
  finalPriceAfterConsultation: boolean;
  estimatedDurationMin: string;
  bufferTimeMin: string;
  requiredSkills: string;
  availableStaff: string;
  genderAgeRestrictions: string;
  advancePaymentRequired: 'no' | 'yes' | 'not_decided';
  active: boolean;
  imageFileName: string;
  verificationStatus: 'unverified_prototype' | 'confirmed' | 'new_by_owner';
}

export interface ServicesSectionData {
  categories: string[];
  subcategoriesByCategory: Record<string, string[]>;
  items: OnboardingServiceItem[];
  prototypeListAccurate: 'yes' | 'needs_changes' | 'not_decided';
  pricesCurrent: 'yes' | 'some_changed' | 'not_decided';
  missingServicesNotes: string;
  waxingOptionsOffered: {
    hotWax: 'yes' | 'no' | 'not_decided';
    flavourWax: 'yes' | 'no' | 'not_decided';
    rollOnWax: 'yes' | 'no' | 'not_decided';
    notes: string;
  };
}

export interface StaffProfileItem {
  id: string;
  fullName: string;
  contactNumber: string;
  jobRole: string;
  skillsAndQualifications: string;
  servicesPerformed: string;
  workingDays: string[];
  startTime: string;
  endTime: string;
  breakPeriods: string;
  weeklyHoliday: string;
  leaveManagementNotes: string;
  joiningDate: string;
  active: boolean;
  payModelPreference: 'fixed_salary' | 'salary_plus_commission' | 'commission_only' | 'not_decided';
  photoFileName: string;
}

export interface StaffSectionData {
  currentStaffCount: string;
  specialistOnlyServices: string;
  oneStaffMultipleServices: 'yes' | 'no' | 'depends' | 'not_decided';
  multipleStaffOneCustomer: 'yes' | 'no' | 'depends' | 'not_decided';
  staffUnavailableFallback: string;
  staffMembers: StaffProfileItem[];
  pendingFields: Record<string, FieldAnswerState>;
}

export interface BookingRulesData {
  bookingOpenTime: string;
  bookingCloseTime: string;
  earliestBookingLeadTime: string;
  maxAdvanceBookingDays: string;
  serviceDurationRule: string;
  bufferBetweenAppointmentsMin: string;
  minGapBetweenBookingsMin: string;
  walkInHandling: string;
  maxSimultaneousAppointments: string;
  cancellationDeadline: string;
  reschedulingDeadline: string;
  noShowPolicy: string;
  lateArrivalPolicy: string;
  depositRequirement: string;
  specialBridalRules: string;
  approvalRequirement: 'auto_confirm' | 'owner_approval_all' | 'owner_approval_bridal_only' | 'not_decided';
  autoStaffPriority:
    | 'first_available_qualified'
    | 'balance_workload'
    | 'prioritize_senior'
    | 'owner_defined'
    | 'not_decided';
  ownerDefinedPriorityNotes: string;
  allowSpecificStaffException: 'yes' | 'no' | 'bridal_only' | 'not_decided';
  pendingFields: Record<string, FieldAnswerState>;
}

export interface BridalEventsData {
  bridalPackagesSummary: string;
  engagementMakeupDetails: string;
  receptionMakeupDetails: string;
  partyMakeupDetails: string;
  airbrushMakeupDetails: string;
  sareeDrapingDetails: string;
  homeServiceAvailable: 'yes' | 'no' | 'select_areas' | 'not_decided';
  travelChargesPolicy: string;
  captureEventDateLocationCount: 'yes' | 'no' | 'not_decided';
  consultationRequirements: string;
  advancePaymentPolicy: string;
  cancellationRefundPolicy: string;
  pendingFields: Record<string, FieldAnswerState>;
}

export interface PaymentRequirementsData {
  preferredGateway: string;
  bankAccountSetupStatus: 'ready' | 'in_progress' | 'not_started' | 'not_decided';
  upiEnabled: 'yes' | 'no' | 'not_decided';
  upiNotes: string;
  cashPaymentNotes: string;
  cardPaymentNotes: string;
  paymentCollectionMode: 'full_only' | 'deposit_and_balance' | 'both_options' | 'not_decided';
  partialPaymentsAllowed: 'yes' | 'no' | 'not_decided';
  outstandingBalanceTracking: 'yes' | 'no' | 'not_decided';
  refundPolicy: string;
  advancePaymentRules: string;
  receiptPreference: string;
  expenseCategories: string;
  staffCommissionTracking: 'yes' | 'no' | 'not_decided';
  revenueReportsNeeded: string;
  dailyClosingRequirements: string;
  pendingFields: Record<string, FieldAnswerState>;
}

export interface WhatsAppRequirementsData {
  whatsappBusinessNumber: string;
  currentWhatsAppType: 'business_app' | 'business_platform' | 'personal_app' | 'not_decided';
  metaBusinessAccountStatus: 'verified' | 'created_unverified' | 'not_created' | 'not_decided';
  officialMessagingSetupStatus: 'active' | 'needs_setup_help' | 'not_decided';
  sendBookingConfirmation: 'yes' | 'no' | 'not_decided';
  sendReminders: 'yes' | 'no' | 'not_decided';
  sendCancellationNotice: 'yes' | 'no' | 'not_decided';
  sendRescheduleNotice: 'yes' | 'no' | 'not_decided';
  sendPaymentReceipt: 'yes' | 'no' | 'not_decided';
  notifyOwnerOnBooking: 'yes' | 'no' | 'not_decided';
  preferredReminderTiming: string;
  messageLanguagePreference: 'tamil' | 'english' | 'both_bilingual' | 'not_decided';
  wantsAutoConfirmation: boolean;
  wantsOneDayBeforeReminder: boolean;
  wantsSameDayReminder: boolean;
  wantsCustomerFollowUp: boolean;
  wantsFeedbackRequest: boolean;
  pendingFields: Record<string, FieldAnswerState>;
}

export interface AcademyCourseItem {
  id: string;
  courseName: string;
  description: string;
  language: string;
  duration: string;
  courseFeesInr: string;
  admissionFeesInr: string;
  instalmentOptions: string;
  batchSize: string;
  schedule: string;
  trainerName: string;
  theoryPracticalHours: string;
  requiredMaterials: string;
  certificateAvailable: 'yes' | 'no' | 'not_decided';
  eligibility: string;
  verificationStatus: 'unverified_prototype' | 'confirmed' | 'new_by_owner';
}

export interface AcademySectionData {
  prototypeCoursesVerified: 'yes' | 'needs_changes' | 'not_decided';
  courses: AcademyCourseItem[];
  studentFeatures: {
    registration: boolean;
    contactDetails: boolean;
    parentGuardianDetails: boolean;
    courseEnrolment: boolean;
    batchAssignment: boolean;
    attendance: boolean;
    feePayments: boolean;
    instalmentTracking: boolean;
    progressTracking: boolean;
    completionStatus: boolean;
    certificateRecords: boolean;
  };
  studentPortalPreference: 'owner_trainers_only' | 'online_student_portal' | 'later_phase' | 'not_decided';
  additionalNotes: string;
  pendingFields: Record<string, FieldAnswerState>;
}

export interface CrmRequirementsData {
  features: {
    customerProfiles: boolean;
    appointmentHistory: boolean;
    serviceHistory: boolean;
    customerPreferences: boolean;
    birthdayReminders: boolean;
    customerNotes: boolean;
    bridalCustomerRecords: boolean;
    loyaltyPoints: boolean;
    memberships: boolean;
    discountCoupons: boolean;
    referralOffers: boolean;
    feedbackAndReviews: boolean;
  };
  necessaryCustomerFields: string;
  whoCanAccessCustomerData: string;
  pendingFields: Record<string, FieldAnswerState>;
}

export interface BrandingContentData {
  brandColorsPreference: string;
  typographyPreference: string;
  salonIntroCopy: string;
  testimonialsWithPermission: string;
  socialLinksSummary: string;
  contactAndHoursNotes: string;
  googleMapsShareLink: string;
  promotionalBannersNotes: string;
  offersAndSeasonalPackages: string;
  languagePresentationOrder: 'tamil_first' | 'english_first' | 'equal_both' | 'not_decided';
  pendingFields: Record<string, FieldAnswerState>;
}

export interface ExistingWorkflowData {
  howAppointmentsRecorded: string;
  howCustomersDiscoverServices: string;
  howCustomersPay: string;
  howStaffSchedulesManaged: string;
  howStudentsRegistered: string;
  howAttendanceRecorded: string;
  howCourseFeesTracked: string;
  mostTimeConsumingTasks: string;
  commonMistakes: string;
  featuresToSaveMostTime: string;
  singleMostImportantProblem: string;
  pendingFields: Record<string, FieldAnswerState>;
}

export interface InternalReviewComment {
  id: string;
  author: string;
  sectionKey: string;
  note: string;
  createdAt: string;
}

export interface RequirementsSubmission {
  id: string;
  tenantSlug: string;
  tenantName: string;
  isDemoSample: boolean;
  status: ReviewStatus;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
  clientAdditionalComments: string;
  clientConfirmedAccuracy: boolean;
  business: BusinessProfileData;
  services: ServicesSectionData;
  staff: StaffSectionData;
  bookingRules: BookingRulesData;
  bridalEvents: BridalEventsData;
  payments: PaymentRequirementsData;
  whatsapp: WhatsAppRequirementsData;
  academy: AcademySectionData;
  crm: CrmRequirementsData;
  branding: BrandingContentData;
  workflow: ExistingWorkflowData;
  files: SubmissionFileRecord[];
  internalComments: InternalReviewComment[];
  approvedBy: string | null;
  approvedAt: string | null;
}

export interface SubmissionAnalysis {
  completionPercent: number;
  pendingQuestionCount: number;
  unverifiedServiceCount: number;
  servicesMissingDuration: number;
  servicesMissingTamil: number;
  missingStaffInfo: boolean;
  missingAcademyVerification: boolean;
  missingFiles: string[];
  sectionStatuses: Record<number, 'complete' | 'partial' | 'pending'>;
  openQuestions: string[];
}
