import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  MapPin,
  Send,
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
  const { authUser, profile } = useAuth();

  const [gig, setGig] = useState<MarketplaceGig | null>(null);
  const [loading, setLoading] = useState(true);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [existingApp, setExistingApp] = useState<GigApplication | null>(null);
  const [showApplyForm, setShowApplyForm] = useState(false);

  const [coverMessage, setCoverMessage] = useState('');
  const [problemUnderstanding, setProblemUnderstanding] = useState('');
  const [proposedSolution, setProposedSolution] = useState('');
  const [technicalApproach, setTechnicalApproach] = useState('');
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
      setErrorMsg(err instanceof Error ? err.message : 'Failed to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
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
              Verified Business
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
            {gig.published_at && (
              <>
                <span>·</span>
                <span>Published {formatDateShort(gig.published_at)}</span>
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

      {/* Problem Description */}
      <Card className="space-y-4">
        <h2 className="text-base font-bold">Problem Description</h2>
        <p className="text-sm leading-relaxed text-zinc-600 dark:text-[#9ca396]">
          {gig.published_description}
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

      {/* Project Requirements */}
      <Card className="space-y-4">
        <h2 className="text-base font-bold">Project Requirements</h2>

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

        <div className="grid gap-3 text-xs sm:grid-cols-2">
          {gig.approved_requirements?.deliverables && (
            <div>
              <div className="font-bold">Deliverables</div>
              <p className="mt-0.5 text-zinc-500 dark:text-[#9ca396]">
                {gig.approved_requirements.deliverables}
              </p>
            </div>
          )}
          {gig.approved_requirements?.quality_expectations && (
            <div>
              <div className="font-bold">Quality Expectations</div>
              <p className="mt-0.5 text-zinc-500 dark:text-[#9ca396]">
                {gig.approved_requirements.quality_expectations}
              </p>
            </div>
          )}
          {gig.approved_requirements?.testing_requirements && (
            <div>
              <div className="font-bold">Testing Requirements</div>
              <p className="mt-0.5 text-zinc-500 dark:text-[#9ca396]">
                {gig.approved_requirements.testing_requirements}
              </p>
            </div>
          )}
          {gig.approved_requirements?.documentation_requirements && (
            <div>
              <div className="font-bold">Documentation Requirements</div>
              <p className="mt-0.5 text-zinc-500 dark:text-[#9ca396]">
                {gig.approved_requirements.documentation_requirements}
              </p>
            </div>
          )}
        </div>
      </Card>

      {/* Approved Public Business Information */}
      <Card className="flex items-start gap-3">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#CCF033]" />
        <div className="text-xs">
          <div className="font-bold text-sm">{gig.business_display_name}</div>
          <div className="mt-0.5 text-zinc-500 dark:text-[#9ca396]">
            {gig.business_industry} · {gig.locality}, {gig.city} · Verification:{' '}
            {gig.business_verification_status}
          </div>
          <p className="mt-1 text-zinc-400">
            Private phone numbers and internal BTNA survey notes are protected and shared
            only through authorized project communication.
          </p>
        </div>
      </Card>

      {/* Application CTA / Status */}
      <Card tone={existingApp ? 'mint' : 'surface'}>
        {existingApp ? (
          <div className="flex flex-wrap items-center justify-between gap-3 text-[#111310]">
            <div>
              <div className="text-sm font-bold">
                Application Status: {existingApp.status}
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
              Manage Applications
            </Button>
          </div>
        ) : isClosed ? (
          <div className="text-center text-sm font-semibold text-zinc-500">
            Applications are closed for this gig ({gig.publication_status}).
          </div>
        ) : !authUser ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold">Ready to solve this problem?</div>
              <div className="text-xs text-zinc-500 dark:text-[#9ca396]">
                Sign in or create a free Engineer account to submit your proposal.
              </div>
            </div>
            <Button variant="accent" onClick={() => navigate('/join?role=engineer')}>
              Join & Apply
            </Button>
          </div>
        ) : profile?.role !== 'engineer' ? (
          <div className="text-xs text-zinc-500 dark:text-[#9ca396]">
            Signed in as <strong>{profile?.role ?? 'user'}</strong>. Only Engineer
            accounts can submit proposals for marketplace gigs.
          </div>
        ) : !showApplyForm ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold">Submit Your Engineering Proposal</div>
              <div className="text-xs text-zinc-500 dark:text-[#9ca396]">
                Propose your technical approach, timeline, and budget directly to the
                business.
              </div>
            </div>
            <Button variant="accent" onClick={() => setShowApplyForm(true)}>
              Apply for This Gig
            </Button>
          </div>
        ) : (
          <form onSubmit={handleApply} className="space-y-4">
            <h3 className="text-base font-bold">Submit Proposal</h3>

            <div>
              <FieldLabel required>Cover Message</FieldLabel>
              <textarea
                required
                rows={2}
                className={textareaBaseClass}
                placeholder="Introduce yourself and why you are a great fit..."
                value={coverMessage}
                onChange={(e) => setCoverMessage(e.target.value)}
              />
            </div>

            <div>
              <FieldLabel>Problem Understanding</FieldLabel>
              <textarea
                rows={2}
                className={textareaBaseClass}
                placeholder="Summarize your understanding of the operational bottleneck..."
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
                placeholder="What will you build to solve this problem?"
                value={proposedSolution}
                onChange={(e) => setProposedSolution(e.target.value)}
              />
            </div>

            <div>
              <FieldLabel required>Technical Approach & Stack</FieldLabel>
              <textarea
                required
                rows={2}
                className={textareaBaseClass}
                placeholder="Architecture, database, APIs, deployment plan..."
                value={technicalApproach}
                onChange={(e) => setTechnicalApproach(e.target.value)}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel>Relevant Experience</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  value={relevantExperience}
                  onChange={(e) => setRelevantExperience(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Portfolio References (URLs)</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  placeholder="GitHub / live demo links"
                  value={portfolioRefs}
                  onChange={(e) => setPortfolioRefs(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel hint="INR (₹)">Proposed Price</FieldLabel>
                <input
                  type="number"
                  min={0}
                  className={inputBaseClass}
                  placeholder="e.g. 15000"
                  value={proposedBudget}
                  onChange={(e) => setProposedBudget(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel required>Proposed Delivery Time</FieldLabel>
                <input
                  required
                  type="text"
                  className={inputBaseClass}
                  placeholder="e.g. 2 weeks"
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
                <FieldLabel>Required Clarifications</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  placeholder="Questions for the business owner"
                  value={clarifications}
                  onChange={(e) => setClarifications(e.target.value)}
                />
              </div>
            </div>

            {errorMsg && <p className="text-xs font-bold text-[#EF4444]">{errorMsg}</p>}

            <div className="flex gap-2">
              <Button type="submit" variant="accent" disabled={submitting}>
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Submitting...' : 'Submit Proposal'}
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
