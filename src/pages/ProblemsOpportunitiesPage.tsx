import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Check, Download, Rocket, Search } from 'lucide-react';
import { useLem } from '@/context/LemContext';
import { togglePromoteGig } from '@/services/repository';
import { exportProblemsAndOpportunities } from '@/services/exportService';
import { formatCurrencyINR, cn } from '@/lib/utils';
import {
  Badge,
  type BadgeVariant,
  Button,
  inputBaseClass,
} from '@/components/ui/Primitives';

type QuickFilter =
  | 'all'
  | 'high-priority'
  | 'ai-ml'
  | 'automation'
  | 'web-dev'
  | 'stated-budget'
  | 'needs-followup'
  | 'promoted';

const FILTER_CHIPS: { id: QuickFilter; label: string; activeColor: string }[] = [
  { id: 'all', label: 'All', activeColor: 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-950' },
  { id: 'high-priority', label: 'High Priority', activeColor: 'bg-rose-600 text-white border-rose-600' },
  { id: 'ai-ml', label: 'AI / ML', activeColor: 'bg-violet-600 text-white border-violet-600' },
  { id: 'automation', label: 'Automation', activeColor: 'bg-teal-600 text-white border-teal-600' },
  { id: 'web-dev', label: 'Web Dev', activeColor: 'bg-blue-600 text-white border-blue-600' },
  { id: 'stated-budget', label: 'Stated Budget', activeColor: 'bg-emerald-600 text-white border-emerald-600' },
  { id: 'needs-followup', label: 'Follow-up', activeColor: 'bg-amber-500 text-white border-amber-500' },
  { id: 'promoted', label: 'Promoted Gigs', activeColor: 'bg-indigo-600 text-white border-indigo-600' },
];

function getDomainVariant(domain?: string | null): BadgeVariant {
  switch (domain) {
    case 'AI / ML':
      return 'violet';
    case 'Automation':
      return 'teal';
    case 'Web Development':
      return 'blue';
    case 'Hardware / IoT':
      return 'amber';
    case 'Cybersecurity':
      return 'rose';
    default:
      return 'indigo';
  }
}

export function ProblemsOpportunitiesPage({
  mode = 'problems',
}: {
  mode?: 'problems' | 'opportunities';
}) {
  const navigate = useNavigate();
  const {
    businesses,
    surveys,
    problems,
    financials,
    opportunities,
    followups,
    refreshData,
  } = useLem();

  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<QuickFilter>(
    mode === 'opportunities' ? 'promoted' : 'all'
  );

  const enriched = useMemo(() => {
    return problems.map((p) => {
      const biz = businesses.find((b) => b.id === p.business_id);
      const survey = surveys.find((s) => s.id === p.survey_id);
      const fin = financials.find((f) => f.problem_id === p.id);
      const opp = opportunities.find((o) => o.problem_id === p.id);
      const flw = followups.find((f) => f.survey_id === p.survey_id);
      return { problem: p, biz, survey, fin, opp, flw };
    });
  }, [problems, businesses, surveys, financials, opportunities, followups]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched.filter(({ problem, biz, fin, opp, flw }) => {
      if (
        q &&
        !problem.title.toLowerCase().includes(q) &&
        !(biz?.business_name.toLowerCase().includes(q) ?? false) &&
        !(opp?.proposed_solution?.toLowerCase().includes(q) ?? false)
      ) {
        return false;
      }

      switch (activeFilter) {
        case 'high-priority':
          return problem.priority === 'High' || problem.priority === 'Critical';
        case 'ai-ml':
          return opp?.technical_domain === 'AI / ML';
        case 'automation':
          return opp?.technical_domain === 'Automation';
        case 'web-dev':
          return opp?.technical_domain === 'Web Development';
        case 'stated-budget':
          return fin?.proposed_budget !== null && fin?.proposed_budget !== undefined;
        case 'needs-followup':
          return (
            flw?.followup_permission &&
            flw.followup_status !== 'Closed' &&
            flw.followup_status !== 'Not Required'
          );
        case 'promoted':
          return Boolean(opp?.is_promoted_gig);
        default:
          return true;
      }
    });
  }, [enriched, query, activeFilter]);

  const handleTogglePromote = async (opportunityId?: string) => {
    if (!opportunityId) return;
    await togglePromoteGig(opportunityId);
    await refreshData();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            {mode === 'opportunities'
              ? 'Engineering Opportunities'
              : 'Problems & Opportunities'}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {filtered.length} record{filtered.length === 1 ? '' : 's'} · Convert validated
            operational pain points into engineering gigs
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              exportProblemsAndOpportunities(
                businesses,
                surveys,
                problems,
                financials,
                opportunities,
                followups,
                'csv'
              )
            }
          >
            <Download className="h-3.5 w-3.5 text-teal-600" />
            CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              exportProblemsAndOpportunities(
                businesses,
                surveys,
                problems,
                financials,
                opportunities,
                followups,
                'xlsx'
              )
            }
          >
            <Download className="h-3.5 w-3.5 text-emerald-600" />
            Excel
          </Button>
        </div>
      </div>

      {/* Search + Colored Filter Pills */}
      <div className="space-y-3">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-400" />
          <input
            type="search"
            className={`${inputBaseClass} pl-9`}
            placeholder="Filter by problem, business, or solution..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          {FILTER_CHIPS.map((chip) => {
            const active = activeFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setActiveFilter(chip.id)}
                className={cn(
                  'shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
                  active
                    ? chip.activeColor
                    : 'border-stone-200 bg-white text-zinc-600 hover:bg-stone-50 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                )}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white py-12 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/90">
          No problems or opportunities match this filter.
        </div>
      ) : (
        <div className="divide-y divide-stone-100 overflow-hidden rounded-xl border border-stone-200/90 bg-white shadow-[0_1px_3px_rgba(24,24,27,0.04)] dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/90">
          {filtered.map(({ problem, biz, survey, fin, opp }) => (
            <div key={problem.id} className="space-y-2.5 p-4 sm:p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[11px] font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                      {problem.problem_code}
                    </span>
                    <h3 className="text-[15px] font-bold text-zinc-900 dark:text-zinc-50">
                      {problem.title}
                    </h3>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                    <button
                      type="button"
                      onClick={() => biz && navigate(`/businesses/${biz.id}`)}
                      className="inline-flex items-center gap-0.5 font-semibold text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {biz?.business_name ?? 'Unknown Business'}
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                    <span>·</span>
                    <span>{biz?.industry ?? '—'}</span>
                    <span>·</span>
                    <span>{problem.frequency}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant={
                      problem.priority === 'Critical'
                        ? 'rose'
                        : problem.priority === 'High'
                          ? 'amber'
                          : problem.priority === 'Medium'
                            ? 'blue'
                            : 'emerald'
                    }
                  >
                    {problem.priority}
                  </Badge>
                  {opp?.technical_domain && (
                    <Badge variant={getDomainVariant(opp.technical_domain)}>
                      {opp.technical_domain}
                    </Badge>
                  )}
                  <Badge
                    variant={
                      opp?.feasibility_status === 'Feasible'
                        ? 'emerald'
                        : opp?.feasibility_status === 'Infeasible'
                          ? 'rose'
                          : opp?.feasibility_status === 'Needs Research'
                            ? 'amber'
                            : 'neutral'
                    }
                  >
                    {opp?.feasibility_status ?? 'Not Evaluated'}
                  </Badge>
                </div>
              </div>

              <p className="text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                {problem.impact || problem.description}
              </p>

              {opp?.proposed_solution && (
                <div className="rounded-r-lg border-l-3 border-violet-500 bg-violet-50/50 py-1.5 pl-3 pr-3 text-xs text-zinc-700 dark:border-violet-500 dark:bg-violet-950/25 dark:text-zinc-300">
                  <span className="font-bold text-violet-900 dark:text-violet-300">
                    Proposed solution:{' '}
                  </span>
                  {opp.proposed_solution}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <div className="flex flex-wrap gap-4 text-zinc-500 dark:text-zinc-400">
                  <span>
                    Budget:{' '}
                    <span className="tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                      {formatCurrencyINR(
                        fin?.proposed_budget,
                        fin?.proposed_budget_basis
                      )}
                    </span>
                  </span>
                  <span>
                    Proposal interest:{' '}
                    <span className="font-semibold text-zinc-900 dark:text-zinc-200">
                      {survey?.commercial_data?.interestedInProposal ?? 'Unknown'}
                    </span>
                  </span>
                </div>

                {opp && (
                  <Button
                    type="button"
                    size="sm"
                    variant={opp.is_promoted_gig ? 'emerald' : 'secondary'}
                    onClick={() => void handleTogglePromote(opp.id)}
                  >
                    {opp.is_promoted_gig ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Promoted Gig
                      </>
                    ) : (
                      <>
                        <Rocket className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                        Promote to Gig
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
