import { CheckCircle2, FileWarning } from 'lucide-react';
import { Badge, Card } from '@/components/ui/Primitives';
import { formatCurrencyINR } from '@/lib/utils';
import type { SurveyDraft } from '@/types/lem';

export function StepReview({ draft }: { draft: SurveyDraft }) {
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Review & Save BTNA Record</h2>
            <p className="text-xs text-slate-400">
              Verify collected data before saving to the relational database.
            </p>
          </div>
          <Badge variant="indigo">{draft.businessCode}</Badge>
        </div>
      </Card>

      <Card className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Business & Contact
        </h3>
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <span className="text-slate-400">Name:</span>{' '}
            <span className="font-medium">{draft.businessName || '—'}</span>
          </div>
          <div>
            <span className="text-slate-400">Industry:</span> {draft.industry}
          </div>
          <div>
            <span className="text-slate-400">Locality:</span> {draft.locality}
          </div>
          <div>
            <span className="text-slate-400">Phone:</span> {draft.contactNumber || '—'}
          </div>
          <div>
            <span className="text-slate-400">Contact:</span>{' '}
            {draft.contactPerson || '—'} ({draft.contactRole})
          </div>
          <div>
            <span className="text-slate-400">Size:</span> {draft.businessSize}
          </div>
        </div>
      </Card>

      <Card className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Operations & Tech Stack
        </h3>
        <p className="text-slate-300 [.light_&]:text-slate-700">
          <span className="text-slate-400">Products/Services:</span>{' '}
          {draft.operations.primaryProducts || 'Not specified'}
        </p>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {draft.technology.selectedTags.length > 0 ? (
            draft.technology.selectedTags.map((t) => (
              <Badge key={t} variant="neutral">
                {t}
              </Badge>
            ))
          ) : (
            <span className="text-xs text-slate-400">No technology tags selected</span>
          )}
        </div>
      </Card>

      <Card className="space-y-3 text-sm">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Identified Problems ({draft.problems.length})
          </h3>
        </div>
        {draft.problems.length === 0 ? (
          <div className="flex items-center gap-2 text-xs text-amber-300">
            <FileWarning className="h-4 w-4" />
            No problems added. You can still save the business profile or go back to Section D.
          </div>
        ) : (
          <div className="space-y-2">
            {draft.problems.map((p) => (
              <div
                key={p.id}
                className="rounded-lg border border-slate-800 bg-slate-900/40 p-3 [.light_&]:border-slate-200 [.light_&]:bg-slate-50"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-medium">
                    {p.problem_code}: {p.title || 'Untitled Problem'}
                  </div>
                  <div className="flex gap-1.5">
                    <Badge
                      variant={
                        p.priority === 'Critical' || p.priority === 'High'
                          ? 'danger'
                          : 'neutral'
                      }
                    >
                      {p.priority}
                    </Badge>
                    {p.opportunity.technical_domain && (
                      <Badge variant="indigo">{p.opportunity.technical_domain}</Badge>
                    )}
                  </div>
                </div>
                <div className="mt-1 text-xs text-slate-400">
                  Budget:{' '}
                  {formatCurrencyINR(
                    p.financial.proposed_budget,
                    p.financial.proposed_budget_basis
                  )}{' '}
                  • Feasibility: {p.opportunity.feasibility_status}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Commercial & Follow-up
        </h3>
        <div className="flex flex-wrap gap-3 text-xs">
          <span>
            Proposal Interest:{' '}
            <strong>{draft.commercial.interestedInProposal}</strong>
          </span>
          <span>
            Paid Pilot: <strong>{draft.commercial.interestedInPaidPilot}</strong>
          </span>
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-indigo-400" />
            Follow-up Consent:{' '}
            <strong>{draft.commercial.followupPermission ? 'Yes' : 'No'}</strong>
          </span>
        </div>
      </Card>
    </div>
  );
}
