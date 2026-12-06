import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Plus,
  Search,
  Send,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  fetchBusinessApplications,
  fetchMyProjects,
  requestBusinessClaim,
  searchClaimableBusinesses,
} from '@/services/marketplaceService';
import {
  fetchMyProblemSubmissions,
  registerPitcherOrganization,
} from '@/services/ecosystemService';
import { INDUSTRIES, KP2_LOCALITIES, BUSINESS_SIZES } from '@/types/lem';
import {
  PITCHER_ACCOUNT_TYPES,
  type GigApplication,
  type PitcherAccountType,
  type ProblemSubmission,
  type Project,
} from '@/types/marketplace';
import {
  Badge,
  Button,
  Card,
  FieldLabel,
  ToggleGroup,
  inputBaseClass,
  textareaBaseClass,
} from '@/components/ui/Primitives';

export function BusinessDashboardPage() {
  const navigate = useNavigate();
  const { authUser, profile, pitcherProfile, memberships, refreshProfile } = useAuth();

  const [apps, setApps] = useState<GigApplication[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [submissions, setSubmissions] = useState<ProblemSubmission[]>([]);

  const [claimQuery, setClaimQuery] = useState('');
  const [claimResults, setClaimResults] = useState<
    {
      id: string;
      business_name: string;
      industry: string;
      locality: string;
      city: string;
      verification_status: string;
    }[]
  >([]);
  const [claimNotes, setClaimNotes] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [accountType, setAccountType] = useState<PitcherAccountType>('Business');
  const [bizName, setBizName] = useState('');
  const [designation, setDesignation] = useState('');
  const [industry, setIndustry] = useState<string>(INDUSTRIES[0]);
  const [bizSize, setBizSize] = useState<(typeof BUSINESS_SIZES)[number]>('Small');
  const [address, setAddress] = useState('');
  const [locality, setLocality] = useState<string>(KP2_LOCALITIES[0]);
  const [city, setCity] = useState('Greater Noida');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [desc, setDesc] = useState('');
  const [busy, setBusy] = useState(false);

  const verifiedBizIds = memberships
    .filter((m) => m.verification_status === 'Verified')
    .map((m) => m.business_id);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    void Promise.all([
      verifiedBizIds.length > 0 ? fetchBusinessApplications(verifiedBizIds) : Promise.resolve([]),
      fetchMyProjects(),
      fetchMyProblemSubmissions(profile.id),
    ]).then(([a, p, subRes]) => {
      if (!active) return;
      setApps(a);
      setProjects(p);
      setSubmissions(subRes.submissions);
    });
    return () => {
      active = false;
    };
  }, [profile, verifiedBizIds.join(',')]);

  const handleSearchClaim = async () => {
    const res = await searchClaimableBusinesses(claimQuery);
    setClaimResults(res);
  };

  const handleClaim = async (businessId: string) => {
    if (!profile) return;
    setBusy(true);
    try {
      await requestBusinessClaim(
        profile.id,
        businessId,
        claimNotes || 'Requested ownership verification via Problem Pitcher Portal'
      );
      await refreshProfile();
      setClaimResults([]);
      setClaimQuery('');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setBusy(true);
    try {
      await registerPitcherOrganization({
        account_type: accountType,
        organization_name: bizName,
        designation,
        industry,
        business_size: bizSize,
        address,
        locality,
        city,
        website,
        contact_number: phone,
        public_description: desc,
      });
      await refreshProfile();
      setShowCreateForm(false);
    } finally {
      setBusy(false);
    }
  };

  if (!authUser) {
    return (
      <Card className="py-12 text-center">
        <p className="text-sm">Sign in to view the Problem Pitcher Dashboard.</p>
        <Button className="mt-3" variant="accent" onClick={() => navigate('/login')}>
          Sign In
        </Button>
      </Card>
    );
  }

  const awaitingActionCount = submissions.filter(
    (s) => s.status === 'Clarification Required' || s.status === 'Awaiting Approval' || s.status === 'Gig Draft'
  ).length;

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold">Problem Pitcher Dashboard</h1>
            {pitcherProfile && (
              <Badge variant="mint">{pitcherProfile.account_type}</Badge>
            )}
          </div>
          <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
            {pitcherProfile?.organization_name
              ? `${pitcherProfile.organization_name} · ${pitcherProfile.designation ?? 'Member'}`
              : 'Submit operational challenges, review PIE gig specifications, and hire qualified solvers.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="accent"
            onClick={() => navigate('/business/submit-problem')}
          >
            <Send className="h-3.5 w-3.5" />
            Submit Problem
          </Button>
          <Button
            size="sm"
            variant="mint"
            onClick={() => navigate('/business/problems')}
          >
            <ClipboardList className="h-3.5 w-3.5" />
            My Problems ({submissions.length})
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => navigate('/business/gigs')}
          >
            Proposals ({apps.length})
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setShowCreateForm((s) => !s)}
          >
            <Plus className="h-3.5 w-3.5" />
            Organization Profile
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card tone="white" onClick={() => navigate('/business/problems')}>
          <div className="text-xs font-bold text-zinc-600">Submitted Problems</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[#111310]">
            {submissions.length}
          </div>
        </Card>
        <Card tone="mint" onClick={() => navigate('/business/problems')}>
          <div className="text-xs font-bold text-[#111310]/80">Needs Your Input</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[#111310]">
            {awaitingActionCount}
          </div>
        </Card>
        <Card onClick={() => navigate('/business/gigs')}>
          <div className="text-xs font-bold text-zinc-500">Solver Proposals</div>
          <div className="mt-2 text-2xl font-bold tabular-nums">{apps.length}</div>
        </Card>
        <Card tone="lime" onClick={() => navigate('/projects')}>
          <div className="text-xs font-bold text-[#111310]/80">Active Contracts</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[#111310]">
            {projects.filter((p) => p.project_status !== 'Completed').length}
          </div>
        </Card>
      </div>

      {/* Verification / Membership Status */}
      {memberships.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {memberships.map((m) => (
            <Card key={m.id} tone={m.verification_status === 'Verified' ? 'mint' : 'surface'}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <Building2 className="h-4 w-4" />
                  Organization Membership ({m.membership_role})
                </div>
                <Badge
                  variant={
                    m.verification_status === 'Verified'
                      ? 'lime'
                      : m.verification_status === 'Pending Verification'
                        ? 'warning'
                        : 'rose'
                  }
                >
                  {m.verification_status === 'Verified' ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <Clock className="h-3 w-3" />
                  )}
                  {m.verification_status}
                </Badge>
              </div>
              {m.verification_status === 'Pending Verification' && (
                <p className="mt-1.5 text-xs text-zinc-500 dark:text-[#9ca396]">
                  An administrator will verify your organization ownership before granting access to surveyed BTNA records.
                </p>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Claim Existing Surveyed Business */}
      {verifiedBizIds.length === 0 && (
        <Card className="space-y-4">
          <div>
            <h2 className="text-base font-bold">
              Were You Surveyed by LEM in Greater Noida?
            </h2>
            <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
              Search by business name to request ownership verification for an existing
              surveyed record, or submit a brand-new problem directly above.
            </p>
          </div>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                className={`${inputBaseClass} pl-10`}
                placeholder="Search business name..."
                value={claimQuery}
                onChange={(e) => setClaimQuery(e.target.value)}
              />
            </div>
            <Button variant="secondary" onClick={() => void handleSearchClaim()}>
              Search
            </Button>
          </div>

          {claimResults.length > 0 && (
            <div className="space-y-2">
              <input
                type="text"
                className={inputBaseClass}
                placeholder="Verification note (e.g. Owner phone/role confirmation)"
                value={claimNotes}
                onChange={(e) => setClaimNotes(e.target.value)}
              />
              {claimResults.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-black/10 p-3 text-xs dark:border-white/10"
                >
                  <div>
                    <div className="font-bold">{b.business_name}</div>
                    <div className="text-zinc-500">
                      {b.industry} · {b.locality}, {b.city}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="accent"
                    disabled={busy}
                    onClick={() => void handleClaim(b.id)}
                  >
                    Request Verification
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* New Pitcher Organization Form */}
      {showCreateForm && (
        <Card>
          <form onSubmit={handleCreateBusiness} className="space-y-4">
            <h2 className="text-base font-bold">Register Pitcher Organization</h2>
            <div>
              <FieldLabel required>Account Type</FieldLabel>
              <ToggleGroup
                options={PITCHER_ACCOUNT_TYPES}
                value={accountType}
                onChange={setAccountType}
                columns={3}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel required>Organization / Unit Name</FieldLabel>
                <input
                  type="text"
                  required
                  className={inputBaseClass}
                  value={bizName}
                  onChange={(e) => setBizName(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Your Designation</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel required>Industry</FieldLabel>
                <select
                  className={inputBaseClass}
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                >
                  {INDUSTRIES.map((i) => (
                    <option key={i} value={i}>
                      {i}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <FieldLabel required>Locality</FieldLabel>
                <select
                  className={inputBaseClass}
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                >
                  {KP2_LOCALITIES.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <FieldLabel required>City</FieldLabel>
                <input
                  type="text"
                  required
                  className={inputBaseClass}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel required>Contact Number</FieldLabel>
                <input
                  type="tel"
                  required
                  className={inputBaseClass}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel required>Operating Address</FieldLabel>
                <input
                  type="text"
                  required
                  className={inputBaseClass}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel>Organization Size</FieldLabel>
                <ToggleGroup
                  options={BUSINESS_SIZES}
                  value={bizSize}
                  onChange={setBizSize}
                  columns={3}
                />
              </div>
              <div>
                <FieldLabel>Website</FieldLabel>
                <input
                  type="url"
                  className={inputBaseClass}
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel>Public Description</FieldLabel>
                <textarea
                  rows={2}
                  className={textareaBaseClass}
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                />
              </div>
            </div>
            <Button type="submit" variant="accent" disabled={busy}>
              {busy ? 'Creating...' : 'Save Organization Profile'}
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
