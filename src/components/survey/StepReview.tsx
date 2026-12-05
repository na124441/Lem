import { AlertCircle } from 'lucide-react';
import { Badge, Card } from '@/components/ui/Primitives';
import { formatCurrencyINR } from '@/lib/utils';
import type { SurveyDraft } from '@/types/lem';

export function StepReview({ draft }: { draft: SurveyDraft }) {
  return (
    <div className="space-y-4">
      <Card tone="mint">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#111310]">
              Review & Save BTNA Record
            </h2>
            <p className="text-xs text-[#111310]/75">
              Verify collected fields before persisting to the relational database.
            </p>
          </div>
          <Badge variant="lime">{draft.businessCode}</Badge>
        </div>
      </Card>

      <Card className="p-0 overflow-hidden">
        <div className="border-b border-black/8 px-5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:border-white/8 dark:text-[#9ca396]">
          Business & Contact
        </div>
        <dl className="divide-y divide-black/6 text-[13px] dark:divide-white/8">
          <div className="grid grid-cols-3 gap-2 px-5 py-3">
            <dt className="text-zinc-500 dark:text-[#9ca396]">Business Name</dt>
            <dd className="col-span-2 font-bold">{draft.businessName || '—'}</dd>
          </div>
          <div className="grid grid-cols-3 gap-2 px-5 py-3">
            <dt className="text-zinc-500 dark:text-[#9ca396]">Industry & Size</dt>
            <dd className="col-span-2">
              {draft.industry} · {draft.businessSize}
            </dd>
          </div>
          <div className="grid grid-cols-3 gap-2 px-5 py-3">
            <dt className="text-zinc-500 dark:text-[#9ca396]">Locality</dt>
            <dd className="col-span-2">{draft.locality}</dd>
          </div>
          <div className="grid grid-cols-3 gap-2 px-5 py-3">
            <dt className="text-zinc-500 dark:text-[#9ca396]">Contact</dt>
            <dd className="col-span-2 tabular-nums">
              {draft.contactPerson || '—'} ({draft.contactRole}) ·{' '}
              {draft.contactNumber || '—'}
            </dd>
          </div>
        </dl>
      </Card>

      <Card className="p-0 overflow-hidden">
        <div className="border-b border-black/8 px-5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:border-white/8 dark:text-[#9ca396]">
          Operations & Stack
        </div>
        <div className="space-y-2.5 px-5 py-3.5 text-[13px]">
          <p>
            <span className="text-zinc-500 dark:text-[#9ca396]">Products / Services: </span>
            {draft.operations.primaryProducts || 'Not specified'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {draft.technology.selectedTags.length > 0 ? (
              draft.technology.selectedTags.map((t) => (
                <Badge key={t} variant="mint">
                  {t}
                </Badge>
              ))
            ) : (
              <span className="text-xs text-zinc-500">No technology tags selected</span>
            )}
          </div>
        </div>
      </Card>

      <Card className="p-0 overflow-hidden">
        <div className="border-b border-black/8 px-5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:border-white/8 dark:text-[#9ca396]">
          Identified Problems ({draft.problems.length})
        </div>
        {draft.problems.length === 0 ? (
          <div className="flex items-center gap-2 px-5 py-3.5 text-xs text-amber-600 dark:text-[#FACC15]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            No problems added. You can save the business profile or go back to Section D.
          </div>
        ) : (
          <div className="divide-y divide-black/6 dark:divide-white/8">
            {draft.problems.map((p) => (
              <div key={p.id} className="space-y-1.5 px-5 py-3.5 text-[13px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold">
                    <span className="mr-2 rounded-full bg-black/8 px-2 py-0.5 text-[10px] dark:bg-white/10 dark:text-[#CBE6D4]">
                      {p.problem_code}
                    </span>
                    {p.title || 'Untitled Problem'}
                  </div>
                  <div className="flex gap-1.5">
                    <Badge
                      variant={
                        p.priority === 'Critical'
                          ? 'rose'
                          : p.priority === 'High'
                            ? 'warning'
                            : p.priority === 'Medium'
                              ? 'mint'
                              : 'lime'
                      }
                    >
                      {p.priority}
                    </Badge>
                    {p.opportunity.technical_domain && (
                      <Badge variant="lime">{p.opportunity.technical_domain}</Badge>
                    )}
                  </div>
                </div>
                <div className="text-xs text-zinc-500 dark:text-[#9ca396]">
                  Budget:{' '}
                  <span className="tabular-nums font-bold text-zinc-900 dark:text-[#CCF033]">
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
      </Card>

      <Card className="p-0 overflow-hidden">
        <div className="border-b border-black/8 px-5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:border-white/8 dark:text-[#9ca396]">
          Commercial & Consent
        </div>
        <div className="flex flex-wrap gap-4 px-5 py-3.5 text-xs">
          <span>
            Proposal interest: <strong>{draft.commercial.interestedInProposal}</strong>
          </span>
          <span>
            Paid pilot: <strong>{draft.commercial.interestedInPaidPilot}</strong>
          </span>
          <span>
            Follow-up consent:{' '}
            <strong>{draft.commercial.followupPermission ? 'Yes' : 'No'}</strong>
          </span>
        </div>
      </Card>
    </div>
  );
}
