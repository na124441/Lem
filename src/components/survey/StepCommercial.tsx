import {
  Card,
  FieldLabel,
  ToggleGroup,
  inputBaseClass,
  textareaBaseClass,
} from '@/components/ui/Primitives';
import {
  ENGAGEMENT_MODELS,
  FOLLOWUP_STATUSES,
  YES_NO_UNKNOWN,
  type CommercialData,
} from '@/types/lem';

export function StepCommercial({
  value,
  generalNotes,
  onChange,
  onNotesChange,
}: {
  value: CommercialData;
  generalNotes: string;
  onChange: (next: CommercialData) => void;
  onNotesChange: (notes: string) => void;
}) {
  return (
    <div className="space-y-4">
      <Card className="space-y-4">
        <div className="border-b border-zinc-100 pb-3 dark:border-zinc-800">
          <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
            Section G — Commercial Opportunity
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Proposal interest, decision-maker info, and explicit follow-up consent.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel>Interested in receiving a proposal?</FieldLabel>
            <ToggleGroup
              options={YES_NO_UNKNOWN}
              value={value.interestedInProposal}
              onChange={(val) => onChange({ ...value, interestedInProposal: val })}
              columns={3}
            />
          </div>

          <div>
            <FieldLabel>Willing to work with verified engineering students?</FieldLabel>
            <ToggleGroup
              options={YES_NO_UNKNOWN}
              value={value.willingToWorkWithStudents}
              onChange={(val) => onChange({ ...value, willingToWorkWithStudents: val })}
              columns={3}
            />
          </div>

          <div>
            <FieldLabel>Interested in a paid pilot?</FieldLabel>
            <ToggleGroup
              options={['Yes', 'No', 'Maybe', 'Unknown'] as const}
              value={value.interestedInPaidPilot}
              onChange={(val) => onChange({ ...value, interestedInPaidPilot: val })}
              columns={4}
            />
          </div>

          <div>
            <FieldLabel>Preferred Engagement Model</FieldLabel>
            <select
              className={inputBaseClass}
              value={value.preferredEngagement}
              onChange={(e) =>
                onChange({
                  ...value,
                  preferredEngagement: e.target.value as CommercialData['preferredEngagement'],
                })
              }
            >
              {ENGAGEMENT_MODELS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <FieldLabel>Final Purchasing Decision-Maker</FieldLabel>
            <input
              type="text"
              className={inputBaseClass}
              placeholder="e.g. Owner / Managing Partner"
              value={value.decisionMaker}
              onChange={(e) => onChange({ ...value, decisionMaker: e.target.value })}
            />
          </div>

          <div>
            <FieldLabel>Desired Resolution Timeline</FieldLabel>
            <input
              type="text"
              className={inputBaseClass}
              placeholder="e.g. Within 30 days, Next quarter"
              value={value.desiredTimeline}
              onChange={(e) => onChange({ ...value, desiredTimeline: e.target.value })}
            />
          </div>
        </div>
      </Card>

      <Card className="space-y-4">
        <h3 className="border-b border-zinc-100 pb-2.5 text-sm font-semibold text-zinc-900 dark:border-zinc-800 dark:text-zinc-100">
          Follow-up Consent & Scheduling
        </h3>

        <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-md border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-950">
          <input
            type="checkbox"
            checked={value.followupPermission}
            onChange={(e) =>
              onChange({
                ...value,
                followupPermission: e.target.checked,
                followupStatus: e.target.checked
                  ? value.followupStatus === 'Not Required'
                    ? 'Pending'
                    : value.followupStatus
                  : 'Not Required',
              })
            }
            className="h-4 w-4 rounded border-zinc-300 text-blue-600 focus:ring-blue-600"
          />
          <div>
            <div className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100">
              Explicit Follow-up Permission Granted
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              Confirm interviewee consented to being contacted about a technical solution.
            </div>
          </div>
        </label>

        {value.followupPermission && (
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <FieldLabel>Contact Preference</FieldLabel>
              <input
                type="text"
                className={inputBaseClass}
                placeholder="WhatsApp / Phone / In-person"
                value={value.followupContactPreference}
                onChange={(e) =>
                  onChange({ ...value, followupContactPreference: e.target.value })
                }
              />
            </div>

            <div>
              <FieldLabel>Follow-up Status</FieldLabel>
              <select
                className={inputBaseClass}
                value={value.followupStatus}
                onChange={(e) =>
                  onChange({
                    ...value,
                    followupStatus: e.target.value as CommercialData['followupStatus'],
                  })
                }
              >
                {FOLLOWUP_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <FieldLabel>Next Follow-up Date</FieldLabel>
              <input
                type="date"
                className={inputBaseClass}
                value={value.nextFollowupDate ?? ''}
                onChange={(e) =>
                  onChange({ ...value, nextFollowupDate: e.target.value || null })
                }
              />
            </div>
          </div>
        )}

        <div>
          <FieldLabel>General Survey Notes</FieldLabel>
          <textarea
            rows={2}
            className={textareaBaseClass}
            placeholder="Summary remarks or next steps..."
            value={generalNotes}
            onChange={(e) => onNotesChange(e.target.value)}
          />
        </div>
      </Card>
    </div>
  );
}
