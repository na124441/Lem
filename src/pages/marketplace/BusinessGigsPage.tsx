import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  acceptApplicationAndCreateProject,
  fetchBusinessApplications,
  updateApplicationStatus,
} from '@/services/marketplaceService';
import type { GigApplication } from '@/types/marketplace';
import { Badge, Button, Card } from '@/components/ui/Primitives';

export function BusinessGigsPage() {
  const navigate = useNavigate();
  const { memberships } = useAuth();
  const [apps, setApps] = useState<GigApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const verifiedBizIds = memberships
    .filter((m) => m.verification_status === 'Verified')
    .map((m) => m.business_id);

  const load = async () => {
    if (verifiedBizIds.length === 0) {
      setLoading(false);
      return;
    }
    const res = await fetchBusinessApplications(verifiedBizIds);
    setApps(res);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, [memberships]);

  const handleShortlist = async (appId: string) => {
    setBusyId(appId);
    try {
      await updateApplicationStatus(appId, 'Shortlisted');
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (appId: string) => {
    setBusyId(appId);
    try {
      await updateApplicationStatus(appId, 'Rejected');
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const handleAccept = async (app: GigApplication) => {
    setBusyId(app.id);
    try {
      const project = await acceptApplicationAndCreateProject(app);
      navigate(`/projects/${project.id}`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">Applications & Hiring</h1>
        <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
          Compare engineer proposals, shortlist candidates, or accept a proposal to launch a
          project workspace.
        </p>
      </div>

      {verifiedBizIds.length === 0 ? (
        <Card className="py-10 text-center text-sm text-zinc-500">
          Your business ownership must be verified before viewing applications.
        </Card>
      ) : loading ? (
        <Card className="py-10 text-center text-xs text-zinc-500">
          Loading applications...
        </Card>
      ) : apps.length === 0 ? (
        <Card className="py-10 text-center text-sm text-zinc-500">
          No applications received on your published gigs yet.
        </Card>
      ) : (
        <div className="space-y-3">
          {apps.map((app) => (
            <Card key={app.id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-[#CCF033]">
                    {app.gig?.published_title}
                  </div>
                  <div className="text-base font-bold">
                    {app.engineer_profile?.display_name ?? 'Engineer'}
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-[#9ca396]">
                    {app.engineer_profile?.engineer?.headline || 'Engineering Applicant'}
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
                        : app.status === 'Rejected'
                          ? 'rose'
                          : 'warning'
                  }
                >
                  {app.status}
                </Badge>
              </div>

              {app.engineer_profile?.skills && app.engineer_profile.skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {app.engineer_profile.skills.map((s) => (
                    <Badge key={s.id} variant="neutral">
                      {s.skill_name}
                    </Badge>
                  ))}
                </div>
              )}

              <div className="rounded-2xl bg-black/[0.04] p-3 text-xs space-y-1.5 dark:bg-white/[0.04]">
                <div>
                  <strong>Proposed Solution:</strong> {app.proposed_solution}
                </div>
                <div>
                  <strong>Technical Approach:</strong> {app.technical_approach}
                </div>
              </div>

              {['Submitted', 'Under Review', 'Shortlisted'].includes(app.status) && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {app.status !== 'Shortlisted' && (
                    <Button
                      size="sm"
                      variant="mint"
                      disabled={busyId === app.id}
                      onClick={() => void handleShortlist(app.id)}
                    >
                      Shortlist
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="accent"
                    disabled={busyId === app.id}
                    onClick={() => void handleAccept(app)}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Accept & Start Project
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={busyId === app.id}
                    onClick={() => void handleReject(app.id)}
                  >
                    <X className="h-3.5 w-3.5" />
                    Reject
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
