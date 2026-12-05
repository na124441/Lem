import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  Badge,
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
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Section A — Business Identification</h2>
            <p className="text-xs text-slate-400">
              Capture core enterprise & contact details. Target: 1–2 mins.
            </p>
          </div>
          <Badge variant="indigo">ID: {draft.businessCode}</Badge>
        </div>

        {draft.existingBusinessId && (
          <div className="mb-4 flex items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Linked to existing business record (avoids duplicate).
            </span>
            <button
              type="button"
              onClick={() => onChange({ existingBusinessId: null })}
              className="underline hover:text-emerald-200"
            >
              Unlink
            </button>
          </div>
        )}

        {duplicates.length > 0 && !draft.existingBusinessId && (
          <div className="mb-4 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Possible duplicate business detected
            </div>
            <p className="mt-1 text-slate-300">
              A matching business already exists. Link to it to add a new survey without duplicating:
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {duplicates.slice(0, 3).map((dup) => (
                <button
                  key={dup.id}
                  type="button"
                  onClick={() => onSelectExistingBusiness(dup)}
                  className="rounded-md border border-amber-500/40 bg-slate-900/80 px-2.5 py-1.5 text-left text-xs text-amber-200 hover:bg-slate-800"
                >
                  <div className="font-medium">{dup.business_name}</div>
                  <div className="text-[11px] text-slate-400">
                    {dup.contact_number} • {dup.locality}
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
              <p className="mt-1 text-xs text-rose-400">{errors.businessName}</p>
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
              <p className="mt-1 text-xs text-rose-400">{errors.industry}</p>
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
              placeholder="Plot / Shop number, street, landmark in KP2"
              value={draft.address}
              onChange={(e) => onChange({ address: e.target.value })}
            />
            {errors.address && (
              <p className="mt-1 text-xs text-rose-400">{errors.address}</p>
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
            <FieldLabel required hint="10-digit mobile or +91">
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
              <p className="mt-1 text-xs text-rose-400">{errors.contactNumber}</p>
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
              <p className="mt-1 text-xs text-rose-400">{errors.website}</p>
            )}
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="mb-3 text-sm font-semibold">Interviewee & Survey Metadata</h3>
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
              <p className="mt-1 text-xs text-rose-400">{errors.contactPerson}</p>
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
