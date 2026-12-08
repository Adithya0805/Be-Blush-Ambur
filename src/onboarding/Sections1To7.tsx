import React from 'react';
import { ShieldCheck } from 'lucide-react';
import type {
  BookingRulesData,
  BridalEventsData,
  BusinessProfileData,
  FieldAnswerState,
  PaymentRequirementsData,
  PortalLanguage,
  SubmissionFileRecord,
  WhatsAppRequirementsData,
} from './types';
import {
  CheckboxCard,
  ChoiceGroup,
  FileUploadBox,
  SectionCard,
  TriStateTextField,
} from './FormControls';

const DAYS_LIST = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/* ============================================================================
 * SECTION 1 — BUSINESS INFORMATION
 * ============================================================================ */
export const Section1Business: React.FC<{
  lang: PortalLanguage;
  data: BusinessProfileData;
  files: SubmissionFileRecord[];
  onChange: (next: BusinessProfileData) => void;
  onAddFile: (record: SubmissionFileRecord) => void;
  onRemoveFile: (fileId: string) => void;
}> = ({ lang, data, files, onChange, onAddFile, onRemoveFile }) => {
  const setPending = (field: string, st: FieldAnswerState) =>
    onChange({ ...data, pendingFields: { ...data.pendingFields, [field]: st } });

  const toggleHoliday = (day: string) => {
    const next = data.weeklyHolidays.includes(day)
      ? data.weeklyHolidays.filter((d) => d !== day)
      : [...data.weeklyHolidays, day];
    onChange({ ...data, weeklyHolidays: next });
  };

  return (
    <div className="space-y-6">
      <SectionCard
        title="Salon Identity & Owner Contact"
        description="Confirm the official details we should display on your website, invoices, and WhatsApp messages."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TriStateTextField
            id="officialName"
            label="Official Business Name"
            value={data.officialName}
            onChange={(v) => onChange({ ...data, officialName: v })}
            status={data.pendingFields.officialName}
            onStatusChange={(st) => setPending('officialName', st)}
            requiredHint
            lang={lang}
          />
          <TriStateTextField
            id="publicDisplayName"
            label="Public Display Name"
            value={data.publicDisplayName}
            onChange={(v) => onChange({ ...data, publicDisplayName: v })}
            status={data.pendingFields.publicDisplayName}
            onStatusChange={(st) => setPending('publicDisplayName', st)}
            requiredHint
            lang={lang}
          />
          <TriStateTextField
            id="ownerName"
            label="Owner Full Name"
            value={data.ownerName}
            onChange={(v) => onChange({ ...data, ownerName: v })}
            status={data.pendingFields.ownerName}
            onStatusChange={(st) => setPending('ownerName', st)}
            placeholder="Enter salon owner name"
            requiredHint
            lang={lang}
          />
          <TriStateTextField
            id="bizEmail"
            label="Email Address"
            type="email"
            value={data.email}
            onChange={(v) => onChange({ ...data, email: v })}
            status={data.pendingFields.email}
            onStatusChange={(st) => setPending('email', st)}
            placeholder="owner@example.com"
            lang={lang}
          />
          <TriStateTextField
            id="bizPhone"
            label="Business Phone Number"
            type="tel"
            value={data.phone}
            onChange={(v) => onChange({ ...data, phone: v })}
            status={data.pendingFields.phone}
            onStatusChange={(st) => setPending('phone', st)}
            placeholder="+91"
            requiredHint
            lang={lang}
          />
          <TriStateTextField
            id="bizWhatsapp"
            label="WhatsApp Number"
            type="tel"
            value={data.whatsappNumber}
            onChange={(v) => onChange({ ...data, whatsappNumber: v })}
            status={data.pendingFields.whatsappNumber}
            onStatusChange={(st) => setPending('whatsappNumber', st)}
            placeholder="+91"
            requiredHint
            lang={lang}
          />
        </div>
      </SectionCard>

      <SectionCard title="Location, Branches & Online Links">
        <TriStateTextField
          id="fullAddress"
          label="Full Street Address"
          multiline
          rows={2}
          value={data.fullAddress}
          onChange={(v) => onChange({ ...data, fullAddress: v })}
          status={data.pendingFields.fullAddress}
          onStatusChange={(st) => setPending('fullAddress', st)}
          placeholder="Door number, street name, landmark, area..."
          requiredHint
          lang={lang}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <TriStateTextField
            id="city"
            label="City"
            value={data.city}
            onChange={(v) => onChange({ ...data, city: v })}
            lang={lang}
          />
          <TriStateTextField
            id="district"
            label="District"
            value={data.district}
            onChange={(v) => onChange({ ...data, district: v })}
            lang={lang}
          />
          <TriStateTextField
            id="state"
            label="State"
            value={data.state}
            onChange={(v) => onChange({ ...data, state: v })}
            lang={lang}
          />
          <TriStateTextField
            id="pinCode"
            label="PIN Code"
            value={data.pinCode}
            onChange={(v) => onChange({ ...data, pinCode: v })}
            placeholder="e.g. 635802"
            lang={lang}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TriStateTextField
            id="googleMapsLink"
            label="Google Maps Location Link"
            type="url"
            value={data.googleMapsLink}
            onChange={(v) => onChange({ ...data, googleMapsLink: v })}
            status={data.pendingFields.googleMapsLink}
            onStatusChange={(st) => setPending('googleMapsLink', st)}
            placeholder="Paste Google Maps share link"
            lang={lang}
          />
          <TriStateTextField
            id="instagramUrl"
            label="Instagram Profile URL"
            type="url"
            value={data.instagramUrl}
            onChange={(v) => onChange({ ...data, instagramUrl: v })}
            status={data.pendingFields.instagramUrl}
            onStatusChange={(st) => setPending('instagramUrl', st)}
            placeholder="https://instagram.com/..."
            lang={lang}
          />
          <TriStateTextField
            id="facebookUrl"
            label="Facebook Page URL"
            type="url"
            value={data.facebookUrl}
            onChange={(v) => onChange({ ...data, facebookUrl: v })}
            status={data.pendingFields.facebookUrl}
            onStatusChange={(st) => setPending('facebookUrl', st)}
            placeholder="https://facebook.com/..."
            lang={lang}
          />
          <TriStateTextField
            id="websiteUrl"
            label="Current Website URL (if any)"
            type="url"
            value={data.websiteUrl}
            onChange={(v) => onChange({ ...data, websiteUrl: v })}
            status={data.pendingFields.websiteUrl}
            onStatusChange={(st) => setPending('websiteUrl', st)}
            placeholder="https://..."
            lang={lang}
          />
        </div>
      </SectionCard>

      <SectionCard title="Working Hours, Holidays & Business Story">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <TriStateTextField
            id="branchCount"
            label="Number of Branches"
            type="number"
            value={data.branchCount}
            onChange={(v) => onChange({ ...data, branchCount: v })}
            lang={lang}
          />
          <TriStateTextField
            id="yearsInBusiness"
            label="Years in Business"
            value={data.yearsInBusiness}
            onChange={(v) => onChange({ ...data, yearsInBusiness: v })}
            status={data.pendingFields.yearsInBusiness}
            onStatusChange={(st) => setPending('yearsInBusiness', st)}
            placeholder="e.g. 17 years"
            lang={lang}
          />
          <TriStateTextField
            id="openingTime"
            label="Opening Time"
            type="time"
            value={data.openingTime}
            onChange={(v) => onChange({ ...data, openingTime: v })}
            status={data.pendingFields.openingTime}
            onStatusChange={(st) => setPending('openingTime', st)}
            requiredHint
            lang={lang}
          />
          <TriStateTextField
            id="closingTime"
            label="Closing Time"
            type="time"
            value={data.closingTime}
            onChange={(v) => onChange({ ...data, closingTime: v })}
            status={data.pendingFields.closingTime}
            onStatusChange={(st) => setPending('closingTime', st)}
            requiredHint
            lang={lang}
          />
        </div>

        <div>
          <span className="text-sm font-semibold text-on-surface block mb-2">
            Weekly Holiday(s) (leave unchecked if open all 7 days)
          </span>
          <div className="flex flex-wrap gap-2">
            {DAYS_LIST.map((day) => {
              const checked = data.weeklyHolidays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleHoliday(day)}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    checked
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-container-low text-on-surface-variant border-outline-variant/45'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>

        <TriStateTextField
          id="specialHolidaySchedule"
          label="Special Festival / Holiday Schedule"
          value={data.specialHolidaySchedule}
          onChange={(v) => onChange({ ...data, specialHolidaySchedule: v })}
          status={data.pendingFields.specialHolidaySchedule}
          onStatusChange={(st) => setPending('specialHolidaySchedule', st)}
          placeholder="e.g. Closed on Diwali morning; open early on wedding auspicious days"
          lang={lang}
        />

        <TriStateTextField
          id="businessIntroduction"
          label="Short Business Introduction (in your own words)"
          multiline
          rows={3}
          value={data.businessIntroduction}
          onChange={(v) => onChange({ ...data, businessIntroduction: v })}
          status={data.pendingFields.businessIntroduction}
          onStatusChange={(st) => setPending('businessIntroduction', st)}
          placeholder="Tell customers what makes BE BLUSH special in Ambur..."
          lang={lang}
        />
      </SectionCard>

      <SectionCard
        title="Salon & Branding Photographs"
        description="Upload any files you already have. Anything missing today can be uploaded later."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FileUploadBox
            sectionKey="business"
            bucketLabel="Official Logo"
            helper="PNG, JPG, WebP, or PDF (max 5 MB)"
            files={files}
            onAddFile={onAddFile}
            onRemoveFile={onRemoveFile}
          />
          <FileUploadBox
            sectionKey="business"
            bucketLabel="Salon Photographs"
            helper="General salon & work photos (max 5 MB each)"
            files={files}
            onAddFile={onAddFile}
            onRemoveFile={onRemoveFile}
          />
          <FileUploadBox
            sectionKey="business"
            bucketLabel="Interior Photographs"
            helper="Reception, bridal room, spa chairs"
            files={files}
            onAddFile={onAddFile}
            onRemoveFile={onRemoveFile}
          />
          <FileUploadBox
            sectionKey="business"
            bucketLabel="Exterior Photographs"
            helper="Shopfront & signage from S.K. Road"
            files={files}
            onAddFile={onAddFile}
            onRemoveFile={onRemoveFile}
          />
          <FileUploadBox
            sectionKey="business"
            bucketLabel="Team Photographs"
            helper="Owner and salon team group photos"
            files={files}
            onAddFile={onAddFile}
            onRemoveFile={onRemoveFile}
          />
          <FileUploadBox
            sectionKey="business"
            bucketLabel="Other Branding Material"
            helper="Visiting cards, brochures, flex designs"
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
 * SECTION 4 — APPOINTMENT & BOOKING RULES
 * ============================================================================ */
export const Section4BookingRules: React.FC<{
  lang: PortalLanguage;
  data: BookingRulesData;
  onChange: (next: BookingRulesData) => void;
}> = ({ lang, data, onChange }) => {
  const setPending = (field: string, st: FieldAnswerState) =>
    onChange({ ...data, pendingFields: { ...data.pendingFields, [field]: st } });

  return (
    <div className="space-y-6">
      <SectionCard
        title="Booking Hours & Slot Limits"
        description="Note: In the live system, appointment slots will always be verified against real staff availability before confirming to a customer."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TriStateTextField
            id="bookingOpenTime"
            label="Booking Opens At"
            type="time"
            value={data.bookingOpenTime}
            onChange={(v) => onChange({ ...data, bookingOpenTime: v })}
            status={data.pendingFields.bookingOpenTime}
            onStatusChange={(st) => setPending('bookingOpenTime', st)}
            requiredHint
            lang={lang}
          />
          <TriStateTextField
            id="bookingCloseTime"
            label="Last Appointment Slot Time"
            type="time"
            value={data.bookingCloseTime}
            onChange={(v) => onChange({ ...data, bookingCloseTime: v })}
            status={data.pendingFields.bookingCloseTime}
            onStatusChange={(st) => setPending('bookingCloseTime', st)}
            requiredHint
            lang={lang}
          />
          <TriStateTextField
            id="earliestLead"
            label="Earliest Notice Required Before Booking"
            value={data.earliestBookingLeadTime}
            onChange={(v) => onChange({ ...data, earliestBookingLeadTime: v })}
            status={data.pendingFields.earliestBookingLeadTime}
            onStatusChange={(st) => setPending('earliestBookingLeadTime', st)}
            placeholder="e.g. At least 1 hour before slot"
            lang={lang}
          />
          <TriStateTextField
            id="maxAdvanceDays"
            label="How Many Days in Advance Can Customers Book?"
            value={data.maxAdvanceBookingDays}
            onChange={(v) => onChange({ ...data, maxAdvanceBookingDays: v })}
            status={data.pendingFields.maxAdvanceBookingDays}
            onStatusChange={(st) => setPending('maxAdvanceBookingDays', st)}
            placeholder="e.g. 30 days for regular, 6 months for bridal"
            lang={lang}
          />
          <TriStateTextField
            id="bufferMin"
            label="Buffer / Cleaning Time Between Appointments (Mins)"
            type="number"
            value={data.bufferBetweenAppointmentsMin}
            onChange={(v) => onChange({ ...data, bufferBetweenAppointmentsMin: v })}
            status={data.pendingFields.bufferBetweenAppointmentsMin}
            onStatusChange={(st) => setPending('bufferBetweenAppointmentsMin', st)}
            placeholder="e.g. 15"
            lang={lang}
          />
          <TriStateTextField
            id="minGapMin"
            label="Minimum Gap Between Bookings (Mins)"
            type="number"
            value={data.minGapBetweenBookingsMin}
            onChange={(v) => onChange({ ...data, minGapBetweenBookingsMin: v })}
            status={data.pendingFields.minGapBetweenBookingsMin}
            onStatusChange={(st) => setPending('minGapBetweenBookingsMin', st)}
            placeholder="e.g. 10"
            lang={lang}
          />
          <TriStateTextField
            id="maxSimultaneous"
            label="Maximum Customers Served at the Same Time"
            type="number"
            value={data.maxSimultaneousAppointments}
            onChange={(v) => onChange({ ...data, maxSimultaneousAppointments: v })}
            status={data.pendingFields.maxSimultaneousAppointments}
            onStatusChange={(st) => setPending('maxSimultaneousAppointments', st)}
            placeholder="e.g. 3 chairs active simultaneously"
            lang={lang}
          />
          <TriStateTextField
            id="walkInHandling"
            label="Walk-In Customer Handling"
            value={data.walkInHandling}
            onChange={(v) => onChange({ ...data, walkInHandling: v })}
            status={data.pendingFields.walkInHandling}
            onStatusChange={(st) => setPending('walkInHandling', st)}
            placeholder="e.g. Accept walk-ins if chair is free; log at reception"
            lang={lang}
          />
        </div>

        <TriStateTextField
          id="serviceDurationRule"
          label="Service Duration Rules (when customer selects multiple services)"
          value={data.serviceDurationRule}
          onChange={(v) => onChange({ ...data, serviceDurationRule: v })}
          status={data.pendingFields.serviceDurationRule}
          onStatusChange={(st) => setPending('serviceDurationRule', st)}
          placeholder="e.g. Add each service duration together automatically"
          lang={lang}
        />
      </SectionCard>

      <SectionCard
        title="Automatic Staff Assignment Priority"
        description="Automatic staff assignment is confirmed. Choose how the system should pick the right team member for a booking."
      >
        <ChoiceGroup
          label="Preferred Automatic Assignment Rule"
          columns={2}
          value={data.autoStaffPriority}
          onChange={(v) =>
            onChange({
              ...data,
              autoStaffPriority: v as BookingRulesData['autoStaffPriority'],
            })
          }
          options={[
            {
              value: 'first_available_qualified',
              label: 'First available qualified staff',
              hint: 'Fastest open match for the selected service',
            },
            {
              value: 'balance_workload',
              label: 'Balance workload across staff',
              hint: 'Distribute appointments evenly across team',
            },
            {
              value: 'prioritize_senior',
              label: 'Prioritize designated senior staff',
              hint: 'Assign senior specialists first when free',
            },
            {
              value: 'owner_defined',
              label: 'Owner-defined custom order',
              hint: 'Explain your preferred priority below',
            },
            {
              value: 'not_decided',
              label: 'Not decided yet',
            },
          ]}
        />

        {data.autoStaffPriority === 'owner_defined' && (
          <TriStateTextField
            id="ownerDefinedPriorityNotes"
            label="Describe Your Preferred Staff Assignment Order"
            multiline
            rows={2}
            value={data.ownerDefinedPriorityNotes}
            onChange={(v) => onChange({ ...data, ownerDefinedPriorityNotes: v })}
            lang={lang}
          />
        )}

        <ChoiceGroup
          label="Can a customer request a specific staff member as an exception?"
          columns={2}
          value={data.allowSpecificStaffException}
          onChange={(v) =>
            onChange({
              ...data,
              allowSpecificStaffException: v as BookingRulesData['allowSpecificStaffException'],
            })
          }
          options={[
            { value: 'yes', label: 'Yes, allow optional request' },
            { value: 'bridal_only', label: 'Only for bridal / makeup bookings' },
            { value: 'no', label: 'No, always assign automatically' },
            { value: 'not_decided', label: 'Not decided yet' },
          ]}
        />

        <ChoiceGroup
          label="Appointment Approval Requirement"
          columns={2}
          value={data.approvalRequirement}
          onChange={(v) =>
            onChange({
              ...data,
              approvalRequirement: v as BookingRulesData['approvalRequirement'],
            })
          }
          options={[
            { value: 'owner_approval_all', label: 'Owner confirms every booking' },
            { value: 'owner_approval_bridal_only', label: 'Auto-confirm regular; approve bridal' },
            { value: 'auto_confirm', label: 'Confirm automatically when slot is open' },
            { value: 'not_decided', label: 'Not decided yet' },
          ]}
        />
      </SectionCard>

      <SectionCard title="Cancellation, Late Arrival & Deposit Policies">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TriStateTextField
            id="cancellationDeadline"
            label="Cancellation Deadline"
            value={data.cancellationDeadline}
            onChange={(v) => onChange({ ...data, cancellationDeadline: v })}
            status={data.pendingFields.cancellationDeadline}
            onStatusChange={(st) => setPending('cancellationDeadline', st)}
            placeholder="e.g. Cancel at least 4 hours before slot"
            lang={lang}
          />
          <TriStateTextField
            id="reschedulingDeadline"
            label="Rescheduling Deadline"
            value={data.reschedulingDeadline}
            onChange={(v) => onChange({ ...data, reschedulingDeadline: v })}
            status={data.pendingFields.reschedulingDeadline}
            onStatusChange={(st) => setPending('reschedulingDeadline', st)}
            placeholder="e.g. Free reschedule up to 2 hours before"
            lang={lang}
          />
          <TriStateTextField
            id="noShowPolicy"
            label="No-Show Policy"
            value={data.noShowPolicy}
            onChange={(v) => onChange({ ...data, noShowPolicy: v })}
            status={data.pendingFields.noShowPolicy}
            onStatusChange={(st) => setPending('noShowPolicy', st)}
            placeholder="e.g. Slot released after 20 minutes"
            lang={lang}
          />
          <TriStateTextField
            id="lateArrivalPolicy"
            label="Late Arrival Policy"
            value={data.lateArrivalPolicy}
            onChange={(v) => onChange({ ...data, lateArrivalPolicy: v })}
            status={data.pendingFields.lateArrivalPolicy}
            onStatusChange={(st) => setPending('lateArrivalPolicy', st)}
            placeholder="e.g. 15-minute grace period"
            lang={lang}
          />
        </div>

        <TriStateTextField
          id="depositRequirement"
          label="Advance / Deposit Requirement for Regular Bookings"
          value={data.depositRequirement}
          onChange={(v) => onChange({ ...data, depositRequirement: v })}
          status={data.pendingFields.depositRequirement}
          onStatusChange={(st) => setPending('depositRequirement', st)}
          placeholder="e.g. No deposit for walk-ins; 30% for services above ₹3,000"
          lang={lang}
        />

        <TriStateTextField
          id="specialBridalRules"
          label="Special Bridal Booking Rules"
          multiline
          rows={2}
          value={data.specialBridalRules}
          onChange={(v) => onChange({ ...data, specialBridalRules: v })}
          status={data.pendingFields.specialBridalRules}
          onStatusChange={(st) => setPending('specialBridalRules', st)}
          placeholder="e.g. Early morning 4 AM Muhurtham timing, trial session policy..."
          lang={lang}
        />
      </SectionCard>
    </div>
  );
};

/* ============================================================================
 * SECTION 5 — BRIDAL & SPECIAL EVENT BOOKINGS
 * ============================================================================ */
export const Section5Bridal: React.FC<{
  lang: PortalLanguage;
  data: BridalEventsData;
  files: SubmissionFileRecord[];
  onChange: (next: BridalEventsData) => void;
  onAddFile: (record: SubmissionFileRecord) => void;
  onRemoveFile: (fileId: string) => void;
}> = ({ lang, data, files, onChange, onAddFile, onRemoveFile }) => {
  const setPending = (field: string, st: FieldAnswerState) =>
    onChange({ ...data, pendingFields: { ...data.pendingFields, [field]: st } });

  return (
    <div className="space-y-6">
      <SectionCard
        title="Bridal & Event Makeup Packages"
        description="Describe what is included in each event package so customers know exactly what they are booking."
      >
        <TriStateTextField
          id="bridalPackagesSummary"
          label="Bridal Makeup Packages Overview"
          multiline
          rows={3}
          value={data.bridalPackagesSummary}
          onChange={(v) => onChange({ ...data, bridalPackagesSummary: v })}
          status={data.pendingFields.bridalPackagesSummary}
          onStatusChange={(st) => setPending('bridalPackagesSummary', st)}
          placeholder="Describe your bridal tiers, inclusions (jewellery setting, lashes, hair extensions, touch-up kit)..."
          requiredHint
          lang={lang}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TriStateTextField
            id="engagementMakeupDetails"
            label="Engagement Makeup Details"
            value={data.engagementMakeupDetails}
            onChange={(v) => onChange({ ...data, engagementMakeupDetails: v })}
            status={data.pendingFields.engagementMakeupDetails}
            onStatusChange={(st) => setPending('engagementMakeupDetails', st)}
            lang={lang}
          />
          <TriStateTextField
            id="receptionMakeupDetails"
            label="Reception Makeup Details"
            value={data.receptionMakeupDetails}
            onChange={(v) => onChange({ ...data, receptionMakeupDetails: v })}
            status={data.pendingFields.receptionMakeupDetails}
            onStatusChange={(st) => setPending('receptionMakeupDetails', st)}
            lang={lang}
          />
          <TriStateTextField
            id="partyMakeupDetails"
            label="Party / Sider Makeup Details"
            value={data.partyMakeupDetails}
            onChange={(v) => onChange({ ...data, partyMakeupDetails: v })}
            status={data.pendingFields.partyMakeupDetails}
            onStatusChange={(st) => setPending('partyMakeupDetails', st)}
            lang={lang}
          />
          <TriStateTextField
            id="airbrushMakeupDetails"
            label="Airbrush Makeup Details"
            value={data.airbrushMakeupDetails}
            onChange={(v) => onChange({ ...data, airbrushMakeupDetails: v })}
            status={data.pendingFields.airbrushMakeupDetails}
            onStatusChange={(st) => setPending('airbrushMakeupDetails', st)}
            lang={lang}
          />
          <TriStateTextField
            id="sareeDrapingDetails"
            label="Saree Draping & Box-Folding Details"
            value={data.sareeDrapingDetails}
            onChange={(v) => onChange({ ...data, sareeDrapingDetails: v })}
            status={data.pendingFields.sareeDrapingDetails}
            onStatusChange={(st) => setPending('sareeDrapingDetails', st)}
            lang={lang}
          />
          <TriStateTextField
            id="consultationRequirements"
            label="Pre-Bridal Consultation / Trial Rules"
            value={data.consultationRequirements}
            onChange={(v) => onChange({ ...data, consultationRequirements: v })}
            status={data.pendingFields.consultationRequirements}
            onStatusChange={(st) => setPending('consultationRequirements', st)}
            placeholder="Is trial makeup paid or complimentary?"
            lang={lang}
          />
        </div>
      </SectionCard>

      <SectionCard title="Home / Venue Service, Travel & Advance Policies">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <ChoiceGroup
            label="Do you offer Home / Wedding Hall (Venue) Service?"
            columns={2}
            value={data.homeServiceAvailable}
            onChange={(v) =>
              onChange({
                ...data,
                homeServiceAvailable: v as BridalEventsData['homeServiceAvailable'],
              })
            }
            options={[
              { value: 'yes', label: 'Yes, available' },
              { value: 'select_areas', label: 'Only Ambur & nearby towns' },
              { value: 'no', label: 'Studio only' },
              { value: 'not_decided', label: 'Not decided yet' },
            ]}
          />

          <ChoiceGroup
            label="Collect Event Date, Venue Location & Number of People upfront?"
            columns={3}
            value={data.captureEventDateLocationCount}
            onChange={(v) =>
              onChange({
                ...data,
                captureEventDateLocationCount: v as 'yes' | 'no' | 'not_decided',
              })
            }
            options={[
              { value: 'yes', label: 'Yes' },
              { value: 'no', label: 'No' },
              { value: 'not_decided', label: 'Pending' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TriStateTextField
            id="travelChargesPolicy"
            label="Travel & Accommodation Charges Policy"
            value={data.travelChargesPolicy}
            onChange={(v) => onChange({ ...data, travelChargesPolicy: v })}
            status={data.pendingFields.travelChargesPolicy}
            onStatusChange={(st) => setPending('travelChargesPolicy', st)}
            placeholder="e.g. Free within Ambur town; actual cab charges outside"
            lang={lang}
          />
          <TriStateTextField
            id="bridalAdvancePolicy"
            label="Bridal Advance Payment Policy"
            value={data.advancePaymentPolicy}
            onChange={(v) => onChange({ ...data, advancePaymentPolicy: v })}
            status={data.pendingFields.advancePaymentPolicy}
            onStatusChange={(st) => setPending('advancePaymentPolicy', st)}
            placeholder="e.g. 50% advance to block wedding date"
            lang={lang}
          />
        </div>

        <TriStateTextField
          id="bridalCancelRefund"
          label="Bridal Cancellation & Refund Policy"
          multiline
          rows={2}
          value={data.cancellationRefundPolicy}
          onChange={(v) => onChange({ ...data, cancellationRefundPolicy: v })}
          status={data.pendingFields.cancellationRefundPolicy}
          onStatusChange={(st) => setPending('cancellationRefundPolicy', st)}
          placeholder="e.g. Advance non-refundable; date transfer allowed once within 6 months"
          lang={lang}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <FileUploadBox
            sectionKey="bridal"
            bucketLabel="Bridal Package Brochures"
            helper="PDF or images of bridal rate cards (max 5 MB)"
            files={files}
            onAddFile={onAddFile}
            onRemoveFile={onRemoveFile}
          />
          <FileUploadBox
            sectionKey="bridal"
            bucketLabel="Bridal Reference Photographs"
            helper="Past bridal looks you have permission to display"
            accept=".jpg,.jpeg,.png,.webp"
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
 * SECTION 6 — PAYMENT & FINANCIAL REQUIREMENTS
 * ============================================================================ */
export const Section6Payments: React.FC<{
  lang: PortalLanguage;
  data: PaymentRequirementsData;
  onChange: (next: PaymentRequirementsData) => void;
}> = ({ lang, data, onChange }) => {
  const setPending = (field: string, st: FieldAnswerState) =>
    onChange({ ...data, pendingFields: { ...data.pendingFields, [field]: st } });

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-xl bg-secondary-container/40 border border-secondary/30 flex items-start gap-3 text-xs sm:text-sm text-on-secondary-fixed">
        <ShieldCheck className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
        <span>
          <strong>Privacy Notice:</strong> Never type bank account numbers, passwords, UPI PINs,
          OTPs, or secret keys here. Only share your general payment preferences.
        </span>
      </div>

      <SectionCard
        title="Online & Counter Payment Preferences"
        description="Both online payments and manual (cash/UPI/card at counter) payments are planned."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TriStateTextField
            id="preferredGateway"
            label="Preferred Online Payment Provider"
            value={data.preferredGateway}
            onChange={(v) => onChange({ ...data, preferredGateway: v })}
            status={data.pendingFields.preferredGateway}
            onStatusChange={(st) => setPending('preferredGateway', st)}
            placeholder="e.g. Razorpay, Cashfree, PhonePe Business, or need guidance"
            lang={lang}
          />

          <ChoiceGroup
            label="Business Bank Account Setup Status"
            columns={2}
            value={data.bankAccountSetupStatus}
            onChange={(v) =>
              onChange({
                ...data,
                bankAccountSetupStatus: v as PaymentRequirementsData['bankAccountSetupStatus'],
              })
            }
            options={[
              { value: 'ready', label: 'Ready (Current account active)' },
              { value: 'in_progress', label: 'In progress' },
              { value: 'not_started', label: 'Not opened yet' },
              { value: 'not_decided', label: 'Not decided yet' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ChoiceGroup
            label="UPI Payments (GPay / PhonePe)?"
            columns={3}
            value={data.upiEnabled}
            onChange={(v) =>
              onChange({ ...data, upiEnabled: v as 'yes' | 'no' | 'not_decided' })
            }
            options={[
              { value: 'yes', label: 'Yes' },
              { value: 'no', label: 'No' },
              { value: 'not_decided', label: 'Pending' },
            ]}
          />
          <ChoiceGroup
            label="Allow Partial Payments?"
            columns={3}
            value={data.partialPaymentsAllowed}
            onChange={(v) =>
              onChange({ ...data, partialPaymentsAllowed: v as 'yes' | 'no' | 'not_decided' })
            }
            options={[
              { value: 'yes', label: 'Yes' },
              { value: 'no', label: 'No' },
              { value: 'not_decided', label: 'Pending' },
            ]}
          />
          <ChoiceGroup
            label="Track Outstanding Balances?"
            columns={3}
            value={data.outstandingBalanceTracking}
            onChange={(v) =>
              onChange({
                ...data,
                outstandingBalanceTracking: v as 'yes' | 'no' | 'not_decided',
              })
            }
            options={[
              { value: 'yes', label: 'Yes' },
              { value: 'no', label: 'No' },
              { value: 'not_decided', label: 'Pending' },
            ]}
          />
        </div>

        <ChoiceGroup
          label="How Should Customers Pay Online?"
          columns={2}
          value={data.paymentCollectionMode}
          onChange={(v) =>
            onChange({
              ...data,
              paymentCollectionMode: v as PaymentRequirementsData['paymentCollectionMode'],
            })
          }
          options={[
            { value: 'deposit_and_balance', label: 'Advance deposit online + balance at salon' },
            { value: 'full_only', label: 'Full payment upfront' },
            { value: 'both_options', label: 'Give customer choice of advance or full' },
            { value: 'not_decided', label: 'Not decided yet' },
          ]}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <TriStateTextField
            id="upiNotes"
            label="UPI Usage Notes (No PINs)"
            value={data.upiNotes}
            onChange={(v) => onChange({ ...data, upiNotes: v })}
            placeholder="e.g. QR stand at billing desk"
            lang={lang}
          />
          <TriStateTextField
            id="cashNotes"
            label="Cash Payment Requirements"
            value={data.cashPaymentNotes}
            onChange={(v) => onChange({ ...data, cashPaymentNotes: v })}
            placeholder="e.g. Record cash bills in daily register"
            lang={lang}
          />
          <TriStateTextField
            id="cardNotes"
            label="Card Machine Requirements"
            value={data.cardPaymentNotes}
            onChange={(v) => onChange({ ...data, cardPaymentNotes: v })}
            placeholder="e.g. POS swipe machine available / not used"
            lang={lang}
          />
        </div>
      </SectionCard>

      <SectionCard title="Receipts, Refunds, Expenses & Daily Closing">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TriStateTextField
            id="advanceRules"
            label="Advance Payment Rules"
            value={data.advancePaymentRules}
            onChange={(v) => onChange({ ...data, advancePaymentRules: v })}
            status={data.pendingFields.advancePaymentRules}
            onStatusChange={(st) => setPending('advancePaymentRules', st)}
            lang={lang}
          />
          <TriStateTextField
            id="refundPolicy"
            label="Refund Policy"
            value={data.refundPolicy}
            onChange={(v) => onChange({ ...data, refundPolicy: v })}
            status={data.pendingFields.refundPolicy}
            onStatusChange={(st) => setPending('refundPolicy', st)}
            lang={lang}
          />
          <TriStateTextField
            id="receiptPreference"
            label="Payment Receipt Preference"
            value={data.receiptPreference}
            onChange={(v) => onChange({ ...data, receiptPreference: v })}
            placeholder="e.g. WhatsApp PDF bill + thermal printed receipt"
            lang={lang}
          />
          <TriStateTextField
            id="expenseCategories"
            label="Salon Expense Categories to Track"
            value={data.expenseCategories}
            onChange={(v) => onChange({ ...data, expenseCategories: v })}
            placeholder="e.g. Cosmetics stock, rent, electricity, salaries, tea/snacks"
            lang={lang}
          />
          <TriStateTextField
            id="revenueReports"
            label="Revenue Reports You Want"
            value={data.revenueReportsNeeded}
            onChange={(v) => onChange({ ...data, revenueReportsNeeded: v })}
            placeholder="e.g. Daily cash/UPI summary, monthly bridal vs salon vs academy"
            lang={lang}
          />
          <TriStateTextField
            id="dailyClosing"
            label="Daily Closing Requirements"
            value={data.dailyClosingRequirements}
            onChange={(v) => onChange({ ...data, dailyClosingRequirements: v })}
            placeholder="e.g. End-of-day cash drawer tally sent to owner"
            lang={lang}
          />
        </div>

        <ChoiceGroup
          label="Need Automatic Staff Commission Tracking?"
          columns={3}
          value={data.staffCommissionTracking}
          onChange={(v) =>
            onChange({ ...data, staffCommissionTracking: v as 'yes' | 'no' | 'not_decided' })
          }
          options={[
            { value: 'yes', label: 'Yes' },
            { value: 'no', label: 'No' },
            { value: 'not_decided', label: 'Not decided yet' },
          ]}
        />
      </SectionCard>
    </div>
  );
};

/* ============================================================================
 * SECTION 7 — WHATSAPP & NOTIFICATIONS
 * ============================================================================ */
export const Section7WhatsApp: React.FC<{
  lang: PortalLanguage;
  data: WhatsAppRequirementsData;
  onChange: (next: WhatsAppRequirementsData) => void;
}> = ({ lang, data, onChange }) => {
  const setPending = (field: string, st: FieldAnswerState) =>
    onChange({ ...data, pendingFields: { ...data.pendingFields, [field]: st } });

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-xl bg-secondary-container/40 border border-secondary/30 flex items-start gap-3 text-xs sm:text-sm text-on-secondary-fixed">
        <ShieldCheck className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
        <span>
          <strong>No Technical Codes Needed:</strong> Do not paste any passwords, Meta tokens, or
          secret keys here. Our technical team will set up official messaging with you separately.
        </span>
      </div>

      <SectionCard
        title="WhatsApp Business Account Readiness"
        description="Tell us what WhatsApp setup you currently use at the salon."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TriStateTextField
            id="waBizNumber"
            label="WhatsApp Business Phone Number"
            type="tel"
            value={data.whatsappBusinessNumber}
            onChange={(v) => onChange({ ...data, whatsappBusinessNumber: v })}
            status={data.pendingFields.whatsappBusinessNumber}
            onStatusChange={(st) => setPending('whatsappBusinessNumber', st)}
            placeholder="+91"
            requiredHint
            lang={lang}
          />

          <ChoiceGroup
            label="Which WhatsApp App Do You Currently Use?"
            columns={2}
            value={data.currentWhatsAppType}
            onChange={(v) =>
              onChange({
                ...data,
                currentWhatsAppType: v as WhatsAppRequirementsData['currentWhatsAppType'],
              })
            }
            options={[
              { value: 'business_app', label: 'WhatsApp Business App (Phone)' },
              { value: 'business_platform', label: 'Official WhatsApp Business Platform' },
              { value: 'personal_app', label: 'Normal Personal WhatsApp' },
              { value: 'not_decided', label: 'Not sure yet' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ChoiceGroup
            label="Meta / Facebook Business Account Status"
            columns={2}
            value={data.metaBusinessAccountStatus}
            onChange={(v) =>
              onChange({
                ...data,
                metaBusinessAccountStatus:
                  v as WhatsAppRequirementsData['metaBusinessAccountStatus'],
              })
            }
            options={[
              { value: 'verified', label: 'Verified & active' },
              { value: 'created_unverified', label: 'Created, not verified yet' },
              { value: 'not_created', label: 'Not created yet' },
              { value: 'not_decided', label: 'Not sure' },
            ]}
          />

          <ChoiceGroup
            label="Automated Business Messaging Setup Status"
            columns={3}
            value={data.officialMessagingSetupStatus}
            onChange={(v) =>
              onChange({
                ...data,
                officialMessagingSetupStatus:
                  v as WhatsAppRequirementsData['officialMessagingSetupStatus'],
              })
            }
            options={[
              { value: 'active', label: 'Already active' },
              { value: 'needs_setup_help', label: 'Need team help' },
              { value: 'not_decided', label: 'Not sure' },
            ]}
          />
        </div>
      </SectionCard>

      <SectionCard title="Automated Messages & Reminder Timing">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <CheckboxCard
            label="Automatic booking confirmation"
            helper="Instant WhatsApp receipt after booking"
            checked={data.wantsAutoConfirmation}
            onChange={(v) => onChange({ ...data, wantsAutoConfirmation: v })}
          />
          <CheckboxCard
            label="One-day-before reminder"
            helper="Gentle reminder 24 hours before visit"
            checked={data.wantsOneDayBeforeReminder}
            onChange={(v) => onChange({ ...data, wantsOneDayBeforeReminder: v })}
          />
          <CheckboxCard
            label="Same-day reminder"
            helper="Morning or 2 hours before appointment"
            checked={data.wantsSameDayReminder}
            onChange={(v) => onChange({ ...data, wantsSameDayReminder: v })}
          />
          <CheckboxCard
            label="Customer follow-up message"
            helper="Check-in message after facial or bridal visit"
            checked={data.wantsCustomerFollowUp}
            onChange={(v) => onChange({ ...data, wantsCustomerFollowUp: v })}
          />
          <CheckboxCard
            label="Feedback & review request"
            helper="Invite happy clients to share feedback"
            checked={data.wantsFeedbackRequest}
            onChange={(v) => onChange({ ...data, wantsFeedbackRequest: v })}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <ChoiceGroup
            label="Send Cancellation Alerts?"
            columns={3}
            value={data.sendCancellationNotice}
            onChange={(v) =>
              onChange({ ...data, sendCancellationNotice: v as 'yes' | 'no' | 'not_decided' })
            }
            options={[
              { value: 'yes', label: 'Yes' },
              { value: 'no', label: 'No' },
              { value: 'not_decided', label: 'Pending' },
            ]}
          />
          <ChoiceGroup
            label="Send Reschedule Alerts?"
            columns={3}
            value={data.sendRescheduleNotice}
            onChange={(v) =>
              onChange({ ...data, sendRescheduleNotice: v as 'yes' | 'no' | 'not_decided' })
            }
            options={[
              { value: 'yes', label: 'Yes' },
              { value: 'no', label: 'No' },
              { value: 'not_decided', label: 'Pending' },
            ]}
          />
          <ChoiceGroup
            label="Send Payment Confirmation?"
            columns={3}
            value={data.sendPaymentReceipt}
            onChange={(v) =>
              onChange({ ...data, sendPaymentReceipt: v as 'yes' | 'no' | 'not_decided' })
            }
            options={[
              { value: 'yes', label: 'Yes' },
              { value: 'no', label: 'No' },
              { value: 'not_decided', label: 'Pending' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ChoiceGroup
            label="Notify Salon Owner on Every New Booking?"
            columns={3}
            value={data.notifyOwnerOnBooking}
            onChange={(v) =>
              onChange({ ...data, notifyOwnerOnBooking: v as 'yes' | 'no' | 'not_decided' })
            }
            options={[
              { value: 'yes', label: 'Yes' },
              { value: 'no', label: 'No' },
              { value: 'not_decided', label: 'Pending' },
            ]}
          />

          <ChoiceGroup
            label="Preferred Message Language"
            columns={2}
            value={data.messageLanguagePreference}
            onChange={(v) =>
              onChange({
                ...data,
                messageLanguagePreference:
                  v as WhatsAppRequirementsData['messageLanguagePreference'],
              })
            }
            options={[
              { value: 'both_bilingual', label: 'Both Tamil & English' },
              { value: 'english', label: 'English only' },
              { value: 'tamil', label: 'Tamil only' },
              { value: 'not_decided', label: 'Not decided yet' },
            ]}
          />
        </div>

        <TriStateTextField
          id="reminderTiming"
          label="Exact Preferred Reminder Timing"
          value={data.preferredReminderTiming}
          onChange={(v) => onChange({ ...data, preferredReminderTiming: v })}
          status={data.pendingFields.preferredReminderTiming}
          onStatusChange={(st) => setPending('preferredReminderTiming', st)}
          placeholder="e.g. 24 hours before and 2 hours before appointment"
          lang={lang}
        />
      </SectionCard>
    </div>
  );
};
