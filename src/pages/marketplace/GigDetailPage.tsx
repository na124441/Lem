import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Bookmark,
  CheckCircle2,
  Clock,
  MapPin,
  Send,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  fetchEngineerApplications,
  fetchGigById,
  fetchMyBookmarks,
  submitGigApplication,
  toggleGigBookmark,
} from '@/services/marketplaceService';
import { computeTransparentGigMatch } from '@/services/ecosystemService';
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

export function GigDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { authUser, profile, engineer, skills, certifications } = useAuth();

  const [gig, setGig] = useState<MarketplaceGig | null>(null);
  const [loading, setLoading] = useState(true);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [existingApp, setExistingApp] = useState<GigApplication | null>(null);
  const [showApplyForm, setShowApplyForm] = useState(false);

  const [coverMessage, setCoverMessage] = useState('');
  const [problemUnderstanding, setProblemUnderstanding] = useState('');
  const [proposedSolution, setProposedSolution] = useState('');
  const [technicalApproach, setTechnicalApproach] = useState('');
  const [techStackText, setTechStackText] = useState('');
  const [implementationPlan, setImplementationPlan] = useState('');
  const [risksDependencies, setRisksDependencies] = useState('');
  const [relevantExperience, setRelevantExperience] = useState('');
  const [portfolioRefs, setPortfolioRefs] = useState('');
  const [clarifications, setClarifications] = useState('');
  const [proposedBudget, setProposedBudget] = useState('');
  const [proposedDuration, setProposedDuration] = useState('');
  const [availability, setAvailability] = useState('Immediate');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!id) return;
      const g = await fetchGigById(id);
      if (active) {
        setGig(g);
        setLoading(false);
      }
      if (profile?.role === 'engineer' && g) {
        const [marks, apps] = await Promise.all([
          fetchMyBookmarks(profile.id),
          fetchEngineerApplications(profile.id),
        ]);
        if (active) {
          setIsBookmarked(marks.some((m) => m.id === g.id));
          const found = apps.find(
            (a) =>
              a.gig_id === g.id &&
              a.status !== 'Withdrawn' &&
              a.status !== 'Rejected'
          );
          setExistingApp(found ?? null);
        }
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [id, profile]);

  const compatibility = useMemo(() => {
    if (!gig || profile?.role !== 'engineer') return null;
    return computeTransparentGigMatch(gig, engineer, skills, certifications);
  }, [gig, profile, engineer, skills, certifications]);

  if (loading) {
    return (
      <Card className="py-12 text-center text-sm text-zinc-500">
        Loading gig specifications...
      </Card>
    );
  }

  if (!gig) {
    return (
      <Card className="py-12 text-center">
        <p className="text-sm text-zinc-500">Gig not found or not published.</p>
        <Button className="mt-4" variant="secondary" onClick={() => navigate('/gigs')}>
          Back to Gigs
        </Button>
      </Card>
    );
  }

  const isClosed = ['Assigned', 'In Progress', 'Completed', 'Archived', 'Cancelled'].includes(
    gig.publication_status
  );

  const budgetLabel =
    gig.budget_min || gig.budget_max
      ? `₹${(gig.budget_min ?? gig.budget_max ?? 0).toLocaleString('en-IN')}${
          gig.budget_max && gig.budget_min && gig.budget_max !== gig.budget_min
            ? ` – ₹${gig.budget_max.toLocaleString('en-IN')}`
            : ''
        }`
      : gig.budget_type || 'To be discussed';

  const handleBookmark = async () => {
    if (!profile) {
      navigate('/login');
      return;
    }
    const next = await toggleGigBookmark(profile.id, gig.id);
    setIsBookmarked(next);
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      navigate('/login');
      return;
    }
    if (compatibility && !compatibility.eligible) {
      setErrorMsg(
        `Required certification missing: ${gig.required_certification_category} (${gig.required_certification_level ?? 'LEM Verified'}).`
      );
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const app = await submitGigApplication({
        gig_id: gig.id,
        engineer_id: profile.id,
        business_id: gig.business_id,
        cover_message: coverMessage,
        problem_understanding: problemUnderstanding,
        proposed_solution: proposedSolution,
        technical_approach: technicalApproach,
        technology_stack: techStackText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        implementation_plan: implementationPlan,
        risks_dependencies: risksDependencies,
        relevant_experience: relevantExperience,
        portfolio_references: portfolioRefs,
        clarifications_needed: clarifications,
        proposed_budget: proposedBudget === '' ? null : Number(proposedBudget),
        proposed_duration: proposedDuration,
        availability,
      });
      setExistingApp(app);
      setShowApplyForm(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to submit proposal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-10">
      <div className="flex items-center justify-between gap-2">
        <Button variant="secondary" size="sm" onClick={() => navigate('/gigs')}>
          <ArrowLeft className="h-4 w-4" />
          All Gigs
        </Button>

        {profile?.role === 'engineer' && (
          <Button variant="secondary" size="sm" onClick={() => void handleBookmark()}>
            <Bookmark
              className={`h-4 w-4 ${isBookmarked ? 'fill-[#CCF033] text-[#CCF033]' : ''}`}
            />
            {isBookmarked ? 'Saved' : 'Save Gig'}
          </Button>
        )}
      </div>

      {/* Overview Header */}
      <Card tone="white" className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {gig.technical_domain && <Badge variant="lime">{gig.technical_domain}</Badge>}
          <Badge variant="mint">{gig.business_industry}</Badge>
          {gig.business_verification_status === 'Verified' && (
            <Badge variant="emerald">
              <CheckCircle2 className="h-3 w-3" />
              Verified Organization
            </Badge>
          )}
          {gig.required_certification_category && (
            <Badge variant="warning">
              <Award className="h-3 w-3" />
              Requires {gig.required_certification_category} ({gig.required_certification_level ?? 'LEM Verified'})
            </Badge>
          )}
          <Badge variant="neutral">{gig.publication_status}</Badge>
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111310]">
            {gig.published_title}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-zinc-600">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {gig.locality}, {gig.city}
            </span>
            <span>·</span>
            <span>{gig.work_mode}</span>
            {gig.application_deadline && (
              <>
                <span>·</span>
                <span>Deadline: {formatDateShort(gig.application_deadline)}</span>
              </>
            )}
          </div>
        </div>

        <div className="grid gap-3 rounded-2xl bg-black/[0.04] p-4 text-xs sm:grid-cols-3">
          <div>
            <div className="text-zinc-500">Approved Budget</div>
            <div className="mt-0.5 text-sm font-bold text-[#111310] tabular-nums">
              {budgetLabel}
            </div>
          </div>
          <div>
            <div className="text-zinc-500">Estimated Duration</div>
            <div className="mt-0.5 flex items-center gap-1 text-sm font-bold text-[#111310]">
              <Clock className="h-3.5 w-3.5" />
              {gig.estimated_duration || 'Flexible'}
            </div>
          </div>
          <div>
            <div className="text-zinc-500">Complexity</div>
            <div className="mt-0.5 text-sm font-bold text-[#111310]">
              {gig.complexity || 'Medium'}
            </div>
          </div>
        </div>
      </Card>

      {/* Transparent Compatibility Analysis for Solvers */}
      {compatibility && (
        <Card tone={compatibility.eligible ? 'mint' : 'surface'} className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-bold">
              Gig Compatibility Analysis (Transparent Rule Match)
            </div>
            <Badge variant={compatibility.eligible ? 'lime' : 'danger'}>
              {compatibility.score}% Match · {compatibility.certificationStatus}
            </Badge>
          </div>
          <ul className="space-y-1 text-xs opacity-90">
            {compatibility.explanation.map((line) => (
              <li key={line}>• {line}</li>
            ))}
          </ul>
          {!compatibility.eligible && (
            <Button
              size="sm"
              variant="accent"
              onClick={() => navigate('/engineer/skillgate')}
            >
              Qualify in {gig.required_certification_category} via SkillGate →
            </Button>
          )}
        </Card>
      )}

      {/* Problem Statement & Context */}
      <Card className="space-y-4">
        <h2 className="text-base font-bold">Problem Statement &amp; Context</h2>
        {gig.overview && (
          <p className="text-xs font-semibold text-zinc-500 dark:text-[#9ca396]">
            {gig.overview}
          </p>
        )}
        <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-600 dark:text-[#9ca396]">
          {gig.problem_statement || gig.published_description}
        </p>

        {gig.current_workflow_summary && (
          <div className="border-t border-black/8 pt-3 dark:border-white/8">
            <div className="text-xs font-bold">Current Workflow</div>
            <p className="mt-1 text-xs text-zinc-500 dark:text-[#9ca396]">
              {gig.current_workflow_summary}
            </p>
          </div>
        )}

        {gig.desired_outcome && (
          <div className="border-t border-black/8 pt-3 dark:border-white/8">
            <div className="text-xs font-bold">Desired Outcome</div>
            <p className="mt-1 text-xs text-zinc-500 dark:text-[#9ca396]">
              {gig.desired_outcome}
            </p>
          </div>
        )}
      </Card>

      {/* Standardized PIE Requirements & Acceptance Criteria */}
      <Card className="space-y-4">
        <h2 className="text-base font-bold">Standardized Engineering Specification</h2>

        {gig.required_skills.length > 0 && (
          <div>
            <div className="mb-2 text-xs font-bold">Required Skills</div>
            <div className="flex flex-wrap gap-1.5">
              {gig.required_skills.map((sk) => (
                <Badge key={sk} variant="mint">
                  {sk}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {gig.functional_requirements && gig.functional_requirements.length > 0 && (
          <div className="space-y-1.5 text-xs">
            <div className="font-bold">Functional Requirements</div>
            {gig.functional_requirements.map((fr) => (
              <div key={fr.id} className="flex items-start gap-2">
                <Badge variant={fr.origin === 'confirmed' ? 'mint' : 'warning'}>
                  {fr.origin}
                </Badge>
                <span className="text-zinc-600 dark:text-zinc-300">{fr.text}</span>
              </div>
            ))}
          </div>
        )}

        {gig.acceptance_criteria && gig.acceptance_criteria.length > 0 && (
          <div className="space-y-1 text-xs">
            <div className="font-bold">Acceptance Criteria</div>
            <ul className="list-disc pl-4 space-y-1 text-zinc-500 dark:text-[#9ca396]">
              {gig.acceptance_criteria.map((ac) => (
                <li key={ac}>{ac}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid gap-3 text-xs sm:grid-cols-2">
          {gig.approved_requirements?.deliverables && (
            <div>
              <div className="font-bold">Deliverables</div>
              <p className="mt-0.5 text-zinc-500 dark:text-[#9ca396]">
                {gig.approved_requirements.deliverables}
              </p>
            </div>
          )}
          {gig.approved_requirements?.known_constraints && (
            <div>
              <div className="font-bold">Constraints</div>
              <p className="mt-0.5 text-zinc-500 dark:text-[#9ca396]">
                {gig.approved_requirements.known_constraints}
              </p>
            </div>
          )}
        </div>
      </Card>

      {/* Approved Public Organization Information */}
      <Card className="flex items-start gap-3">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#CCF033]" />
        <div className="text-xs">
          <div className="font-bold text-sm">{gig.business_display_name}</div>
          <div className="mt-0.5 text-zinc-500 dark:text-[#9ca396]">
            {gig.business_industry} · {gig.locality}, {gig.city} · Confidentiality:{' '}
            {gig.confidentiality_level ?? 'Public'}
          </div>
          <p className="mt-1 text-zinc-400">
            Private BTNA research notes and personal contact numbers are excluded from public
            gigs and shared only inside authorized ContractFlow workspaces.
          </p>
        </div>
      </Card>

      {/* Structured Engineering Proposal CTA / Form */}
      <Card tone={existingApp ? 'mint' : 'surface'}>
        {existingApp ? (
          <div className="flex flex-wrap items-center justify-between gap-3 text-[#111310]">
            <div>
              <div className="text-sm font-bold">
                Proposal Status: {existingApp.status}
              </div>
              <div className="text-xs opacity-75">
                Submitted on {formatDateShort(existingApp.created_at)}
              </div>
            </div>
            <Button
              size="sm"
              variant="primary"
              onClick={() => navigate('/engineer/applications')}
            >
              Manage / Edit Proposal
            </Button>
          </div>
        ) : isClosed ? (
          <div className="text-center text-sm font-semibold text-zinc-500">
            Applications are closed for this gig ({gig.publication_status}).
          </div>
        ) : !authUser ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold">Ready to solve this engineering problem?</div>
              <div className="text-xs text-zinc-500 dark:text-[#9ca396]">
                Sign in or create a Solver account to submit a structured technical proposal.
              </div>
            </div>
            <Button variant="accent" onClick={() => navigate('/join?role=engineer')}>
              Join &amp; Apply
            </Button>
          </div>
        ) : profile?.role !== 'engineer' ? (
          <div className="text-xs text-zinc-500 dark:text-[#9ca396]">
            Signed in as <strong>{profile?.role ?? 'user'}</strong>. Only Solver accounts can
            submit proposals for marketplace gigs.
          </div>
        ) : compatibility && !compatibility.eligible ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2 text-xs">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#FACC15]" />
              <div>
                <div className="font-bold">SkillGate Certification Required</div>
                <div className="text-zinc-500 dark:text-[#9ca396]">
                  Earn active <strong>{gig.required_certification_category}</strong>{' '}
                  ({gig.required_certification_level ?? 'LEM Verified'}) before applying.
                </div>
              </div>
            </div>
            <Button
              size="sm"
              variant="accent"
              onClick={() => navigate('/engineer/skillgate')}
            >
              Go to SkillGate
            </Button>
          </div>
        ) : !showApplyForm ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold">Submit Structured Engineering Proposal</div>
              <div className="text-xs text-zinc-500 dark:text-[#9ca396]">
                Provide your problem understanding, architecture, implementation plan, risks,
                and timeline.
              </div>
            </div>
            <Button variant="accent" onClick={() => setShowApplyForm(true)}>
              Start Structured Proposal
            </Button>
          </div>
        ) : (
          <form onSubmit={handleApply} className="space-y-4">
            <h3 className="text-base font-bold">Structured Engineering Proposal</h3>

            <div>
              <FieldLabel required>Problem Understanding</FieldLabel>
              <textarea
                required
                rows={2}
                className={textareaBaseClass}
                placeholder="Summarize the operational bottleneck and critical requirements..."
                value={problemUnderstanding}
                onChange={(e) => setProblemUnderstanding(e.target.value)}
              />
            </div>

            <div>
              <FieldLabel required>Proposed Solution</FieldLabel>
              <textarea
                required
                rows={3}
                className={textareaBaseClass}
                placeholder="What system/artifact will you build to solve this problem?"
                value={proposedSolution}
                onChange={(e) => setProposedSolution(e.target.value)}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel required>Technical Approach</FieldLabel>
                <textarea
                  required
                  rows={2}
                  className={textareaBaseClass}
                  placeholder="Architecture, data flow, testing strategy..."
                  value={technicalApproach}
                  onChange={(e) => setTechnicalApproach(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel required>Technology Stack (comma separated)</FieldLabel>
                <input
                  required
                  type="text"
                  className={inputBaseClass}
                  placeholder="React, PostgreSQL, Python, FastAPI"
                  value={techStackText}
                  onChange={(e) => setTechStackText(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel required>Implementation Plan (Phases / Milestones)</FieldLabel>
                <textarea
                  required
                  rows={2}
                  className={textareaBaseClass}
                  placeholder="Week 1: Schema & auth -> Week 2: Core UI -> Week 3: Testing & handover"
                  value={implementationPlan}
                  onChange={(e) => setImplementationPlan(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Risks &amp; Dependencies</FieldLabel>
                <textarea
                  rows={2}
                  className={textareaBaseClass}
                  placeholder="Sample data format needed, offline edge cases..."
                  value={risksDependencies}
                  onChange={(e) => setRisksDependencies(e.target.value)}
                />
              </div>
            </div>

            <div>
              <FieldLabel required>Cover Message &amp; Relevant Experience</FieldLabel>
              <textarea
                required
                rows={2}
                className={textareaBaseClass}
                placeholder="Why your background fits this operational challenge..."
                value={coverMessage}
                onChange={(e) => setCoverMessage(e.target.value)}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel>Relevant Experience Summary</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  value={relevantExperience}
                  onChange={(e) => setRelevantExperience(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Portfolio / Repo References</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  placeholder="GitHub / live demo links"
                  value={portfolioRefs}
                  onChange={(e) => setPortfolioRefs(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel hint="INR (₹)">Quoted Amount</FieldLabel>
                <input
                  type="number"
                  min={0}
                  className={inputBaseClass}
                  placeholder="e.g. 20000"
                  value={proposedBudget}
                  onChange={(e) => setProposedBudget(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel required>Estimated Timeline</FieldLabel>
                <input
                  required
                  type="text"
                  className={inputBaseClass}
                  placeholder="e.g. 3 weeks"
                  value={proposedDuration}
                  onChange={(e) => setProposedDuration(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Availability</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Questions for Problem Pitcher</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  placeholder="Clarifications needed before contract start"
                  value={clarifications}
                  onChange={(e) => setClarifications(e.target.value)}
                />
              </div>
            </div>

            {errorMsg && <p className="text-xs font-bold text-[#EF4444]">{errorMsg}</p>}

            <div className="flex gap-2">
              <Button type="submit" variant="accent" disabled={submitting}>
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Submitting...' : 'Submit Structured Proposal'}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowApplyForm(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
