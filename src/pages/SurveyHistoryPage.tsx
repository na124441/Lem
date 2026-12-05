import { useNavigate } from 'react-router-dom';
import { Play, Trash2 } from 'lucide-react';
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
        <p className="text-xs text-slate-400">
          Resume incomplete offline drafts or manage completed assessments and follow-ups.
        </p>
      </div>

      {/* Incomplete Drafts */}
      <Card className="space-y-3">
        <h2 className="text-sm font-semibold">Saved Drafts ({drafts.length})</h2>
        {drafts.length === 0 ? (
          <p className="text-xs text-slate-400">No incomplete drafts saved.</p>
        ) : (
          <div className="space-y-2.5">
            {drafts.map((d) => (
              <div
                key={d.id}
                className="flex flex-col gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="text-sm font-medium">
                    {d.businessName || 'Untitled Business'}{' '}
                    <span className="text-xs text-slate-400">({d.businessCode})</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    Step {d.currentStep + 1} of 8 • {d.problems.length} problem(s) • Saved{' '}
                    {formatDateShort(d.updatedAt)}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => navigate(`/survey/draft/${d.id}`)}
                  >
                    <Play className="h-3.5 w-3.5" />
                    Resume
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void handleDeleteDraft(d.id)}
                  >
                    <Trash2 className="h-4 w-4 text-rose-400" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Submitted Surveys */}
      <Card className="space-y-3">
        <h2 className="text-sm font-semibold">
          Completed & Submitted Surveys ({surveys.length})
        </h2>
        {surveys.length === 0 ? (
          <p className="text-xs text-slate-400">No submitted surveys yet.</p>
        ) : (
          <div className="space-y-3">
            {surveys.map((s) => {
              const biz = businesses.find((b) => b.id === s.business_id);
              const sProblems = problems.filter((p) => p.survey_id === s.id);
              const flw = followups.find((f) => f.survey_id === s.id);

              return (
                <div
                  key={s.id}
                  className="rounded-lg border border-slate-800/80 bg-slate-900/40 p-3.5 [.light_&]:border-slate-200 [.light_&]:bg-slate-50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <button
                        type="button"
                        onClick={() => biz && navigate(`/businesses/${biz.id}`)}
                        className="text-sm font-semibold text-indigo-400 hover:underline"
                      >
                        {biz?.business_name ?? 'Unknown Business'}
                      </button>
                      <div className="text-xs text-slate-400">
                        {formatDateShort(s.survey_date)} • {sProblems.length} problem
                        {sProblems.length === 1 ? '' : 's'}
                      </div>
                    </div>
                    <Badge variant={s.status === 'Completed' ? 'success' : 'warning'}>
                      {s.status}
                    </Badge>
                  </div>

                  {flw && flw.followup_permission && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/60 pt-2.5 text-xs [.light_&]:border-slate-200">
                      <span className="text-slate-400">
                        Follow-up ({flw.contact_preference || 'Any'}):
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
