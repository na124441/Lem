import { useNavigate } from 'react-router-dom';
import { ArrowRight, Trash2 } from 'lucide-react';
import { useLem } from '@/context/LemContext';
import { deleteDraft, updateFollowupStatus } from '@/services/repository';
import { formatDateShort } from '@/lib/utils';
import { Badge, Button, inputBaseClass } from '@/components/ui/Primitives';
import { FOLLOWUP_STATUSES, type FollowupStatus } from '@/types/lem';

export function SurveyHistoryPage() {
  const navigate = useNavigate();
  const { drafts, surveys, businesses, problems, followups, refreshData } = useLem();

  const handleDeleteDraft = async (id: string) => {
    await deleteDraft(id);
    await refreshData();
  };

  const handleFollowupChange = async (followupId: string, status: FollowupStatus) => {
    await updateFollowupStatus(followupId, status);
    await refreshData();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          Survey History & Drafts
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Resume incomplete offline drafts or update follow-up progress.
        </p>
      </div>

      {/* Incomplete Drafts */}
      <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="border-b border-zinc-200 px-4 py-3 text-[13px] font-semibold dark:border-zinc-800">
          Saved Drafts ({drafts.length})
        </div>
        {drafts.length === 0 ? (
          <p className="px-4 py-6 text-xs text-zinc-500">No incomplete drafts saved.</p>
        ) : (
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {drafts.map((d) => (
              <div
                key={d.id}
                className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {d.businessName || 'Untitled Business'}
                    </span>
                    <span className="font-mono text-xs text-zinc-400">
                      {d.businessCode}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                    Step {d.currentStep + 1} of 8 · {d.problems.length} problem(s) · Saved{' '}
                    {formatDateShort(d.updatedAt)}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="accent"
                    onClick={() => navigate(`/survey/draft/${d.id}`)}
                  >
                    Resume
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="Delete draft"
                    onClick={() => void handleDeleteDraft(d.id)}
                  >
                    <Trash2 className="h-4 w-4 text-zinc-400 hover:text-rose-600" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Submitted Surveys */}
      <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="border-b border-zinc-200 px-4 py-3 text-[13px] font-semibold dark:border-zinc-800">
          Submitted Surveys ({surveys.length})
        </div>
        {surveys.length === 0 ? (
          <p className="px-4 py-6 text-xs text-zinc-500">No submitted surveys yet.</p>
        ) : (
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {surveys.map((s) => {
              const biz = businesses.find((b) => b.id === s.business_id);
              const sProblems = problems.filter((p) => p.survey_id === s.id);
              const flw = followups.find((f) => f.survey_id === s.id);

              return (
                <div key={s.id} className="px-4 py-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <button
                        type="button"
                        onClick={() => biz && navigate(`/businesses/${biz.id}`)}
                        className="text-sm font-medium text-zinc-900 hover:text-blue-600 hover:underline dark:text-zinc-100 dark:hover:text-blue-400"
                      >
                        {biz?.business_name ?? 'Unknown Business'}
                      </button>
                      <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                        <span className="tabular-nums">{formatDateShort(s.survey_date)}</span> ·{' '}
                        {sProblems.length} problem{sProblems.length === 1 ? '' : 's'}
                      </div>
                    </div>
                    <Badge variant={s.status === 'Completed' ? 'emerald' : 'amber'}>
                      {s.status}
                    </Badge>
                  </div>

                  {flw && flw.followup_permission && (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2.5 text-xs dark:border-zinc-800/70">
                      <span className="text-zinc-500 dark:text-zinc-400">
                        Follow-up ({flw.contact_preference || 'Any channel'}):
                      </span>
                      <select
                        className={`${inputBaseClass} w-auto min-h-[34px] py-1 text-xs`}
                        value={flw.followup_status}
                        onChange={(e) =>
                          void handleFollowupChange(
                            flw.id,
                            e.target.value as FollowupStatus
                          )
                        }
                      >
                        {FOLLOWUP_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
