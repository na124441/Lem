import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  fetchEngineerApplications,
  fetchMyBookmarks,
  fetchMyProjects,
  fetchPublishedGigs,
} from '@/services/marketplaceService';
import { computeTransparentGigMatch } from '@/services/ecosystemService';
import type { GigApplication, MarketplaceGig, Project } from '@/types/marketplace';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { GigCard } from '@/components/marketplace/GigCard';

export function EngineerDashboardPage() {
  const navigate = useNavigate();
  const { authUser, profile, engineer, skills, certifications } = useAuth();

  const [gigs, setGigs] = useState<MarketplaceGig[]>([]);
  const [saved, setSaved] = useState<MarketplaceGig[]>([]);
  const [apps, setApps] = useState<GigApplication[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    if (!profile) return;
    void Promise.all([
      fetchPublishedGigs(),
      fetchMyBookmarks(profile.id),
      fetchEngineerApplications(profile.id),
      fetchMyProjects(),
    ]).then(([allGigs, marks, myApps, myProjects]) => {
      setGigs(allGigs);
      setSaved(marks);
      setApps(myApps);
      setProjects(myProjects);
    });
  }, [profile]);

  const recommended = useMemo(() => {
    if (gigs.length === 0) return [];
    return gigs
      .map((gig) => ({
        gig,
        match: computeTransparentGigMatch(gig, engineer, skills, certifications),
      }))
      .sort((a, b) => b.match.score - a.match.score)
      .slice(0, 3);
  }, [gigs, engineer, skills, certifications]);

  const completeness = useMemo(() => {
    if (!profile) return 0;
    const checks = [
      Boolean(profile.display_name),
      Boolean(profile.bio),
      Boolean(profile.location),
      Boolean(engineer?.headline),
      Boolean((engineer?.disciplines?.length ?? 0) > 0 || engineer?.discipline),
      skills.length > 0,
      Boolean(engineer?.github_url || engineer?.linkedin_url || engineer?.website_url),
      certifications.some((c) => c.status === 'Active'),
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [profile, engineer, skills, certifications]);

  if (!authUser) {
    return (
      <Card className="py-12 text-center">
        <p className="text-sm">Sign in to view the Solver Dashboard.</p>
        <Button className="mt-3" variant="accent" onClick={() => navigate('/login')}>
          Sign In
        </Button>
      </Card>
    );
  }

  const activeCertCount = certifications.filter((c) => c.status === 'Active').length;

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold">
            Solver Portal — {profile?.display_name ?? authUser.email}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
            {engineer?.headline || 'Complete onboarding and earn SkillGate category certifications.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="mint"
            onClick={() => navigate('/engineer/skillgate')}
          >
            <Award className="h-3.5 w-3.5" />
            SkillGate ({activeCertCount})
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => navigate('/engineer/profile')}
          >
            Profile ({completeness}%)
          </Button>
          <Button size="sm" variant="accent" onClick={() => navigate('/gigs')}>
            Discover Gigs
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card tone="white" onClick={() => navigate('/engineer/applications')}>
          <div className="text-xs font-bold text-zinc-600">Proposals</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[#111310]">
            {apps.length}
          </div>
        </Card>
        <Card tone="mint" onClick={() => navigate('/projects')}>
          <div className="text-xs font-bold text-[#111310]/80">Active Contracts</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[#111310]">
            {projects.filter((p) => p.project_status !== 'Completed').length}
          </div>
        </Card>
        <Card onClick={() => navigate('/engineer/skillgate')}>
          <div className="text-xs font-bold text-zinc-500">SkillGate Badges</div>
          <div className="mt-2 text-2xl font-bold tabular-nums">{activeCertCount}</div>
        </Card>
        <Card tone="lime" onClick={() => navigate('/engineer/saved')}>
          <div className="text-xs font-bold text-[#111310]/80">Saved Gigs</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[#111310]">
            {saved.length}
          </div>
        </Card>
      </div>

      {/* Recommended */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">Compatible Gigs (Deterministic Match)</h2>
          <Badge variant="mint">Skills · Discipline · SkillGate Eligibility</Badge>
        </div>
        {recommended.length === 0 ? (
          <Card className="py-8 text-center text-xs text-zinc-500">
            No published gigs available right now. Use SkillGate to certify your disciplines
            in advance.
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {recommended.map(({ gig, match }) => (
              <div key={gig.id} className="space-y-1.5">
                <div className="flex items-center justify-between px-1 text-[11px] font-bold">
                  <span className="text-[#CCF033] [.light_&]:text-blue-700">
                    Compatibility: {match.score}%
                  </span>
                  <Badge variant={match.eligible ? 'mint' : 'warning'}>
                    {match.eligible ? 'Eligible' : 'Certification Required'}
                  </Badge>
                </div>
                <GigCard gig={gig} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
