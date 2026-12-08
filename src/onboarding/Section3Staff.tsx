import React from 'react';
import { Plus, Trash2, UserCheck } from 'lucide-react';
import type {
  FieldAnswerState,
  PortalLanguage,
  StaffProfileItem,
  StaffSectionData,
  SubmissionFileRecord,
} from './types';
import { ChoiceGroup, FileUploadBox, SectionCard, TriStateTextField } from './FormControls';

interface Section3StaffProps {
  lang: PortalLanguage;
  data: StaffSectionData;
  files: SubmissionFileRecord[];
  onChange: (next: StaffSectionData) => void;
  onAddFile: (record: SubmissionFileRecord) => void;
  onRemoveFile: (fileId: string) => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function createBlankStaff(): StaffProfileItem {
  return {
    id: `staff-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    fullName: '',
    contactNumber: '',
    jobRole: '',
    skillsAndQualifications: '',
    servicesPerformed: '',
    workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    startTime: '',
    endTime: '',
    breakPeriods: '',
    weeklyHoliday: '',
    leaveManagementNotes: '',
    joiningDate: '',
    active: true,
    payModelPreference: 'not_decided',
    photoFileName: '',
  };
}

export const Section3Staff: React.FC<Section3StaffProps> = ({
  lang,
  data,
  files,
  onChange,
  onAddFile,
  onRemoveFile,
}) => {
  const setPending = (field: string, status: FieldAnswerState) => {
    onChange({ ...data, pendingFields: { ...data.pendingFields, [field]: status } });
  };

  const updateMember = (id: string, patch: Partial<StaffProfileItem>) => {
    onChange({
      ...data,
      staffMembers: data.staffMembers.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    });
  };

  const toggleWorkDay = (member: StaffProfileItem, day: string) => {
    const nextDays = member.workingDays.includes(day)
      ? member.workingDays.filter((d) => d !== day)
      : [...member.workingDays, day];
    updateMember(member.id, { workingDays: nextDays });
  };

  return (
    <div className="space-y-6">
      <SectionCard
        title={lang === 'ta' ? 'பணியாளர் அமைப்பு கேள்விகள்' : 'Salon Team Overview'}
        description="Help us understand how your team works together so automatic staff assignment matches your real salon flow."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <TriStateTextField
            id="currentStaffCount"
            label="How many staff members currently work at the salon?"
            type="number"
            value={data.currentStaffCount}
            onChange={(v) => onChange({ ...data, currentStaffCount: v })}
            status={data.pendingFields.currentStaffCount}
            onStatusChange={(st) => setPending('currentStaffCount', st)}
            placeholder="e.g. 5"
            requiredHint
            lang={lang}
          />

          <TriStateTextField
            id="specialistOnlyServices"
            label="Are any services performed only by specific staff?"
            value={data.specialistOnlyServices}
            onChange={(v) => onChange({ ...data, specialistOnlyServices: v })}
            status={data.pendingFields.specialistOnlyServices}
            onStatusChange={(st) => setPending('specialistOnlyServices', st)}
            placeholder="e.g. Airbrush bridal and HydraFacial are done only by the senior founder"
            lang={lang}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <ChoiceGroup
            label="Can one staff member handle multiple selected services?"
            value={data.oneStaffMultipleServices}
            onChange={(v) =>
              onChange({
                ...data,
                oneStaffMultipleServices: v as StaffSectionData['oneStaffMultipleServices'],
              })
            }
            columns={2}
            options={[
              { value: 'yes', label: 'Yes, usually same staff' },
              { value: 'depends', label: 'Depends on service type' },
              { value: 'no', label: 'No, separate specialists' },
              { value: 'not_decided', label: 'Not decided yet' },
            ]}
          />

          <ChoiceGroup
            label="Can multiple staff members work on one customer's appointment?"
            value={data.multipleStaffOneCustomer}
            onChange={(v) =>
              onChange({
                ...data,
                multipleStaffOneCustomer: v as StaffSectionData['multipleStaffOneCustomer'],
              })
            }
            columns={2}
            options={[
              { value: 'yes', label: 'Yes (e.g. hair + makeup)' },
              { value: 'depends', label: 'Only for bridal / large visits' },
              { value: 'no', label: 'No, one at a time' },
              { value: 'not_decided', label: 'Not decided yet' },
            ]}
          />
        </div>

        <TriStateTextField
          id="staffUnavailableFallback"
          label="What happens when a staff member is on leave or unavailable?"
          multiline
          rows={2}
          value={data.staffUnavailableFallback}
          onChange={(v) => onChange({ ...data, staffUnavailableFallback: v })}
          status={data.pendingFields.staffUnavailableFallback}
          onStatusChange={(st) => setPending('staffUnavailableFallback', st)}
          placeholder="e.g. Reassign to next qualified senior artist, or call customer to shift time..."
          lang={lang}
        />
      </SectionCard>

      <SectionCard
        title={`Individual Staff Profiles (${data.staffMembers.length} Added)`}
        description="Add each team member below. Leave unknown fields blank for now—you can update them anytime."
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() =>
              onChange({ ...data, staffMembers: [...data.staffMembers, createBlankStaff()] })
            }
            className="min-h-[44px] px-5 py-2.5 rounded-full bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Staff Member</span>
          </button>

          {data.staffMembers.length === 0 && (
            <span className="text-xs text-tertiary font-medium">
              No staff profiles added yet — click &ldquo;Add Staff Member&rdquo; to begin.
            </span>
          )}
        </div>

        <div className="space-y-5">
          {data.staffMembers.map((member, index) => (
            <div
              key={member.id}
              className="p-5 rounded-2xl bg-surface-container-low/65 border border-outline-variant/45 space-y-4"
            >
              <div className="flex items-center justify-between gap-3 border-b border-outline-variant/25 pb-3">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-primary" />
                  <h4 className="font-serif-display text-base font-semibold text-on-surface">
                    Staff #{index + 1} {member.fullName ? `— ${member.fullName}` : ''}
                  </h4>
                </div>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={member.active}
                      onChange={(e) => updateMember(member.id, { active: e.target.checked })}
                      className="w-4 h-4 accent-primary"
                    />
                    <span>Active</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...data,
                        staffMembers: data.staffMembers.filter((m) => m.id !== member.id),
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
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={member.fullName}
                    onChange={(e) => updateMember(member.id, { fullName: e.target.value })}
                    placeholder="Staff full name"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Contact Number
                  </label>
                  <input
                    type="tel"
                    value={member.contactNumber}
                    onChange={(e) => updateMember(member.id, { contactNumber: e.target.value })}
                    placeholder="+91"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Job Role
                  </label>
                  <input
                    type="text"
                    value={member.jobRole}
                    onChange={(e) => updateMember(member.id, { jobRole: e.target.value })}
                    placeholder="e.g. Senior Bridal Artist, Hair Stylist"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Skills &amp; Qualifications
                  </label>
                  <input
                    type="text"
                    value={member.skillsAndQualifications}
                    onChange={(e) =>
                      updateMember(member.id, { skillsAndQualifications: e.target.value })
                    }
                    placeholder="e.g. Airbrush Certified, HydraFacial"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Services They Can Perform
                  </label>
                  <input
                    type="text"
                    value={member.servicesPerformed}
                    onChange={(e) => updateMember(member.id, { servicesPerformed: e.target.value })}
                    placeholder="e.g. All Haircuts, Keratin, Threading, Facials"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  />
                </div>
              </div>

              {/* Working Days */}
              <div>
                <span className="text-xs font-semibold text-on-surface block mb-2">
                  Working Days
                </span>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAYS.map((day) => {
                    const active = member.workingDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleWorkDay(member, day)}
                        className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-primary text-on-primary border-primary'
                            : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant/50'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={member.startTime}
                    onChange={(e) => updateMember(member.id, { startTime: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    End Time
                  </label>
                  <input
                    type="time"
                    value={member.endTime}
                    onChange={(e) => updateMember(member.id, { endTime: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Break Periods
                  </label>
                  <input
                    type="text"
                    value={member.breakPeriods}
                    onChange={(e) => updateMember(member.id, { breakPeriods: e.target.value })}
                    placeholder="e.g. 1:30 PM – 2:15 PM"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Weekly Holiday
                  </label>
                  <input
                    type="text"
                    value={member.weeklyHoliday}
                    onChange={(e) => updateMember(member.id, { weeklyHoliday: e.target.value })}
                    placeholder="e.g. Tuesday"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Joining Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={member.joiningDate}
                    onChange={(e) => updateMember(member.id, { joiningDate: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Salary / Commission Preference
                  </label>
                  <select
                    value={member.payModelPreference}
                    onChange={(e) =>
                      updateMember(member.id, {
                        payModelPreference: e.target.value as StaffProfileItem['payModelPreference'],
                      })
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  >
                    <option value="not_decided">Not decided yet</option>
                    <option value="fixed_salary">Fixed Monthly Salary</option>
                    <option value="salary_plus_commission">Salary + Service Commission</option>
                    <option value="commission_only">Commission Only</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Leave Management Needs
                  </label>
                  <input
                    type="text"
                    value={member.leaveManagementNotes}
                    onChange={(e) =>
                      updateMember(member.id, { leaveManagementNotes: e.target.value })
                    }
                    placeholder="e.g. Owner approves leave 2 days prior"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <FileUploadBox
          sectionKey="staff"
          bucketLabel="Staff Profile Photographs (Optional)"
          helper="Upload optional staff headshots (JPG, PNG, WebP — max 5 MB each)."
          accept=".jpg,.jpeg,.png,.webp"
          files={files}
          onAddFile={onAddFile}
          onRemoveFile={onRemoveFile}
        />
      </SectionCard>
    </div>
  );
};
