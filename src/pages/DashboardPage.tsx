import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  FileText,
  Flame,
  Lightbulb,
  Plus,
} from 'lucide-react';
import { useLem } from '@/context/LemContext';
import { formatDateShort } from '@/lib/utils';
import { Badge, Button, Card } from '@/components/ui/Primitives';

export function DashboardPage() {
  const navigate = useNavigate();
  const { loading, metrics, surveys, businesses, problems, drafts } = useLem();

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-zinc-400">
        Loading field workspace...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            Field Research Studio
          </h1>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-[#9ca396]">
            Knowledge Park 2 (KP2), Greater Noida · Live BTNA intelligence
          </p>
        </div>

        <Button
          size="md"
          variant="accent"
          onClick={() => navigate('/survey/new')}
          className="w-full sm:w-auto"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          Start New BTNA
        </Button>
      </div>

      {/* Unfinished Drafts Banner */}
      {drafts.length > 0 && (
        <div className="flex flex-col gap-2 rounded-[22px] border border-[#FACC15]/40 bg-[#FACC15]/15 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-[13px]">
            <span className="font-bold text-amber-900 dark:text-[#FACC15]">
              {drafts.length} draft assessment{drafts.length > 1 ? 's' : ''} saved
            </span>
            <span className="ml-2 text-amber-800/80 dark:text-zinc-300">
              {drafts[0].businessName || 'Untitled Business'} — Step{' '}
              {drafts[0].currentStep + 1} of 8
            </span>
          </div>
          <Button
            size="sm"
            variant="accent"
            onClick={() => navigate(`/survey/draft/${drafts[0].id}`)}
          >
            Resume draft
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {/* Bento 8-Metric Grid (Crisp White + Soft Mint + Matte Obsidian) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {/* Hero White Card */}
        <Card tone="white" className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-600">Businesses Surveyed</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#111310] text-[#CCF033]">
              <Building2 className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="tabular-nums text-3xl font-bold tracking-tight text-[#111310]">
              {metrics.totalBusinesses}
            </span>
            <Badge variant="lime">Directory</Badge>
          </div>
        </Card>

        {/* Soft Mint Card */}
        <Card tone="mint" className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#111310]/80">Surveyed Today</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#111310]">
              <CalendarCheck className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="tabular-nums text-3xl font-bold tracking-tight text-[#111310]">
              {metrics.surveyedToday}
            </span>
            <span className="text-[11px] font-bold text-[#111310]/70">Today</span>
          </div>
        </Card>

        {/* Matte Obsidian Card - Problems */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-500 dark:text-[#9ca396]">
              Operational Problems
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FACC15]/20 text-[#FACC15]">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="tabular-nums text-3xl font-bold tracking-tight">
              {metrics.totalProblems}
            </span>
            <Badge variant="warning">Captured</Badge>
          </div>
        </Card>

        {/* Matte Obsidian Card - High Priority */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-500 dark:text-[#9ca396]">
              High / Critical
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EF4444]/20 text-[#EF4444]">
              <Flame className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="tabular-nums text-3xl font-bold tracking-tight">
              {metrics.highPriorityProblems}
            </span>
            <Badge variant="rose">Urgent</Badge>
          </div>
        </Card>

        {/* Opportunities */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-500 dark:text-[#9ca396]">
              Opportunities
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#CCF033]/20 text-[#CCF033]">
              <Lightbulb className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="tabular-nums text-2xl font-bold tracking-tight">
              {metrics.potentialOpportunities}
            </span>
            <span className="text-[11px] text-zinc-500 dark:text-[#9ca396]">feasible</span>
          </div>
        </Card>

        {/* Proposal Interest */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-500 dark:text-[#9ca396]">
              Proposal Interest
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#CBE6D4]/20 text-[#CBE6D4]">
              <FileText className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="tabular-nums text-2xl font-bold tracking-tight">
              {metrics.interestedInProposals}
            </span>
            <span className="text-[11px] text-zinc-500 dark:text-[#9ca396]">warm leads</span>
          </div>
        </Card>

        {/* Follow-up Tasks */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-500 dark:text-[#9ca396]">
              Follow-up Tasks
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FACC15]/20 text-[#FACC15]">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="tabular-nums text-2xl font-bold tracking-tight">
              {metrics.pendingFollowups}
            </span>
            <span className="text-[11px] text-zinc-500 dark:text-[#9ca396]">pending</span>
          </div>
        </Card>

        {/* Completion Rate */}
        <Card tone="lime" className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#111310]/80">Completion Rate</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#111310] text-[#CCF033]">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="tabular-nums text-2xl font-bold tracking-tight text-[#111310]">
              {metrics.completionRate}%
            </span>
            <span className="tabular-nums text-[11px] font-bold text-[#111310]/75">
              {metrics.completedSurveys}/{metrics.totalSurveys}
            </span>
          </div>
        </Card>
      </div>

      {/* Recent Activity Bento */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Recent Surveys */}
        <Card className="p-0 overflow-hidden">
          <div className="flex items-center justify-between border-b border-black/8 px-5 py-3.5 dark:border-white/8">
            <h2 className="text-sm font-bold">Recent Surveys</h2>
            <button
              type="button"
              onClick={() => navigate('/history')}
              className="rounded-full bg-[#CBE6D4] px-3 py-1 text-[11px] font-bold text-[#111310] hover:bg-[#bdddca]"
            >
              View all →
            </button>
          </div>

          {surveys.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-zinc-500">
              No surveys recorded yet. Tap Start New BTNA above.
            </div>
          ) : (
            <div className="divide-y divide-black/6 dark:divide-white/8">
              {surveys.slice(0, 5).map((s) => {
                const biz = businesses.find((b) => b.id === s.business_id);
                const pCount = problems.filter((p) => p.survey_id === s.id).length;
                return (
                  <div
                    key={s.id}
                    onClick={() => biz && navigate(`/businesses/${biz.id}`)}
                    className="flex cursor-pointer items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-bold">
                        {biz?.business_name ?? 'Unknown Business'}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-zinc-500 dark:text-[#9ca396]">
                        <span className="tabular-nums">{formatDateShort(s.survey_date)}</span>
                        <span>·</span>
                        <span>
                          {pCount} problem{pCount === 1 ? '' : 's'}
                        </span>
                      </div>
                    </div>
                    <Badge
                      variant={
                        s.status === 'Completed'
                          ? 'mint'
                          : s.status === 'Follow-up Required'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {s.status}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Latest Problems */}
        <Card className="p-0 overflow-hidden">
          <div className="flex items-center justify-between border-b border-black/8 px-5 py-3.5 dark:border-white/8">
            <h2 className="text-sm font-bold">My Last Problems</h2>
            <button
              type="button"
              onClick={() => navigate('/problems')}
              className="rounded-full bg-[#CCF033] px-3 py-1 text-[11px] font-bold text-[#111310] hover:bg-[#d8f654]"
            >
              Browse all →
            </button>
          </div>

          {problems.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-zinc-500">
              No operational problems captured yet.
            </div>
          ) : (
            <div className="divide-y divide-black/6 dark:divide-white/8">
              {problems.slice(0, 5).map((p) => {
                const biz = businesses.find((b) => b.id === p.business_id);
                return (
                  <div
                    key={p.id}
                    onClick={() => navigate('/problems')}
                    className="flex cursor-pointer items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-black/8 px-2 py-0.5 text-[10px] font-bold text-zinc-600 dark:bg-white/10 dark:text-[#CBE6D4]">
                          {p.problem_code}
                        </span>
                        <span className="truncate text-[13px] font-bold">{p.title}</span>
                      </div>
                      <div className="mt-0.5 truncate text-xs text-zinc-500 dark:text-[#9ca396]">
                        {biz?.business_name ?? '—'} · {p.frequency}
                      </div>
                    </div>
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
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
