import React from 'react';
import { Plus, Trash2, CheckCircle2 } from 'lucide-react';
import type {
  AcademyCourseItem,
  AcademySectionData,
  BrandingContentData,
  CrmRequirementsData,
  ExistingWorkflowData,
  FieldAnswerState,
  PortalLanguage,
  SubmissionFileRecord,
} from './types';
import {
  CheckboxCard,
  ChoiceGroup,
  FileUploadBox,
  SectionCard,
  TriStateTextField,
} from './FormControls';

function createBlankCourse(): AcademyCourseItem {
  return {
    id: `course-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    courseName: '',
    description: '',
    language: '',
    duration: '',
    courseFeesInr: '',
    admissionFeesInr: '',
    instalmentOptions: '',
    batchSize: '',
    schedule: '',
    trainerName: '',
    theoryPracticalHours: '',
    requiredMaterials: '',
    certificateAvailable: 'not_decided',
    eligibility: '',
    verificationStatus: 'new_by_owner',
  };
}

/* ============================================================================
 * SECTION 8 — ACADEMY MANAGEMENT
 * ============================================================================ */
export const Section8Academy: React.FC<{
  lang: PortalLanguage;
  data: AcademySectionData;
  onChange: (next: AcademySectionData) => void;
}> = ({ lang, data, onChange }) => {
  const updateCourse = (id: string, patch: Partial<AcademyCourseItem>) => {
    onChange({
      ...data,
      courses: data.courses.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const toggleStudentFeature = (key: keyof AcademySectionData['studentFeatures']) => {
    onChange({
      ...data,
      studentFeatures: {
        ...data.studentFeatures,
        [key]: !data.studentFeatures[key],
      },
    });
  };

  return (
    <div className="space-y-6">
      <SectionCard
        title="Verify Beauty Academy Courses"
        description="The three diploma courses below came from the existing prototype and are NOT verified yet. Please confirm, edit, or add your real academy courses."
      >
        <ChoiceGroup
          label="Are the 3 prototype courses (Master Bridal, Advanced Cosmetology, Pro Hair) accurate?"
          value={data.prototypeCoursesVerified}
          onChange={(v) =>
            onChange({
              ...data,
              prototypeCoursesVerified: v as AcademySectionData['prototypeCoursesVerified'],
            })
          }
          options={[
            { value: 'yes', label: 'Yes, courses are accurate' },
            { value: 'needs_changes', label: 'Need fee / syllabus updates' },
            { value: 'not_decided', label: 'Not decided yet' },
          ]}
        />

        <div className="pt-2">
          <button
            type="button"
            onClick={() =>
              onChange({ ...data, courses: [...data.courses, createBlankCourse()] })
            }
            className="min-h-[42px] px-5 py-2 rounded-full bg-primary hover:bg-primary-container text-on-primary text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Course</span>
          </button>
        </div>

        <div className="space-y-5">
          {data.courses.map((course, idx) => (
            <div
              key={course.id}
              className="p-5 rounded-2xl bg-surface-container-low/70 border border-outline-variant/45 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-outline-variant/25">
                <div>
                  <h4 className="font-serif-display text-base font-semibold text-on-surface">
                    Course #{idx + 1}: {course.courseName || 'New Course'}
                  </h4>
                  <span
                    className={`text-xs font-medium ${
                      course.verificationStatus === 'unverified_prototype'
                        ? 'text-tertiary'
                        : 'text-secondary'
                    }`}
                  >
                    {course.verificationStatus === 'unverified_prototype'
                      ? 'Unverified prototype suggestion — please confirm details'
                      : 'Confirmed by owner'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {course.verificationStatus === 'unverified_prototype' && (
                    <button
                      type="button"
                      onClick={() => updateCourse(course.id, { verificationStatus: 'confirmed' })}
                      className="min-h-[36px] px-3 py-1 rounded-lg bg-secondary-container text-on-secondary-fixed text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-secondary" />
                      <span>Mark Verified</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...data,
                        courses: data.courses.filter((c) => c.id !== course.id),
                      })
                    }
                    className="text-xs font-semibold text-error inline-flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Course Name
                  </label>
                  <input
                    type="text"
                    value={course.courseName}
                    onChange={(e) => updateCourse(course.id, { courseName: e.target.value })}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Course Language
                  </label>
                  <input
                    type="text"
                    value={course.language}
                    onChange={(e) => updateCourse(course.id, { language: e.target.value })}
                    placeholder="e.g. Tamil & English"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Course Duration
                  </label>
                  <input
                    type="text"
                    value={course.duration}
                    onChange={(e) => updateCourse(course.id, { duration: e.target.value })}
                    placeholder="e.g. 30 Days"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Course Fees (INR ₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={course.courseFeesInr}
                    onChange={(e) => updateCourse(course.id, { courseFeesInr: e.target.value })}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Admission / Registration Fee (INR ₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={course.admissionFeesInr}
                    onChange={(e) => updateCourse(course.id, { admissionFeesInr: e.target.value })}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Instalment / EMI Options
                  </label>
                  <input
                    type="text"
                    value={course.instalmentOptions}
                    onChange={(e) => updateCourse(course.id, { instalmentOptions: e.target.value })}
                    placeholder="e.g. 2 or 3 instalments"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Batch Size (Max Students)
                  </label>
                  <input
                    type="text"
                    value={course.batchSize}
                    onChange={(e) => updateCourse(course.id, { batchSize: e.target.value })}
                    placeholder="e.g. 8–10 students"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Course Schedule / Timings
                  </label>
                  <input
                    type="text"
                    value={course.schedule}
                    onChange={(e) => updateCourse(course.id, { schedule: e.target.value })}
                    placeholder="e.g. Mon–Fri, 10 AM – 2 PM"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Trainer Name
                  </label>
                  <input
                    type="text"
                    value={course.trainerName}
                    onChange={(e) => updateCourse(course.id, { trainerName: e.target.value })}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Theory &amp; Practical Hours
                  </label>
                  <input
                    type="text"
                    value={course.theoryPracticalHours}
                    onChange={(e) =>
                      updateCourse(course.id, { theoryPracticalHours: e.target.value })
                    }
                    placeholder="e.g. 20% Theory / 80% Live Practicals"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Required Materials / Kit
                  </label>
                  <input
                    type="text"
                    value={course.requiredMaterials}
                    onChange={(e) => updateCourse(course.id, { requiredMaterials: e.target.value })}
                    placeholder="e.g. Practice kit provided by academy"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Certificate Provided?
                  </label>
                  <select
                    value={course.certificateAvailable}
                    onChange={(e) =>
                      updateCourse(course.id, {
                        certificateAvailable: e.target.value as 'yes' | 'no' | 'not_decided',
                      })
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  >
                    <option value="not_decided">Not decided yet</option>
                    <option value="yes">Yes, certificate included</option>
                    <option value="no">No certificate</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Eligibility Requirements
                  </label>
                  <input
                    type="text"
                    value={course.eligibility}
                    onChange={(e) => updateCourse(course.id, { eligibility: e.target.value })}
                    placeholder="e.g. Open to beginners, age 18+"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Course Description
                  </label>
                  <input
                    type="text"
                    value={course.description}
                    onChange={(e) => updateCourse(course.id, { description: e.target.value })}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Student Management & Portal Needs">
        <span className="text-sm font-semibold text-on-surface block">
          Select the student records you want to manage in the platform:
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(
            [
              ['registration', 'Student registration form'],
              ['contactDetails', 'Student contact details'],
              ['parentGuardianDetails', 'Parent / guardian details'],
              ['courseEnrolment', 'Course enrolment records'],
              ['batchAssignment', 'Batch assignment'],
              ['attendance', 'Daily attendance tracking'],
              ['feePayments', 'Course fee payments'],
              ['instalmentTracking', 'Instalment due tracking'],
              ['progressTracking', 'Practical progress & scores'],
              ['completionStatus', 'Course completion status'],
              ['certificateRecords', 'Certificate issue records'],
            ] as Array<[keyof AcademySectionData['studentFeatures'], string]>
          ).map(([key, label]) => (
            <CheckboxCard
              key={key}
              label={label}
              checked={data.studentFeatures[key]}
              onChange={() => toggleStudentFeature(key)}
            />
          ))}
        </div>

        <ChoiceGroup
          label="Do students need their own online login portal initially?"
          columns={2}
          value={data.studentPortalPreference}
          onChange={(v) =>
            onChange({
              ...data,
              studentPortalPreference: v as AcademySectionData['studentPortalPreference'],
            })
          }
          options={[
            { value: 'owner_trainers_only', label: 'Owner & trainers manage everything first' },
            { value: 'online_student_portal', label: 'Yes, students should log in online' },
            { value: 'later_phase', label: 'Add student login in a later phase' },
            { value: 'not_decided', label: 'Not decided yet' },
          ]}
        />

        <TriStateTextField
          id="academyNotes"
          label="Additional Academy Requirements"
          multiline
          rows={2}
          value={data.additionalNotes}
          onChange={(v) => onChange({ ...data, additionalNotes: v })}
          lang={lang}
        />
      </SectionCard>
    </div>
  );
};

/* ============================================================================
 * SECTION 9 — CUSTOMER MANAGEMENT & CRM
 * ============================================================================ */
export const Section9Crm: React.FC<{
  lang: PortalLanguage;
  data: CrmRequirementsData;
  onChange: (next: CrmRequirementsData) => void;
}> = ({ lang, data, onChange }) => {
  const setPending = (field: string, st: FieldAnswerState) =>
    onChange({ ...data, pendingFields: { ...data.pendingFields, [field]: st } });

  const toggleFeature = (key: keyof CrmRequirementsData['features']) =>
    onChange({ ...data, features: { ...data.features, [key]: !data.features[key] } });

  return (
    <SectionCard
      title="Customer Profiles, Loyalty & Data Access"
      description="Pick the customer management features your salon actually wants so we keep your dashboard simple and useful."
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {(
          [
            ['customerProfiles', 'Customer profiles'],
            ['appointmentHistory', 'Appointment history'],
            ['serviceHistory', 'Past service history'],
            ['customerPreferences', 'Skin/hair preferences'],
            ['birthdayReminders', 'Birthday reminders'],
            ['customerNotes', 'Private stylist notes'],
            ['bridalCustomerRecords', 'Dedicated bridal records'],
            ['loyaltyPoints', 'Loyalty points'],
            ['memberships', 'Salon memberships'],
            ['discountCoupons', 'Discount coupons'],
            ['referralOffers', 'Friend referral offers'],
            ['feedbackAndReviews', 'Feedback & reviews'],
          ] as Array<[keyof CrmRequirementsData['features'], string]>
        ).map(([key, label]) => (
          <CheckboxCard
            key={key}
            label={label}
            checked={data.features[key]}
            onChange={() => toggleFeature(key)}
          />
        ))}
      </div>

      <TriStateTextField
        id="necessaryCustomerFields"
        label="Which customer details are essential to collect?"
        multiline
        rows={2}
        value={data.necessaryCustomerFields}
        onChange={(v) => onChange({ ...data, necessaryCustomerFields: v })}
        status={data.pendingFields.necessaryCustomerFields}
        onStatusChange={(st) => setPending('necessaryCustomerFields', st)}
        placeholder="e.g. Name, WhatsApp number, area, allergy/skin sensitivity notes..."
        requiredHint
        lang={lang}
      />

      <TriStateTextField
        id="whoCanAccessCustomerData"
        label="Who should be allowed to view customer phone numbers and history?"
        multiline
        rows={2}
        value={data.whoCanAccessCustomerData}
        onChange={(v) => onChange({ ...data, whoCanAccessCustomerData: v })}
        status={data.pendingFields.whoCanAccessCustomerData}
        onStatusChange={(st) => setPending('whoCanAccessCustomerData', st)}
        placeholder="e.g. Only owner and reception can see phone numbers; staff see only assigned appointment details"
        requiredHint
        lang={lang}
      />
    </SectionCard>
  );
};

/* ============================================================================
 * SECTION 10 — BRANDING & WEBSITE CONTENT
 * ============================================================================ */
export const Section10Branding: React.FC<{
  lang: PortalLanguage;
  data: BrandingContentData;
  files: SubmissionFileRecord[];
  onChange: (next: BrandingContentData) => void;
  onAddFile: (record: SubmissionFileRecord) => void;
  onRemoveFile: (fileId: string) => void;
}> = ({ lang, data, files, onChange, onAddFile, onRemoveFile }) => {
  const setPending = (field: string, st: FieldAnswerState) =>
    onChange({ ...data, pendingFields: { ...data.pendingFields, [field]: st } });

  return (
    <div className="space-y-6">
      <SectionCard
        title="Language Presentation & Visual Style"
        description="Tell us how you want Tamil and English presented on the live BE BLUSH website."
      >
        <ChoiceGroup
          label="How should Tamil and English be shown to your Ambur customers?"
          columns={2}
          value={data.languagePresentationOrder}
          onChange={(v) =>
            onChange({
              ...data,
              languagePresentationOrder: v as BrandingContentData['languagePresentationOrder'],
            })
          }
          options={[
            { value: 'tamil_first', label: 'Tamil first, English toggle' },
            { value: 'english_first', label: 'English first, Tamil toggle' },
            { value: 'equal_both', label: 'Equal bilingual presentation' },
            { value: 'not_decided', label: 'Not decided yet' },
          ]}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TriStateTextField
            id="brandColors"
            label="Preferred Brand Colours"
            value={data.brandColorsPreference}
            onChange={(v) => onChange({ ...data, brandColorsPreference: v })}
            lang={lang}
          />
          <TriStateTextField
            id="brandTypography"
            label="Preferred Style / Fonts"
            value={data.typographyPreference}
            onChange={(v) => onChange({ ...data, typographyPreference: v })}
            lang={lang}
          />
        </div>

        <TriStateTextField
          id="salonIntroCopy"
          label="Website Introduction Message"
          multiline
          rows={3}
          value={data.salonIntroCopy}
          onChange={(v) => onChange({ ...data, salonIntroCopy: v })}
          status={data.pendingFields.salonIntroCopy}
          onStatusChange={(st) => setPending('salonIntroCopy', st)}
          placeholder="Write the greeting and salon story you want customers to read first..."
          lang={lang}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TriStateTextField
            id="testimonials"
            label="Customer Testimonials (with customer permission)"
            multiline
            rows={2}
            value={data.testimonialsWithPermission}
            onChange={(v) => onChange({ ...data, testimonialsWithPermission: v })}
            status={data.pendingFields.testimonialsWithPermission}
            onStatusChange={(st) => setPending('testimonialsWithPermission', st)}
            lang={lang}
          />
          <TriStateTextField
            id="offersPackages"
            label="Seasonal Offers & Promotional Banners"
            multiline
            rows={2}
            value={data.offersAndSeasonalPackages}
            onChange={(v) => onChange({ ...data, offersAndSeasonalPackages: v })}
            status={data.pendingFields.offersAndSeasonalPackages}
            onStatusChange={(st) => setPending('offersAndSeasonalPackages', st)}
            placeholder="e.g. Festival combo offers, wedding season discounts..."
            lang={lang}
          />
          <TriStateTextField
            id="socialSummary"
            label="Social Media Handles & Contact Notes"
            value={data.socialLinksSummary}
            onChange={(v) => onChange({ ...data, socialLinksSummary: v })}
            lang={lang}
          />
          <TriStateTextField
            id="mapsContentLink"
            label="Google Maps Link for Website Footer"
            type="url"
            value={data.googleMapsShareLink}
            onChange={(v) => onChange({ ...data, googleMapsShareLink: v })}
            lang={lang}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <FileUploadBox
            sectionKey="branding"
            bucketLabel="Service & Bridal Portfolio Photos"
            helper="High-quality photos of real salon work (JPG, PNG, WebP)"
            accept=".jpg,.jpeg,.png,.webp"
            files={files}
            onAddFile={onAddFile}
            onRemoveFile={onRemoveFile}
          />
          <FileUploadBox
            sectionKey="branding"
            bucketLabel="Promotional Banners & Seasonal Flyers"
            helper="Any current offer posters or flyers"
            files={files}
            onAddFile={onAddFile}
            onRemoveFile={onRemoveFile}
          />
        </div>
      </SectionCard>
    </div>
  );
};

/* ============================================================================
 * SECTION 11 — EXISTING BUSINESS WORKFLOW & PROBLEMS
 * ============================================================================ */
export const Section11Workflow: React.FC<{
  lang: PortalLanguage;
  data: ExistingWorkflowData;
  onChange: (next: ExistingWorkflowData) => void;
}> = ({ lang, data, onChange }) => {
  const setPending = (field: string, st: FieldAnswerState) =>
    onChange({ ...data, pendingFields: { ...data.pendingFields, [field]: st } });

  const questions: Array<{
    key: keyof Omit<ExistingWorkflowData, 'pendingFields'>;
    label: string;
    placeholder: string;
    required?: boolean;
  }> = [
    {
      key: 'howAppointmentsRecorded',
      label: '1. How are appointments currently recorded?',
      placeholder: 'e.g. Paper diary, WhatsApp chats, phone calls...',
      required: true,
    },
    {
      key: 'howCustomersDiscoverServices',
      label: '2. How do customers currently find out about your services and prices?',
      placeholder: 'e.g. Instagram, walk-in menu card, referrals, WhatsApp messages...',
    },
    {
      key: 'howCustomersPay',
      label: '3. How do customers currently pay?',
      placeholder: 'e.g. Mostly GPay/PhonePe and cash...',
      required: true,
    },
    {
      key: 'howStaffSchedulesManaged',
      label: '4. How are staff schedules and daily work assignments managed today?',
      placeholder: 'e.g. Verbal morning briefing, notebook...',
    },
    {
      key: 'howStudentsRegistered',
      label: '5. How are academy students currently registered?',
      placeholder: 'e.g. Paper admission form and ID copy...',
    },
    {
      key: 'howAttendanceRecorded',
      label: '6. How is student attendance recorded?',
      placeholder: 'e.g. Daily attendance register book...',
    },
    {
      key: 'howCourseFeesTracked',
      label: '7. How are course fees and pending instalments tracked?',
      placeholder: 'e.g. Receipt book or Excel sheet...',
    },
    {
      key: 'mostTimeConsumingTasks',
      label: '8. Which daily tasks take the most of your time?',
      placeholder: 'e.g. Replying to repeated price queries on WhatsApp, checking free slots...',
      required: true,
    },
    {
      key: 'commonMistakes',
      label: '9. What mistakes or misunderstandings happen regularly?',
      placeholder: 'e.g. Double bookings on wedding dates, missed reminders, fee follow-ups...',
    },
    {
      key: 'featuresToSaveMostTime',
      label: '10. Which features would save you the most time every week?',
      placeholder: 'Share whatever would help you most...',
    },
    {
      key: 'singleMostImportantProblem',
      label: '11. What is the single most important problem you want solved first?',
      placeholder: 'Tell us your #1 priority for BE BLUSH...',
      required: true,
    },
  ];

  return (
    <SectionCard
      title="Your Current Salon & Academy Workflow"
      description="Answer in plain, everyday words. There are no wrong answers—this helps us design the system around your real routine."
    >
      <div className="space-y-5">
        {questions.map((q) => (
          <TriStateTextField
            key={q.key}
            id={`wf-${q.key}`}
            label={q.label}
            multiline
            rows={2}
            value={data[q.key]}
            onChange={(v) => onChange({ ...data, [q.key]: v })}
            status={data.pendingFields[q.key]}
            onStatusChange={(st) => setPending(q.key, st)}
            placeholder={q.placeholder}
            requiredHint={q.required}
            lang={lang}
          />
        ))}
      </div>
    </SectionCard>
  );
};
