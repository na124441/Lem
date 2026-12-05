import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Rocket, Search } from 'lucide-react';
import { useLem } from '@/context/LemContext';
import { togglePromoteGig } from '@/services/repository';
import { exportProblemsAndOpportunities } from '@/services/exportService';
import { formatCurrencyINR, cn } from '@/lib/utils';
import { Badge, Button, Card, inputBaseClass } from '@/components/ui/Primitives';

type QuickFilter =
  | 'all'
  | 'high-priority'
  | 'ai-ml'
  | 'automation'
  | 'web-dev'
  | 'stated-budget'
  | 'needs-followup'
  | 'promoted';

const FILTER_CHIPS: { id: QuickFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'high-priority', label: 'High Priority' },
  { id: 'ai-ml', label: 'AI / ML' },
  { id: 'automation', label: 'Automation' },
  { id: 'web-dev', label: 'Web Development' },
  { id: 'stated-budget', label: 'Stated Budget' },
  { id: 'needs-followup', label: 'Requires Follow-up' },
  { id: 'promoted', label: 'Promoted Gigs' },
];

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
          <h1 className="text-xl font-bold tracking-tight">
            {mode === 'opportunities'
              ? 'Engineering Opportunities'
              : 'Problems & Opportunities'}
          </h1>
          <p className="text-xs text-slate-400">
            {filtered.length} matching records • Convert field pain points into engineering gigs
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
            <Download className="h-4 w-4" />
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
            <Download className="h-4 w-4" />
            Excel
          </Button>
        </div>
      </div>

      {/* Search + Quick Filter Chips */}
      <Card className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            className={`${inputBaseClass} pl-9`}
            placeholder="Search problem title, business name, or solution..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTER_CHIPS.map((chip) => {
            const active = activeFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setActiveFilter(chip.id)}
                className={cn(
                  'min-h-[34px] rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  active
                    ? 'border-indigo-500 bg-indigo-600 text-white'
                    : 'border-slate-700 bg-slate-900/50 text-slate-300 hover:border-slate-500 [.light_&]:border-slate-300 [.light_&]:bg-white [.light_&]:text-slate-700'
                )}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Problem / Opportunity Cards */}
      {filtered.length === 0 ? (
        <Card className="py-10 text-center text-sm text-slate-400">
          No problems or opportunities match this filter.
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map(({ problem, biz, survey, fin, opp }) => (
            <Card key={problem.id} className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="indigo">{problem.problem_code}</Badge>
                    <h3 className="text-sm font-semibold">{problem.title}</h3>
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    <button
                      type="button"
                      onClick={() => biz && navigate(`/businesses/${biz.id}`)}
                      className="font-medium text-indigo-400 hover:underline"
                    >
                      {biz?.business_name ?? 'Unknown Business'}
                    </button>{' '}
                    • {biz?.industry ?? '—'} • {problem.frequency}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant={
                      problem.priority === 'Critical' || problem.priority === 'High'
                        ? 'danger'
                        : problem.priority === 'Medium'
                          ? 'warning'
                          : 'neutral'
                    }
                  >
                    {problem.priority}
                  </Badge>
                  {opp?.technical_domain && (
                    <Badge variant="indigo">{opp.technical_domain}</Badge>
                  )}
                  <Badge
                    variant={
                      opp?.feasibility_status === 'Feasible'
                        ? 'success'
                        : opp?.feasibility_status === 'Infeasible'
                          ? 'danger'
                          : 'neutral'
                    }
                  >
                    {opp?.feasibility_status ?? 'Not Evaluated'}
                  </Badge>
                </div>
              </div>

              <p className="text-xs text-slate-300 [.light_&]:text-slate-700">
                {problem.impact || problem.description}
              </p>

              {opp?.proposed_solution && (
                <div className="rounded-lg border border-slate-800/80 bg-slate-900/40 px-3 py-2 text-xs [.light_&]:border-slate-200 [.light_&]:bg-slate-50">
                  <span className="font-medium text-indigo-300 [.light_&]:text-indigo-700">
                    Proposed Solution:{' '}
                  </span>
                  {opp.proposed_solution}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-2.5 text-xs [.light_&]:border-slate-200">
                <div className="flex flex-wrap gap-4 text-slate-400">
                  <span>
                    Budget:{' '}
                    <strong className="text-slate-200 [.light_&]:text-slate-800">
                      {formatCurrencyINR(
                        fin?.proposed_budget,
                        fin?.proposed_budget_basis
                      )}
                    </strong>
                  </span>
                  <span>
                    Proposal Interest:{' '}
                    <strong className="text-slate-200 [.light_&]:text-slate-800">
                      {survey?.commercial_data?.interestedInProposal ?? 'Unknown'}
                    </strong>
                  </span>
                </div>

                {opp && (
                  <Button
                    type="button"
                    size="sm"
                    variant={opp.is_promoted_gig ? 'primary' : 'secondary'}
                    onClick={() => void handleTogglePromote(opp.id)}
                  >
                    <Rocket className="h-3.5 w-3.5" />
                    {opp.is_promoted_gig ? 'Promoted Gig' : 'Promote to Gig'}
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
