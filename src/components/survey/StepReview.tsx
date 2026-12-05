import { AlertCircle } from 'lucide-react';
import { Badge, Card } from '@/components/ui/Primitives';
import { formatCurrencyINR } from '@/lib/utils';
import type { SurveyDraft } from '@/types/lem';

export function StepReview({ draft }: { draft: SurveyDraft }) {
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
              Review & Save BTNA Record
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Verify collected fields before persisting to the relational database.
            </p>
          </div>
          <span className="font-mono text-xs text-zinc-500">{draft.businessCode}</span>
        </div>
      </Card>

      <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="border-b border-zinc-100 bg-zinc-50/60 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          Business & Contact
        </div>
        <dl className="divide-y divide-zinc-100 text-[13px] dark:divide-zinc-800">
          <div className="grid grid-cols-3 gap-2 px-4 py-2.5">
            <dt className="text-zinc-500">Business Name</dt>
            <dd className="col-span-2 font-medium text-zinc-900 dark:text-zinc-100">
              {draft.businessName || '—'}
            </dd>
          </div>
          <div className="grid grid-cols-3 gap-2 px-4 py-2.5">
            <dt className="text-zinc-500">Industry & Size</dt>
            <dd className="col-span-2 text-zinc-800 dark:text-zinc-200">
              {draft.industry} · {draft.businessSize}
            </dd>
          </div>
          <div className="grid grid-cols-3 gap-2 px-4 py-2.5">
            <dt className="text-zinc-500">Locality</dt>
            <dd className="col-span-2 text-zinc-800 dark:text-zinc-200">
              {draft.locality}
            </dd>
          </div>
          <div className="grid grid-cols-3 gap-2 px-4 py-2.5">
            <dt className="text-zinc-500">Contact</dt>
            <dd className="col-span-2 tabular-nums text-zinc-800 dark:text-zinc-200">
              {draft.contactPerson || '—'} ({draft.contactRole}) ·{' '}
              {draft.contactNumber || '—'}
            </dd>
          </div>
        </dl>
      </section>

      <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="border-b border-zinc-100 bg-zinc-50/60 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          Operations & Stack
        </div>
        <div className="space-y-2.5 px-4 py-3 text-[13px]">
          <p className="text-zinc-700 dark:text-zinc-300">
            <span className="text-zinc-500">Products / Services: </span>
            {draft.operations.primaryProducts || 'Not specified'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {draft.technology.selectedTags.length > 0 ? (
              draft.technology.selectedTags.map((t) => (
                <Badge key={t} dot={false}>
                  {t}
                </Badge>
              ))
            ) : (
              <span className="text-xs text-zinc-400">No technology tags selected</span>
            )}
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="border-b border-zinc-100 bg-zinc-50/60 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          Identified Problems ({draft.problems.length})
        </div>
        {draft.problems.length === 0 ? (
          <div className="flex items-center gap-2 px-4 py-3 text-xs text-amber-700 dark:text-amber-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            No problems added. You can save the business profile or go back to Section D.
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {draft.problems.map((p) => (
              <div key={p.id} className="space-y-1 px-4 py-3 text-[13px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-medium text-zinc-900 dark:text-zinc-100">
                    <span className="mr-2 font-mono text-xs text-zinc-400">
                      {p.problem_code}
                    </span>
                    {p.title || 'Untitled Problem'}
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
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Budget:{' '}
                  <span className="tabular-nums">
                    {formatCurrencyINR(
                      p.financial.proposed_budget,
                      p.financial.proposed_budget_basis
                    )}
                  </span>{' '}
                  · Feasibility: {p.opportunity.feasibility_status}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="border-b border-zinc-100 bg-zinc-50/60 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          Commercial & Consent
        </div>
        <div className="flex flex-wrap gap-4 px-4 py-3 text-xs text-zinc-600 dark:text-zinc-300">
          <span>
            Proposal interest:{' '}
            <strong className="text-zinc-900 dark:text-zinc-100">
              {draft.commercial.interestedInProposal}
            </strong>
          </span>
          <span>
            Paid pilot:{' '}
            <strong className="text-zinc-900 dark:text-zinc-100">
              {draft.commercial.interestedInPaidPilot}
            </strong>
          </span>
          <span>
            Follow-up consent:{' '}
            <strong className="text-zinc-900 dark:text-zinc-100">
              {draft.commercial.followupPermission ? 'Yes' : 'No'}
            </strong>
          </span>
        </div>
      </section>
    </div>
  );
}
