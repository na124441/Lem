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
  Card,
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
  { id: 'all', label: 'All', activeColor: 'bg-[#CBE6D4] text-[#111310] border-[#b3d4be]' },
  { id: 'high-priority', label: 'High Priority', activeColor: 'bg-[#EF4444] text-white border-[#dc2626]' },
  { id: 'ai-ml', label: 'AI / ML', activeColor: 'bg-[#CCF033] text-[#111310] border-[#b8dc24]' },
  { id: 'automation', label: 'Automation', activeColor: 'bg-[#CBE6D4] text-[#111310] border-[#b3d4be]' },
  { id: 'web-dev', label: 'Web Dev', activeColor: 'bg-white text-[#111310] border-white' },
  { id: 'stated-budget', label: 'Stated Budget', activeColor: 'bg-[#CCF033] text-[#111310] border-[#b8dc24]' },
  { id: 'needs-followup', label: 'Follow-up', activeColor: 'bg-[#FACC15] text-[#111310] border-[#eab308]' },
  { id: 'promoted', label: 'Promoted Gigs', activeColor: 'bg-[#CCF033] text-[#111310] border-[#b8dc24]' },
];

function getDomainVariant(domain?: string | null): BadgeVariant {
  switch (domain) {
    case 'AI / ML':
      return 'lime';
    case 'Automation':
      return 'mint';
    case 'Web Development':
      return 'blue';
    case 'Hardware / IoT':
      return 'warning';
    case 'Cybersecurity':
      return 'rose';
    default:
      return 'violet';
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
          <h1 className="text-xl font-bold tracking-tight">
            {mode === 'opportunities'
              ? 'Engineering Opportunities'
              : 'Problems & Opportunities'}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
            {filtered.length} record{filtered.length === 1 ? '' : 's'} · Convert validated
            pain points into engineering gigs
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
            <Download className="h-3.5 w-3.5" />
            CSV
          </Button>
          <Button
            variant="mint"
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
            <Download className="h-3.5 w-3.5" />
            Excel
          </Button>
        </div>
      </div>

      {/* Search + Pill Filters */}
      <div className="space-y-3">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-zinc-400" />
          <input
            type="search"
            className={`${inputBaseClass} pl-10`}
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
                  'shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors',
                  active
                    ? chip.activeColor
                    : 'border-black/10 bg-white text-zinc-700 hover:bg-black/5 dark:border-white/12 dark:bg-[#1B1E19] dark:text-zinc-300 dark:hover:bg-[#232720]'
                )}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="py-12 text-center text-sm text-zinc-500">
          No problems or opportunities match this filter.
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map(({ problem, biz, survey, fin, opp }) => (
            <Card key={problem.id} className="flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="rounded-full bg-black/8 px-2 py-0.5 text-[10px] font-bold text-zinc-600 dark:bg-white/10 dark:text-[#CBE6D4]">
                      {problem.problem_code}
                    </span>
                    <h3 className="mt-1.5 text-[15px] font-bold leading-snug">
                      {problem.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => biz && navigate(`/businesses/${biz.id}`)}
                      className="mt-0.5 inline-flex items-center gap-0.5 text-xs font-bold text-[#CCF033] hover:underline [.light_&]:text-blue-700"
                    >
                      {biz?.business_name ?? 'Unknown Business'}
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <Badge
                      variant={
                        problem.priority === 'Critical'
                          ? 'rose'
                          : problem.priority === 'High'
                            ? 'warning'
                            : problem.priority === 'Medium'
                              ? 'mint'
                              : 'lime'
                      }
                    >
                      {problem.priority}
                    </Badge>
                    {opp?.technical_domain && (
                      <Badge variant={getDomainVariant(opp.technical_domain)}>
                        {opp.technical_domain}
                      </Badge>
                    )}
                  </div>
                </div>

                <p className="text-[13px] leading-relaxed text-zinc-600 dark:text-[#9ca396]">
                  {problem.impact || problem.description}
                </p>

                {opp?.proposed_solution && (
                  <div className="rounded-2xl bg-[#CBE6D4]/15 px-3 py-2 text-xs text-zinc-700 dark:text-[#CBE6D4]">
                    <span className="font-bold">Solution: </span>
                    {opp.proposed_solution}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/8 pt-3 text-xs dark:border-white/8">
                <div className="flex flex-wrap gap-3 text-zinc-500 dark:text-[#9ca396]">
                  <span>
                    Budget:{' '}
                    <strong className="tabular-nums text-zinc-900 dark:text-[#CCF033]">
                      {formatCurrencyINR(
                        fin?.proposed_budget,
                        fin?.proposed_budget_basis
                      )}
                    </strong>
                  </span>
                  <span>
                    Interest:{' '}
                    <strong className="text-zinc-900 dark:text-white">
                      {survey?.commercial_data?.interestedInProposal ?? 'Unknown'}
                    </strong>
                  </span>
                </div>

                {opp && (
                  <Button
                    type="button"
                    size="sm"
                    variant={opp.is_promoted_gig ? 'accent' : 'secondary'}
                    onClick={() => void handleTogglePromote(opp.id)}
                  >
                    {opp.is_promoted_gig ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Promoted Gig
                      </>
                    ) : (
                      <>
                        <Rocket className="h-3.5 w-3.5" />
                        Promote to Gig
                      </>
                    )}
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
