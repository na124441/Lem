import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, Check, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  acceptApplicationAndCreateProject,
  fetchBusinessApplications,
  updateApplicationStatus,
} from '@/services/marketplaceService';
import { createProjectWithContract } from '@/services/ecosystemService';
import { isMissingMigrationError } from '@/lib/supabaseErrors';
import type { GigApplication } from '@/types/marketplace';
import { Badge, Button, Card } from '@/components/ui/Primitives';

export function BusinessGigsPage() {
  const navigate = useNavigate();
  const { memberships } = useAuth();
  const [apps, setApps] = useState<GigApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const verifiedBizIds = memberships
    .filter((m) => m.verification_status === 'Verified')
    .map((m) => m.business_id);

  const load = useCallback(async () => {
    if (verifiedBizIds.length === 0) {
      setLoading(false);
      return;
    }
    const res = await fetchBusinessApplications(verifiedBizIds);
    setApps(res);
    setLoading(false);
  }, [verifiedBizIds.join(',')]);

  useEffect(() => {
    void load();
  }, [load]);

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
    setErrorMsg(null);
    try {
      try {
        const res = await createProjectWithContract({
          applicationId: app.id,
          totalAmount: app.proposed_budget ?? app.gig?.budget_max ?? app.gig?.budget_min ?? 0,
          platformFeePercent: 10,
          scopeSummary: app.proposed_solution,
        });
        navigate(`/projects/${res.project_id}`);
      } catch (rpcErr) {
        if (isMissingMigrationError(rpcErr)) {
          const project = await acceptApplicationAndCreateProject(app);
          navigate(`/projects/${project.id}`);
        } else {
          throw rpcErr;
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to initialize contract.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5 pb-10">
      <div>
        <h1 className="text-xl font-bold">Solver Proposals &amp; Joint Selection</h1>
        <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
          Compare structured engineering proposals, SkillGate qualifications, and LEM
          technical notes, then launch a milestone-based ContractFlow workspace.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-2xl bg-[#EF4444]/15 px-4 py-2.5 text-xs font-bold text-[#EF4444]">
          {errorMsg}
        </div>
      )}

      {verifiedBizIds.length === 0 ? (
        <Card className="py-10 text-center text-sm text-zinc-500">
          Your organization membership must be active before reviewing proposals.
        </Card>
      ) : loading ? (
        <Card className="py-10 text-center text-xs text-zinc-500">
          Loading proposals...
        </Card>
      ) : apps.length === 0 ? (
        <Card className="py-10 text-center text-sm text-zinc-500">
          No solver proposals received on your published gigs yet.
        </Card>
      ) : (
        <div className="space-y-4">
          {apps.map((app) => (
            <Card key={app.id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-[#CCF033] [.light_&]:text-blue-700">
                    {app.gig?.published_title}
                  </div>
                  <div className="text-base font-bold">
                    {app.engineer_profile?.display_name ?? 'Solver'}
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-[#9ca396]">
                    {app.engineer_profile?.engineer?.headline || 'Engineering Applicant'}
                    {app.proposed_budget
                      ? ` · ₹${app.proposed_budget.toLocaleString('en-IN')}`
                      : ''}
                    {app.proposed_duration ? ` · ${app.proposed_duration}` : ''}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {app.admin_review_status && app.admin_review_status !== 'Pending' && (
                    <Badge variant={app.admin_review_status === 'Recommended' ? 'mint' : 'warning'}>
                      <ShieldCheck className="h-3 w-3" />
                      LEM Review: {app.admin_review_status}
                      {app.technical_score ? ` (${app.technical_score}%)` : ''}
                    </Badge>
                  )}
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
              </div>

              {/* Certifications & Skills */}
              <div className="flex flex-wrap gap-1.5">
                {app.engineer_profile?.certifications?.map((cert) => (
                  <Badge key={cert.id} variant="lime">
                    <Award className="h-3 w-3" />
                    {cert.category_name} · {cert.level}
                  </Badge>
                ))}
                {app.engineer_profile?.skills?.map((s) => (
                  <Badge key={s.id} variant="neutral">
                    {s.skill_name}
                  </Badge>
                ))}
              </div>

              <div className="grid gap-2 rounded-2xl bg-black/[0.04] p-3 text-xs dark:bg-white/[0.04] sm:grid-cols-2">
                {app.problem_understanding && (
                  <div>
                    <strong>Problem Understanding:</strong> {app.problem_understanding}
                  </div>
                )}
                <div>
                  <strong>Proposed Solution:</strong> {app.proposed_solution}
                </div>
                <div>
                  <strong>Technical Approach:</strong> {app.technical_approach}
                </div>
                {app.implementation_plan && (
                  <div>
                    <strong>Implementation Plan:</strong> {app.implementation_plan}
                  </div>
                )}
                {app.risks_dependencies && (
                  <div>
                    <strong>Risks &amp; Dependencies:</strong> {app.risks_dependencies}
                  </div>
                )}
                {app.clarifications_needed && (
                  <div>
                    <strong>Questions for Pitcher:</strong> {app.clarifications_needed}
                  </div>
                )}
              </div>

              {app.admin_review_notes && (
                <div className="rounded-xl border border-[#CBE6D4]/40 bg-[#CBE6D4]/15 px-3 py-2 text-xs">
                  <strong>LEM Technical Review Note:</strong> {app.admin_review_notes}
                </div>
              )}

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
                    Select Solver &amp; Create Contract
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
