import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import {
  fetchEngineerApplications,
  fetchMyBookmarks,
  fetchMyProjects,
  fetchPublishedGigs,
} from '@/services/marketplaceService';
import type { GigApplication, MarketplaceGig, Project } from '@/types/marketplace';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { GigCard } from '@/components/marketplace/GigCard';

export function EngineerDashboardPage() {
  const navigate = useNavigate();
  const { authUser, profile, engineer, skills } = useAuth();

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

  const skillSet = useMemo(
    () => new Set(skills.map((s) => s.skill_name.toLowerCase())),
    [skills]
  );

  // Rule-based recommendation matching skills + location
  const recommended = useMemo(() => {
    if (gigs.length === 0) return [];
    const scored = gigs.map((g) => {
      const skillMatches = g.required_skills.filter((sk) =>
        skillSet.has(sk.toLowerCase())
      ).length;
      const locMatch =
        profile?.location &&
        (g.city.toLowerCase().includes(profile.location.toLowerCase()) ||
          profile.location.toLowerCase().includes(g.city.toLowerCase()))
          ? 1
          : 0;
      return { gig: g, score: skillMatches * 2 + locMatch };
    });
    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((s) => s.gig);
  }, [gigs, skillSet, profile]);

  const completeness = useMemo(() => {
    if (!profile) return 0;
    const checks = [
      Boolean(profile.display_name),
      Boolean(profile.bio),
      Boolean(profile.location),
      Boolean(engineer?.headline),
      Boolean(engineer?.discipline),
      skills.length > 0,
      Boolean(engineer?.github_url || engineer?.linkedin_url || engineer?.website_url),
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [profile, engineer, skills]);

  if (!authUser) {
    return (
      <Card className="py-12 text-center">
        <p className="text-sm">Sign in to view the Engineer Dashboard.</p>
        <Button className="mt-3" variant="accent" onClick={() => navigate('/login')}>
          Sign In
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold">
            Welcome, {profile?.display_name ?? authUser.email}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
            {engineer?.headline || 'Engineer Dashboard (accessible to any signed-in role)'}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => navigate('/engineer/profile')}
          >
            Edit Profile ({completeness}%)
          </Button>
          <Button size="sm" variant="accent" onClick={() => navigate('/gigs')}>
            Discover Gigs
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card tone="white">
          <div className="text-xs font-bold text-zinc-600">Applications</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[#111310]">
            {apps.length}
          </div>
        </Card>
        <Card tone="mint">
          <div className="text-xs font-bold text-[#111310]/80">Active Projects</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[#111310]">
            {projects.filter((p) => p.project_status !== 'Completed').length}
          </div>
        </Card>
        <Card>
          <div className="text-xs font-bold text-zinc-500">Saved Gigs</div>
          <div className="mt-2 text-2xl font-bold tabular-nums">{saved.length}</div>
        </Card>
        <Card tone="lime">
          <div className="text-xs font-bold text-[#111310]/80">Profile Complete</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[#111310]">
            {completeness}%
          </div>
        </Card>
      </div>

      {/* Recommended */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">Recommended Gigs</h2>
          <Badge variant="mint">Skill & Location Match</Badge>
        </div>
        {recommended.length === 0 ? (
          <Card className="py-8 text-center text-xs text-zinc-500">
            No published gigs available right now.
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {recommended.map((g) => (
              <GigCard key={g.id} gig={g} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
