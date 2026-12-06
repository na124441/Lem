import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Save } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  fetchEngineerApplications,
  fetchMyBookmarks,
  toggleGigBookmark,
  updateApplicationStatus,
  updateGigApplication,
} from '@/services/marketplaceService';
import { formatDateShort } from '@/lib/utils';
import type { GigApplication, MarketplaceGig } from '@/types/marketplace';
import {
  Badge,
  Button,
  Card,
  FieldLabel,
  inputBaseClass,
  textareaBaseClass,
} from '@/components/ui/Primitives';
import { GigCard } from '@/components/marketplace/GigCard';

export function EngineerSavedPage() {
  const { profile } = useAuth();
  const [gigs, setGigs] = useState<MarketplaceGig[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    fetchMyBookmarks(profile.id).then((res) => {
      setGigs(res);
      setLoading(false);
    });
  }, [profile]);

  const handleUnbookmark = async (gigId: string) => {
    if (!profile) return;
    await toggleGigBookmark(profile.id, gigId);
    setGigs((prev) => prev.filter((g) => g.id !== gigId));
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Saved Gigs</h1>
      {loading ? (
        <Card className="py-10 text-center text-xs text-zinc-500">Loading...</Card>
      ) : gigs.length === 0 ? (
        <Card className="py-10 text-center text-sm text-zinc-500">
          No saved gigs yet. Bookmark gigs while exploring to compare them here.
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {gigs.map((g) => (
            <GigCard
              key={g.id}
              gig={g}
              isBookmarked
              onToggleBookmark={handleUnbookmark}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function EngineerApplicationsPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [apps, setApps] = useState<GigApplication[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editSolution, setEditSolution] = useState('');
  const [editApproach, setEditApproach] = useState('');
  const [editBudget, setEditBudget] = useState('');
  const [editDuration, setEditDuration] = useState('');

  const load = useCallback(async () => {
    if (!profile) return;
    const res = await fetchEngineerApplications(profile.id);
    setApps(res);
    setLoading(false);
  }, [profile]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleWithdraw = async (id: string) => {
    await updateApplicationStatus(id, 'Withdrawn');
    await load();
  };

  const startEdit = (app: GigApplication) => {
    setEditingId(app.id);
    setEditSolution(app.proposed_solution);
    setEditApproach(app.technical_approach);
    setEditBudget(app.proposed_budget ? String(app.proposed_budget) : '');
    setEditDuration(app.proposed_duration ?? '');
  };

  const saveEdit = async (id: string) => {
    await updateGigApplication(id, {
      proposed_solution: editSolution,
      technical_approach: editApproach,
      proposed_budget: editBudget ? Number(editBudget) : null,
      proposed_duration: editDuration,
    });
    setEditingId(null);
    await load();
  };

  return (
    <div className="space-y-4 pb-10">
      <h1 className="text-xl font-bold">My Engineering Proposals</h1>
      {loading ? (
        <Card className="py-10 text-center text-xs text-zinc-500">Loading...</Card>
      ) : apps.length === 0 ? (
        <Card className="py-10 text-center space-y-3">
          <p className="text-sm text-zinc-500">You haven&apos;t submitted any proposals yet.</p>
          <Button size="sm" variant="accent" onClick={() => navigate('/gigs')}>
            Explore Open Gigs
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {apps.map((app) => {
            const canEdit = ['Draft', 'Submitted', 'Under Review'].includes(app.status);
            const isEditing = editingId === app.id;
            return (
              <Card key={app.id} className="space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <button
                      type="button"
                      onClick={() => app.gig && navigate(`/gigs/${app.gig.id}`)}
                      className="text-base font-bold hover:text-[#CCF033] hover:underline"
                    >
                      {app.gig?.published_title ?? 'Marketplace Gig'}
                    </button>
                    <div className="mt-0.5 text-xs text-zinc-500 dark:text-[#9ca396]">
                      Submitted {formatDateShort(app.created_at)}
                      {app.proposed_budget
                        ? ` · ₹${app.proposed_budget.toLocaleString('en-IN')}`
                        : ''}
                      {app.proposed_duration ? ` · ${app.proposed_duration}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {app.admin_review_status && app.admin_review_status !== 'Pending' && (
                      <Badge variant="mint">LEM: {app.admin_review_status}</Badge>
                    )}
                    <Badge
                      variant={
                        app.status === 'Accepted'
                          ? 'lime'
                          : app.status === 'Shortlisted'
                            ? 'mint'
                            : app.status === 'Rejected' || app.status === 'Withdrawn'
                              ? 'rose'
                              : 'warning'
                      }
                    >
                      {app.status}
                    </Badge>
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-2.5 rounded-2xl border border-black/10 p-3 dark:border-white/10">
                    <div>
                      <FieldLabel>Proposed Solution</FieldLabel>
                      <textarea
                        rows={2}
                        className={textareaBaseClass}
                        value={editSolution}
                        onChange={(e) => setEditSolution(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel>Technical Approach</FieldLabel>
                      <textarea
                        rows={2}
                        className={textareaBaseClass}
                        value={editApproach}
                        onChange={(e) => setEditApproach(e.target.value)}
                      />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="number"
                        className={inputBaseClass}
                        placeholder="Quoted INR"
                        value={editBudget}
                        onChange={(e) => setEditBudget(e.target.value)}
                      />
                      <input
                        type="text"
                        className={inputBaseClass}
                        placeholder="Timeline"
                        value={editDuration}
                        onChange={(e) => setEditDuration(e.target.value)}
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="accent" onClick={() => void saveEdit(app.id)}>
                        <Save className="h-3.5 w-3.5" />
                        Save Proposal
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-zinc-600 dark:text-[#9ca396]">
                    {app.proposed_solution}
                  </p>
                )}

                {['Submitted', 'Under Review', 'Shortlisted'].includes(app.status) && !isEditing && (
                  <div className="flex flex-wrap justify-end gap-2">
                    {canEdit && (
                      <Button size="sm" variant="mint" onClick={() => startEdit(app)}>
                        <Pencil className="h-3.5 w-3.5" />
                        Edit Proposal
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void handleWithdraw(app.id)}
                    >
                      Withdraw Proposal
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
