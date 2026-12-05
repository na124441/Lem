import { useNavigate } from 'react-router-dom';
import { ArrowRight, Trash2 } from 'lucide-react';
import { useLem } from '@/context/LemContext';
import { deleteDraft, updateFollowupStatus } from '@/services/repository';
import { formatDateShort } from '@/lib/utils';
import { Badge, Button, Card, inputBaseClass } from '@/components/ui/Primitives';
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
        <h1 className="text-xl font-bold tracking-tight">Survey History & Drafts</h1>
        <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
          Resume incomplete offline drafts or update follow-up progress.
        </p>
      </div>

      {/* Incomplete Drafts */}
      <Card className="p-0 overflow-hidden">
        <div className="border-b border-black/8 px-5 py-3 text-[13px] font-bold dark:border-white/8">
          Saved Drafts ({drafts.length})
        </div>
        {drafts.length === 0 ? (
          <p className="px-5 py-6 text-xs text-zinc-500">No incomplete drafts saved.</p>
        ) : (
          <div className="divide-y divide-black/6 dark:divide-white/8">
            {drafts.map((d) => (
              <div
                key={d.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold">
                      {d.businessName || 'Untitled Business'}
                    </span>
                    <Badge variant="warning">{d.businessCode}</Badge>
                  </div>
                  <div className="mt-0.5 text-xs text-zinc-500 dark:text-[#9ca396]">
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
                    <Trash2 className="h-4 w-4 text-zinc-400 hover:text-[#EF4444]" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Submitted Surveys */}
      <Card className="p-0 overflow-hidden">
        <div className="border-b border-black/8 px-5 py-3 text-[13px] font-bold dark:border-white/8">
          Submitted Surveys ({surveys.length})
        </div>
        {surveys.length === 0 ? (
          <p className="px-5 py-6 text-xs text-zinc-500">No submitted surveys yet.</p>
        ) : (
          <div className="divide-y divide-black/6 dark:divide-white/8">
            {surveys.map((s) => {
              const biz = businesses.find((b) => b.id === s.business_id);
              const sProblems = problems.filter((p) => p.survey_id === s.id);
              const flw = followups.find((f) => f.survey_id === s.id);

              return (
                <div key={s.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <button
                        type="button"
                        onClick={() => biz && navigate(`/businesses/${biz.id}`)}
                        className="text-sm font-bold hover:text-[#CCF033] hover:underline"
                      >
                        {biz?.business_name ?? 'Unknown Business'}
                      </button>
                      <div className="mt-0.5 text-xs text-zinc-500 dark:text-[#9ca396]">
                        <span className="tabular-nums">{formatDateShort(s.survey_date)}</span> ·{' '}
                        {sProblems.length} problem{sProblems.length === 1 ? '' : 's'}
                      </div>
                    </div>
                    <Badge variant={s.status === 'Completed' ? 'mint' : 'warning'}>
                      {s.status}
                    </Badge>
                  </div>

                  {flw && flw.followup_permission && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-black/6 pt-2.5 text-xs dark:border-white/8">
                      <span className="text-zinc-500 dark:text-[#9ca396]">
                        Follow-up ({flw.contact_preference || 'Any channel'}):
                      </span>
                      <select
                        className={`${inputBaseClass} w-auto min-h-[36px] py-1 text-xs`}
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
      </Card>
    </div>
  );
}
