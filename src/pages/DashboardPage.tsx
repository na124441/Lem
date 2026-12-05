import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ClipboardPlus,
  Clock,
  FileText,
  Lightbulb,
  TrendingUp,
} from 'lucide-react';
import { useLem } from '@/context/LemContext';
import { formatDateShort } from '@/lib/utils';
import { Badge, Button, Card } from '@/components/ui/Primitives';

export function DashboardPage() {
  const navigate = useNavigate();
  const { loading, metrics, surveys, businesses, problems, drafts } = useLem();

  if (loading) {
    return <div className="p-6 text-sm text-slate-400">Loading field intelligence...</div>;
  }

  const statCards = [
    {
      label: 'Businesses Surveyed',
      value: metrics.totalBusinesses,
      icon: Building2,
      accent: 'text-indigo-400',
    },
    {
      label: 'Surveyed Today',
      value: metrics.surveyedToday,
      icon: CalendarCheck,
      accent: 'text-emerald-400',
    },
    {
      label: 'Operational Problems',
      value: metrics.totalProblems,
      icon: AlertTriangle,
      accent: 'text-amber-400',
    },
    {
      label: 'High-Priority Problems',
      value: metrics.highPriorityProblems,
      icon: TrendingUp,
      accent: 'text-rose-400',
    },
    {
      label: 'Engineering Opportunities',
      value: metrics.potentialOpportunities,
      icon: Lightbulb,
      accent: 'text-indigo-400',
    },
    {
      label: 'Proposal Interest',
      value: metrics.interestedInProposals,
      icon: FileText,
      accent: 'text-emerald-400',
    },
    {
      label: 'Follow-up Tasks',
      value: metrics.pendingFollowups,
      icon: Clock,
      accent: 'text-amber-400',
    },
    {
      label: 'Completion Rate',
      value: `${metrics.completionRate}%`,
      sub: `${metrics.completedSurveys}/${metrics.totalSurveys} surveys`,
      icon: CheckCircle2,
      accent: 'text-emerald-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Prominent CTA */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            Field Research Dashboard
          </h1>
          <p className="text-xs text-slate-400 sm:text-sm">
            Knowledge Park 2 (KP2), Greater Noida — Business Technical Need Assessments
          </p>
        </div>

        <Button
          size="lg"
          onClick={() => navigate('/survey/new')}
          className="w-full sm:w-auto shadow-sm"
        >
          <ClipboardPlus className="h-5 w-5" />
          + Start New BTNA
        </Button>
      </div>

      {/* In-progress drafts banner */}
      {drafts.length > 0 && (
        <Card className="border-amber-500/30 bg-amber-500/5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-semibold text-amber-300">
                {drafts.length} Incomplete Survey Draft{drafts.length > 1 ? 's' : ''}
              </div>
              <div className="text-xs text-slate-400">
                Latest: {drafts[0].businessName || 'Untitled Business'} (Step{' '}
                {drafts[0].currentStep + 1} of 8)
              </div>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => navigate(`/survey/draft/${drafts[0].id}`)}
            >
              Resume Draft
            </Button>
          </div>
        </Card>
      )}

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {statCards.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-400">{item.label}</span>
                <Icon className={`h-4 w-4 ${item.accent}`} />
              </div>
              <div className="mt-2 text-2xl font-bold tracking-tight">{item.value}</div>
              {item.sub && <div className="mt-0.5 text-[11px] text-slate-400">{item.sub}</div>}
            </Card>
          );
        })}
      </div>

      {/* Recent Activity */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Recent Surveys</h2>
            <button
              type="button"
              onClick={() => navigate('/history')}
              className="text-xs text-indigo-400 hover:underline"
            >
              View all
            </button>
          </div>

          {surveys.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              No surveys recorded yet. Tap + Start New BTNA to begin.
            </p>
          ) : (
            <div className="space-y-2.5">
              {surveys.slice(0, 5).map((s) => {
                const biz = businesses.find((b) => b.id === s.business_id);
                const pCount = problems.filter((p) => p.survey_id === s.id).length;
                return (
                  <div
                    key={s.id}
                    onClick={() => biz && navigate(`/businesses/${biz.id}`)}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-800/70 bg-slate-900/40 p-3 hover:border-indigo-500/50 [.light_&]:border-slate-200 [.light_&]:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">
                        {biz?.business_name ?? 'Unknown Business'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {formatDateShort(s.survey_date)} • {pCount} problem
                        {pCount === 1 ? '' : 's'}
                      </div>
                    </div>
                    <Badge
                      variant={
                        s.status === 'Completed'
                          ? 'success'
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

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Latest Identified Problems</h2>
            <button
              type="button"
              onClick={() => navigate('/problems')}
              className="text-xs text-indigo-400 hover:underline"
            >
              Browse all
            </button>
          </div>

          {problems.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              No operational problems captured yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {problems.slice(0, 5).map((p) => {
                const biz = businesses.find((b) => b.id === p.business_id);
                return (
                  <div
                    key={p.id}
                    onClick={() => navigate('/problems')}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-800/70 bg-slate-900/40 p-3 hover:border-indigo-500/50 [.light_&]:border-slate-200 [.light_&]:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{p.title}</div>
                      <div className="truncate text-xs text-slate-400">
                        {biz?.business_name ?? '—'} • {p.frequency}
                      </div>
                    </div>
                    <Badge
                      variant={
                        p.priority === 'Critical' || p.priority === 'High'
                          ? 'danger'
                          : p.priority === 'Medium'
                            ? 'warning'
                            : 'neutral'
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
