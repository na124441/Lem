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
import { Badge, Button } from '@/components/ui/Primitives';

export function DashboardPage() {
  const navigate = useNavigate();
  const { loading, metrics, surveys, businesses, problems, drafts } = useLem();

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-zinc-500">
        Loading field records...
      </div>
    );
  }

  const statItems = [
    {
      label: 'Businesses surveyed',
      value: metrics.totalBusinesses,
      icon: Building2,
      iconBg: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
      borderTop: 'border-t-blue-500',
    },
    {
      label: 'Surveyed today',
      value: metrics.surveyedToday,
      icon: CalendarCheck,
      iconBg: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400',
      borderTop: 'border-t-teal-500',
    },
    {
      label: 'Operational problems',
      value: metrics.totalProblems,
      icon: AlertTriangle,
      iconBg: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
      borderTop: 'border-t-amber-500',
    },
    {
      label: 'High / Critical priority',
      value: metrics.highPriorityProblems,
      icon: Flame,
      iconBg: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
      borderTop: 'border-t-rose-500',
    },
    {
      label: 'Engineering opportunities',
      value: metrics.potentialOpportunities,
      icon: Lightbulb,
      iconBg: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400',
      borderTop: 'border-t-violet-500',
    },
    {
      label: 'Proposal interest',
      value: metrics.interestedInProposals,
      icon: FileText,
      iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
      borderTop: 'border-t-emerald-500',
    },
    {
      label: 'Open follow-ups',
      value: metrics.pendingFollowups,
      icon: Clock,
      iconBg: 'bg-orange-50 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400',
      borderTop: 'border-t-orange-500',
    },
    {
      label: 'Completion rate',
      value: `${metrics.completionRate}%`,
      note: `${metrics.completedSurveys} of ${metrics.totalSurveys}`,
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
      borderTop: 'border-t-emerald-500',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-2xl">
            Field Research Overview
          </h1>
          <p className="mt-0.5 text-[13px] text-zinc-500 dark:text-zinc-400">
            Live BTNA metrics persisted across Knowledge Park 2, Greater Noida.
          </p>
        </div>

        <Button
          size="md"
          variant="accent"
          onClick={() => navigate('/survey/new')}
          className="w-full sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          Start New BTNA
        </Button>
      </div>

      {/* Draft Resume Strip */}
      {drafts.length > 0 && (
        <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900/50 dark:bg-amber-950/30">
          <div className="text-[13px]">
            <span className="font-bold text-amber-900 dark:text-amber-200">
              {drafts.length} draft assessment{drafts.length > 1 ? 's' : ''} in progress
            </span>
            <span className="ml-2 text-amber-800/80 dark:text-amber-300/80">
              {drafts[0].businessName || 'Untitled Business'} — Step{' '}
              {drafts[0].currentStep + 1} of 8
            </span>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => navigate(`/survey/draft/${drafts[0].id}`)}
          >
            Resume draft
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {/* Color-Accented KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {statItems.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className={`rounded-xl border border-stone-200/90 border-t-2 ${item.borderTop} bg-white p-4 shadow-[0_1px_3px_rgba(24,24,27,0.04)] dark:border-zinc-800 dark:bg-zinc-900/90`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  {item.label}
                </span>
                <span
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${item.iconBg}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="tabular-nums text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                  {item.value}
                </span>
                {item.note && (
                  <span className="tabular-nums text-xs text-zinc-500 dark:text-zinc-400">
                    ({item.note})
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Activity */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Recent Surveys */}
        <section className="overflow-hidden rounded-xl border border-stone-200/90 bg-white shadow-[0_1px_3px_rgba(24,24,27,0.04)] dark:border-zinc-800 dark:bg-zinc-900/90">
          <div className="flex items-center justify-between border-b border-stone-200 bg-blue-50/40 px-4 py-3 dark:border-zinc-800 dark:bg-blue-950/20">
            <h2 className="text-[13px] font-bold text-zinc-900 dark:text-zinc-100">
              Recent Surveys
            </h2>
            <button
              type="button"
              onClick={() => navigate('/history')}
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              View all →
            </button>
          </div>

          {surveys.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-zinc-500">
              No surveys recorded yet. Start your first BTNA above.
            </div>
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-zinc-800">
              {surveys.slice(0, 6).map((s) => {
                const biz = businesses.find((b) => b.id === s.business_id);
                const pCount = problems.filter((p) => p.survey_id === s.id).length;
                return (
                  <div
                    key={s.id}
                    onClick={() => biz && navigate(`/businesses/${biz.id}`)}
                    className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-stone-50/80 dark:hover:bg-zinc-800/40"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">
                        {biz?.business_name ?? 'Unknown Business'}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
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
                          ? 'emerald'
                          : s.status === 'Follow-up Required'
                            ? 'amber'
                            : 'blue'
                      }
                    >
                      {s.status}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Latest Problems */}
        <section className="overflow-hidden rounded-xl border border-stone-200/90 bg-white shadow-[0_1px_3px_rgba(24,24,27,0.04)] dark:border-zinc-800 dark:bg-zinc-900/90">
          <div className="flex items-center justify-between border-b border-stone-200 bg-rose-50/40 px-4 py-3 dark:border-zinc-800 dark:bg-rose-950/20">
            <h2 className="text-[13px] font-bold text-zinc-900 dark:text-zinc-100">
              Identified Operational Problems
            </h2>
            <button
              type="button"
              onClick={() => navigate('/problems')}
              className="text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
            >
              Browse all →
            </button>
          </div>

          {problems.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-zinc-500">
              No operational problems captured yet.
            </div>
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-zinc-800">
              {problems.slice(0, 6).map((p) => {
                const biz = businesses.find((b) => b.id === p.business_id);
                return (
                  <div
                    key={p.id}
                    onClick={() => navigate('/problems')}
                    className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-stone-50/80 dark:hover:bg-zinc-800/40"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                          {p.problem_code}
                        </span>
                        <span className="truncate text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">
                          {p.title}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                        {biz?.business_name ?? '—'} · {p.frequency}
                      </div>
                    </div>
                    <Badge
                      variant={
                        p.priority === 'Critical'
                          ? 'rose'
                          : p.priority === 'High'
                            ? 'amber'
                            : p.priority === 'Medium'
                              ? 'blue'
                              : 'emerald'
                      }
                    >
                      {p.priority}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
