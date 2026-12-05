import { AlertTriangle, Check } from 'lucide-react';
import {
  Card,
  FieldLabel,
  ToggleGroup,
  inputBaseClass,
} from '@/components/ui/Primitives';
import { findDuplicateBusinesses } from '@/lib/utils';
import {
  BUSINESS_SIZES,
  CONTACT_ROLES,
  INDUSTRIES,
  KP2_LOCALITIES,
  SURVEY_STATUSES,
  type Business,
  type SurveyDraft,
} from '@/types/lem';

interface Props {
  draft: SurveyDraft;
  businesses: Business[];
  errors: Record<string, string>;
  onChange: (patch: Partial<SurveyDraft>) => void;
  onSelectExistingBusiness: (biz: Business) => void;
}

export function StepBusinessId({
  draft,
  businesses,
  errors,
  onChange,
  onSelectExistingBusiness,
}: Props) {
  const duplicates = findDuplicateBusinesses(
    businesses,
    draft.businessName,
    draft.contactNumber,
    draft.existingBusinessId
  );

  return (
    <div className="space-y-4">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-zinc-100 pb-3 dark:border-zinc-800">
          <div>
            <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
              Section A — Business Identification
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Enterprise details & primary point of contact
            </p>
          </div>
          <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
            {draft.businessCode}
          </span>
        </div>

        {draft.existingBusinessId && (
          <div className="flex items-center justify-between gap-2 rounded-md border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
            <span className="flex items-center gap-1.5 font-medium">
              <Check className="h-3.5 w-3.5 shrink-0" />
              Linked to existing business record
            </span>
            <button
              type="button"
              onClick={() => onChange({ existingBusinessId: null })}
              className="underline"
            >
              Unlink
            </button>
          </div>
        )}

        {duplicates.length > 0 && !draft.existingBusinessId && (
          <div className="rounded-md border border-amber-200 bg-amber-50/70 p-3 text-xs dark:border-amber-900/50 dark:bg-amber-950/30">
            <div className="flex items-center gap-1.5 font-semibold text-amber-900 dark:text-amber-200">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              Possible duplicate business found
            </div>
            <p className="mt-1 text-amber-800/80 dark:text-amber-300/80">
              Tap to link this survey to an existing record instead of creating a duplicate:
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {duplicates.slice(0, 3).map((dup) => (
                <button
                  key={dup.id}
                  type="button"
                  onClick={() => onSelectExistingBusiness(dup)}
                  className="rounded-md border border-amber-300 bg-white px-2.5 py-1.5 text-left text-xs text-zinc-900 hover:bg-zinc-50 dark:border-amber-800 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  <div className="font-medium">{dup.business_name}</div>
                  <div className="text-[11px] text-zinc-500">
                    {dup.contact_number} · {dup.locality}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FieldLabel required>Business Name</FieldLabel>
            <input
              type="text"
              className={inputBaseClass}
              placeholder="e.g. Sharda Medicos & Diagnostics"
              value={draft.businessName}
              onChange={(e) => onChange({ businessName: e.target.value })}
            />
            {errors.businessName && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.businessName}
              </p>
            )}
          </div>

          <div>
            <FieldLabel required>Industry</FieldLabel>
            <select
              className={inputBaseClass}
              value={draft.industry}
              onChange={(e) => onChange({ industry: e.target.value })}
            >
              {INDUSTRIES.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>
            {errors.industry && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.industry}
              </p>
            )}
          </div>

          <div>
            <FieldLabel required>Locality / Sector</FieldLabel>
            <select
              className={inputBaseClass}
              value={draft.locality}
              onChange={(e) => onChange({ locality: e.target.value })}
            >
              {KP2_LOCALITIES.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <FieldLabel required>Business Address</FieldLabel>
            <input
              type="text"
              className={inputBaseClass}
              placeholder="Plot / shop number, street, landmark"
              value={draft.address}
              onChange={(e) => onChange({ address: e.target.value })}
            />
            {errors.address && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.address}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <FieldLabel required>Business Size</FieldLabel>
            <ToggleGroup
              options={BUSINESS_SIZES}
              value={draft.businessSize}
              onChange={(val) => onChange({ businessSize: val })}
              columns={3}
            />
          </div>

          <div>
            <FieldLabel required hint="10-digit or +91">
              Public Contact Number
            </FieldLabel>
            <input
              type="tel"
              inputMode="tel"
              className={inputBaseClass}
              placeholder="+91 98XXXXXXXX"
              value={draft.contactNumber}
              onChange={(e) => onChange({ contactNumber: e.target.value })}
            />
            {errors.contactNumber && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.contactNumber}
              </p>
            )}
          </div>

          <div>
            <FieldLabel hint="Optional">Website URL</FieldLabel>
            <input
              type="url"
              inputMode="url"
              className={inputBaseClass}
              placeholder="https://example.in"
              value={draft.website}
              onChange={(e) => onChange({ website: e.target.value })}
            />
            {errors.website && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.website}
              </p>
            )}
          </div>
        </div>
      </Card>

      <Card className="space-y-4">
        <h3 className="border-b border-zinc-100 pb-2.5 text-sm font-semibold text-zinc-900 dark:border-zinc-800 dark:text-zinc-100">
          Interviewee & Survey Metadata
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel required>Contact Person</FieldLabel>
            <input
              type="text"
              className={inputBaseClass}
              placeholder="Full name"
              value={draft.contactPerson}
              onChange={(e) => onChange({ contactPerson: e.target.value })}
            />
            {errors.contactPerson && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.contactPerson}
              </p>
            )}
          </div>

          <div>
            <FieldLabel>Designation</FieldLabel>
            <input
              type="text"
              className={inputBaseClass}
              placeholder="e.g. Managing Proprietor"
              value={draft.designation}
              onChange={(e) => onChange({ designation: e.target.value })}
            />
          </div>

          <div className="sm:col-span-2">
            <FieldLabel required>Contact Person&apos;s Role</FieldLabel>
            <ToggleGroup
              options={CONTACT_ROLES}
              value={draft.contactRole}
              onChange={(val) => onChange({ contactRole: val })}
              columns={4}
            />
          </div>

          <div>
            <FieldLabel>Survey Date & Time</FieldLabel>
            <input
              type="datetime-local"
              className={inputBaseClass}
              value={draft.surveyDate}
              onChange={(e) => onChange({ surveyDate: e.target.value })}
            />
          </div>

          <div>
            <FieldLabel>Survey Location / Area</FieldLabel>
            <input
              type="text"
              className={inputBaseClass}
              placeholder="e.g. Near IIMT Gate, KP2"
              value={draft.surveyArea}
              onChange={(e) => onChange({ surveyArea: e.target.value })}
            />
          </div>

          <div className="sm:col-span-2">
            <FieldLabel>Survey Status</FieldLabel>
            <ToggleGroup
              options={SURVEY_STATUSES}
              value={draft.surveyStatus}
              onChange={(val) => onChange({ surveyStatus: val })}
              columns={3}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}
