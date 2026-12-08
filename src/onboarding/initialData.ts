import { SERVICE_MENU_CATEGORIES } from '../data/serviceMenuData';
import { ACADEMY_COURSES } from '../data/blushData';
import type {
  AcademyCourseItem,
  OnboardingServiceItem,
  PriceType,
  RequirementsSubmission,
} from './types';

const SUGGESTED_CATEGORIES = [
  'Makeup & Draping',
  'Skin Care & Waxing',
  'Hair Services',
  'Spa Therapy',
  'Threading',
  'Hand & Foot Care',
  'Nail Art',
  'Additional Services',
];

function mapPrototypePriceType(isOnwards?: boolean, qualifier?: string): PriceType {
  if (qualifier && /length/i.test(qualifier)) return 'depends_on_hair_length';
  if (isOnwards) return 'starting_from';
  return 'fixed';
}

export function buildPrototypeSuggestedServices(): OnboardingServiceItem[] {
  const items: OnboardingServiceItem[] = [];
  for (const cat of SERVICE_MENU_CATEGORIES) {
    const mainCategory =
      cat.id === 'additional' ? 'Additional Services' : cat.shortLabel;
    for (const sub of cat.subgroups) {
      for (const item of sub.items) {
        const subName = item.qualifier && sub.isWaxingGroup
          ? `${sub.title} (${item.qualifier})`
          : sub.title;
        items.push({
          id: `proto-${item.id}`,
          nameEn: item.name,
          nameTa: '',
          mainCategory,
          subcategory: subName,
          descriptionEn: item.qualifier ? `Note from prototype: ${item.qualifier}` : '',
          descriptionTa: '',
          basePriceInr: String(item.price),
          priceType: mapPrototypePriceType(item.isOnwards, item.qualifier),
          minimumPriceInr: item.isOnwards ? String(item.price) : '',
          finalPriceAfterConsultation: Boolean(
            item.isOnwards || (item.qualifier && /length/i.test(item.qualifier))
          ),
          estimatedDurationMin: '',
          bufferTimeMin: '',
          requiredSkills: '',
          availableStaff: '',
          genderAgeRestrictions: item.qualifier && /5 Years/i.test(item.qualifier) ? 'Kids up to 5 years' : '',
          advancePaymentRequired: 'not_decided',
          active: true,
          imageFileName: '',
          verificationStatus: 'unverified_prototype',
        });
      }
    }
  }
  return items;
}

export function buildSubcategoriesMap(items: OnboardingServiceItem[]): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const cat of SUGGESTED_CATEGORIES) {
    map[cat] = [];
  }
  for (const item of items) {
    if (!map[item.mainCategory]) map[item.mainCategory] = [];
    if (item.subcategory && !map[item.mainCategory].includes(item.subcategory)) {
      map[item.mainCategory].push(item.subcategory);
    }
  }
  return map;
}

export function buildPrototypeSuggestedCourses(): AcademyCourseItem[] {
  return ACADEMY_COURSES.map((c) => ({
    id: `proto-course-${c.id}`,
    courseName: c.title,
    description: c.description,
    language: '',
    duration: c.duration,
    courseFeesInr: c.tuitionLabel.replace(/[^\d]/g, ''),
    admissionFeesInr: '',
    instalmentOptions: '',
    batchSize: '',
    schedule: '',
    trainerName: '',
    theoryPracticalHours: '',
    requiredMaterials: '',
    certificateAvailable: 'not_decided',
    eligibility: '',
    verificationStatus: 'unverified_prototype',
  }));
}

