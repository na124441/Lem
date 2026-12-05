import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import {
  fetchEngineerApplications,
  fetchMyBookmarks,
  toggleGigBookmark,
  updateApplicationStatus,
} from '@/services/marketplaceService';
import { formatDateShort } from '@/lib/utils';
import type { GigApplication, MarketplaceGig } from '@/types/marketplace';
import { Badge, Button, Card } from '@/components/ui/Primitives';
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

  const load = async () => {
    if (!profile) return;
    const res = await fetchEngineerApplications(profile.id);
    setApps(res);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, [profile]);

  const handleWithdraw = async (id: string) => {
    await updateApplicationStatus(id, 'Withdrawn');
    await load();
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">My Applications</h1>
      {loading ? (
        <Card className="py-10 text-center text-xs text-zinc-500">Loading...</Card>
      ) : apps.length === 0 ? (
        <Card className="py-10 text-center space-y-3">
          <p className="text-sm text-zinc-500">You haven&apos;t applied to any gigs yet.</p>
          <Button size="sm" variant="accent" onClick={() => navigate('/gigs')}>
            Explore Open Gigs
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {apps.map((app) => (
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
              <p className="text-xs text-zinc-600 dark:text-[#9ca396]">
                {app.proposed_solution}
              </p>
              {['Submitted', 'Under Review', 'Shortlisted'].includes(app.status) && (
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void handleWithdraw(app.id)}
                  >
                    Withdraw Application
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