export function createBeBlushDraftSubmission(): RequirementsSubmission {
  const suggestedServices = buildPrototypeSuggestedServices();
  const now = new Date().toISOString();

  return {
    id: 'sub-beblush-pilot-001',
    tenantSlug: 'be-blush-ambur',
    tenantName: 'BE BLUSH BEAUTY SALON & ACADEMY',
    isDemoSample: false,
    status: 'in_progress',
    createdAt: now,
    updatedAt: now,
    submittedAt: null,
    clientAdditionalComments: '',
    clientConfirmedAccuracy: false,
    business: {
      officialName: 'BE BLUSH BEAUTY SALON & ACADEMY',
      publicDisplayName: 'BE BLUSH',
      ownerName: '',
      phone: '',
      whatsappNumber: '',
      email: '',
      fullAddress: '',
      city: 'Ambur',
      district: 'Tirupattur',
      state: 'Tamil Nadu',
      pinCode: '',
      googleMapsLink: '',
      instagramUrl: '',
      facebookUrl: '',
      websiteUrl: '',
      branchCount: '1',
      openingTime: '',
      closingTime: '',
      weeklyHolidays: [],
      specialHolidaySchedule: '',
      yearsInBusiness: '',
      businessIntroduction: '',
      pendingFields: {},
    },
    services: {
      categories: [...SUGGESTED_CATEGORIES],
      subcategoriesByCategory: buildSubcategoriesMap(suggestedServices),
      items: suggestedServices,
      prototypeListAccurate: 'not_decided',
      pricesCurrent: 'not_decided',
      missingServicesNotes: '',
      waxingOptionsOffered: {
        hotWax: 'not_decided',
        flavourWax: 'not_decided',
        rollOnWax: 'not_decided',
        notes: '',
      },
    },
    staff: {
      currentStaffCount: '',
      specialistOnlyServices: '',
      oneStaffMultipleServices: 'not_decided',
      multipleStaffOneCustomer: 'not_decided',
      staffUnavailableFallback: '',
      staffMembers: [],
      pendingFields: {},
    },
    bookingRules: {
      bookingOpenTime: '',
      bookingCloseTime: '',
      earliestBookingLeadTime: '',
      maxAdvanceBookingDays: '',
      serviceDurationRule: '',
      bufferBetweenAppointmentsMin: '',
      minGapBetweenBookingsMin: '',
      walkInHandling: '',
      maxSimultaneousAppointments: '',
      cancellationDeadline: '',
      reschedulingDeadline: '',
      noShowPolicy: '',
      lateArrivalPolicy: '',
      depositRequirement: '',
      specialBridalRules: '',
      approvalRequirement: 'not_decided',
      autoStaffPriority: 'not_decided',
      ownerDefinedPriorityNotes: '',
      allowSpecificStaffException: 'not_decided',
      pendingFields: {},
    },
    bridalEvents: {
      bridalPackagesSummary: '',
      engagementMakeupDetails: '',
      receptionMakeupDetails: '',
      partyMakeupDetails: '',
      airbrushMakeupDetails: '',
      sareeDrapingDetails: '',
      homeServiceAvailable: 'not_decided',
      travelChargesPolicy: '',
      captureEventDateLocationCount: 'not_decided',
      consultationRequirements: '',
      advancePaymentPolicy: '',
      cancellationRefundPolicy: '',
      pendingFields: {},
    },
    payments: {
      preferredGateway: '',
      bankAccountSetupStatus: 'not_decided',
      upiEnabled: 'not_decided',
      upiNotes: '',
      cashPaymentNotes: '',
      cardPaymentNotes: '',
      paymentCollectionMode: 'not_decided',
      partialPaymentsAllowed: 'not_decided',
      outstandingBalanceTracking: 'not_decided',
      refundPolicy: '',
      advancePaymentRules: '',
      receiptPreference: '',
      expenseCategories: '',
      staffCommissionTracking: 'not_decided',
      revenueReportsNeeded: '',
      dailyClosingRequirements: '',
      pendingFields: {},
    },
    whatsapp: {
      whatsappBusinessNumber: '',
      currentWhatsAppType: 'not_decided',
      metaBusinessAccountStatus: 'not_decided',
      officialMessagingSetupStatus: 'not_decided',
      sendBookingConfirmation: 'not_decided',
      sendReminders: 'not_decided',
      sendCancellationNotice: 'not_decided',
      sendRescheduleNotice: 'not_decided',
      sendPaymentReceipt: 'not_decided',
      notifyOwnerOnBooking: 'not_decided',
      preferredReminderTiming: '',
      messageLanguagePreference: 'not_decided',
      wantsAutoConfirmation: true,
      wantsOneDayBeforeReminder: true,
      wantsSameDayReminder: true,
      wantsCustomerFollowUp: false,
      wantsFeedbackRequest: false,
      pendingFields: {},
    },
    academy: {
      prototypeCoursesVerified: 'not_decided',
      courses: buildPrototypeSuggestedCourses(),
      studentFeatures: {
        registration: true,
        contactDetails: true,
        parentGuardianDetails: true,
        courseEnrolment: true,
        batchAssignment: true,
        attendance: true,
        feePayments: true,
        instalmentTracking: true,
        progressTracking: false,
        completionStatus: true,
        certificateRecords: true,
      },
      studentPortalPreference: 'not_decided',
      additionalNotes: '',
      pendingFields: {},
    },
    crm: {
      features: {
        customerProfiles: true,
        appointmentHistory: true,
        serviceHistory: true,
        customerPreferences: true,
        birthdayReminders: false,
        customerNotes: true,
        bridalCustomerRecords: true,
        loyaltyPoints: false,
        memberships: false,
        discountCoupons: false,
        referralOffers: false,
        feedbackAndReviews: true,
      },
      necessaryCustomerFields: '',
      whoCanAccessCustomerData: '',
      pendingFields: {},
    },
    branding: {
      brandColorsPreference: 'Warm Ivory, Blush Rose, Deep Maroon & Temple Gold (existing style)',
      typographyPreference: 'Playfair Display & Plus Jakarta Sans (existing style)',
      salonIntroCopy: '',
      testimonialsWithPermission: '',
      socialLinksSummary: '',
      contactAndHoursNotes: '',
      googleMapsShareLink: '',
      promotionalBannersNotes: '',
      offersAndSeasonalPackages: '',
      languagePresentationOrder: 'not_decided',
      pendingFields: {},
    },
    workflow: {
      howAppointmentsRecorded: '',
      howCustomersDiscoverServices: '',
      howCustomersPay: '',
      howStaffSchedulesManaged: '',
      howStudentsRegistered: '',
      howAttendanceRecorded: '',
      howCourseFeesTracked: '',
      mostTimeConsumingTasks: '',
      commonMistakes: '',
      featuresToSaveMostTime: '',
      singleMostImportantProblem: '',
      pendingFields: {},
    },
    files: [],
    internalComments: [
      {
        id: 'cmt-init-1',
        author: 'Product & BA Team',
        sectionKey: 'services',
        note: 'All 115 prototype services and 3 diploma courses are loaded as unverified suggestions. Confirm exact prices, Tamil titles, and realistic minutes per service with the BE BLUSH owner before Phase 2.',
        createdAt: now,
      },
    ],
    approvedBy: null,
    approvedAt: null,
  };
}
