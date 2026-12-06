import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  answerClarification,
  createProblemSubmission,
  fetchClarificationsForSubmission,
  fetchGigDraftBySubmission,
  fetchMyProblemSubmissions,
  submitPitcherDraftDecision,
  updateProblemSubmission,
} from '@/services/ecosystemService';
import { formatDateShort } from '@/lib/utils';
import { TECHNOLOGY_TAGS } from '@/types/lem';
import {
  CONFIDENTIALITY_LEVELS,
  type ConfidentialityLevel,
  type GigDraft,
  type ProblemClarification,
  type ProblemSubmission,
} from '@/types/marketplace';
import {
  Badge,
  Button,
  Card,
  FieldLabel,
  MultiChipSelect,
  ToggleGroup,
  inputBaseClass,
  textareaBaseClass,
} from '@/components/ui/Primitives';

const LIFECYCLE_STAGES = [
  'Submitted',
  'Under Review',
  'Clarification Required',
  'Validated',
  'Gig Draft',
  'Awaiting Approval',
  'Published',
] as const;

export function PitcherSubmitProblemPage() {
  const navigate = useNavigate();
  const { profile, memberships } = useAuth();

  const [title, setTitle] = useState('');
  const [businessContext, setBusinessContext] = useState('');
  const [currentWorkflow, setCurrentWorkflow] = useState('');
  const [existingTools, setExistingTools] = useState<string[]>([]);
  const [mainDifficulty, setMainDifficulty] = useState('');
  const [desiredOutcome, setDesiredOutcome] = useState('');
  const [operationalImpact, setOperationalImpact] = useState('');
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [timelineExpectation, setTimelineExpectation] = useState('');
  const [constraintsText, setConstraintsText] = useState('');
  const [confidentiality, setConfidentiality] = useState<ConfidentialityLevel>('Public');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const primaryBizId =
    memberships.find((m) => m.verification_status === 'Verified')?.business_id ??
    memberships[0]?.business_id ??
    null;

  const handleSave = async (status: 'Draft' | 'Submitted') => {
    if (!profile) return;
    if (!title.trim() || !businessContext.trim() || !mainDifficulty.trim()) {
      setErrorMsg('Please provide a problem title, business context, and main difficulty.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await createProblemSubmission({
        pitcher_id: profile.id,
        business_id: primaryBizId,
        title,
        business_context: businessContext,
        current_workflow: currentWorkflow,
        existing_tools: existingTools,
        main_difficulty: mainDifficulty,
        desired_outcome: desiredOutcome,
        operational_impact: operationalImpact,
        budget_min: budgetMin ? Number(budgetMin) : null,
        budget_max: budgetMax ? Number(budgetMax) : null,
        timeline_expectation: timelineExpectation,
        constraints_text: constraintsText,
        confidentiality_level: confidentiality,
        status,
      });
      navigate('/business/problems');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not save problem submission. Ensure migration 005 is applied.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">Submit an Engineering Problem</h1>
          <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
            Explain your operational challenge in plain words. LEM reviews it, asks clarifying
            questions, and converts it into a structured gig draft for your approval.
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => navigate('/business/problems')}>
          My Problems
        </Button>
      </div>

      <Card tone="mint" className="text-xs text-[#111310]">
        <strong>Example:</strong> “I operate a small manufacturing unit. We manually maintain
        production records in Excel, and generating daily reports takes too much time.”
      </Card>

      <Card className="space-y-4">
        <div>
          <FieldLabel required>Problem Title (Short Description)</FieldLabel>
          <input
            type="text"
            className={inputBaseClass}
            placeholder="e.g. Daily production & stock reconciliation takes 3 hours"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div>
          <FieldLabel required>Business Context</FieldLabel>
          <textarea
            rows={2}
            className={textareaBaseClass}
            placeholder="What does your business/unit do, and who faces this issue?"
            value={businessContext}
            onChange={(e) => setBusinessContext(e.target.value)}
          />
        </div>

        <div>
          <FieldLabel required>Main Difficulty / Pain Point</FieldLabel>
          <textarea
            rows={3}
            className={textareaBaseClass}
            placeholder="Describe what breaks, takes too much time, or causes costly mistakes..."
            value={mainDifficulty}
            onChange={(e) => setMainDifficulty(e.target.value)}
          />
        </div>

        <div>
          <FieldLabel>Current Workflow (Step by Step)</FieldLabel>
          <textarea
            rows={2}
            className={textareaBaseClass}
            placeholder="e.g. Staff writes notes on paper -> types into Excel at 7 PM -> manager checks totals"
            value={currentWorkflow}
            onChange={(e) => setCurrentWorkflow(e.target.value)}
          />
        </div>

        <div>
          <FieldLabel>Existing Tools Currently Used</FieldLabel>
          <MultiChipSelect
            options={TECHNOLOGY_TAGS}
            selected={existingTools as (typeof TECHNOLOGY_TAGS)[number][]}
            onChange={setExistingTools}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <FieldLabel>Desired Outcome</FieldLabel>
            <input
              type="text"
              className={inputBaseClass}
              placeholder="e.g. One-click daily report & low-stock alerts"
              value={desiredOutcome}
              onChange={(e) => setDesiredOutcome(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel>Operational Impact</FieldLabel>
            <input
              type="text"
              className={inputBaseClass}
              placeholder="e.g. 2+ hours/day wasted, stock write-offs"
              value={operationalImpact}
              onChange={(e) => setOperationalImpact(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel hint="INR (₹)">Expected Budget Min (Optional)</FieldLabel>
            <input
              type="number"
              min={0}
              className={inputBaseClass}
              placeholder="e.g. 15000"
              value={budgetMin}
              onChange={(e) => setBudgetMin(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel hint="INR (₹)">Expected Budget Max (Optional)</FieldLabel>
            <input
              type="number"
              min={0}
              className={inputBaseClass}
              placeholder="e.g. 30000"
              value={budgetMax}
              onChange={(e) => setBudgetMax(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel>Timeline Expectation</FieldLabel>
            <input
              type="text"
              className={inputBaseClass}
              placeholder="e.g. Within 4 weeks"
              value={timelineExpectation}
              onChange={(e) => setTimelineExpectation(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel>Constraints (Offline, Devices, Staff)</FieldLabel>
            <input
              type="text"
              className={inputBaseClass}
              placeholder="e.g. Must work on slow 4G and desktop Chrome"
              value={constraintsText}
              onChange={(e) => setConstraintsText(e.target.value)}
            />
          </div>
        </div>

        <div>
          <FieldLabel>Public Disclosure / Confidentiality Preference</FieldLabel>
          <ToggleGroup
            options={CONFIDENTIALITY_LEVELS}
            value={confidentiality}
            onChange={setConfidentiality}
            columns={3}
          />
          <p className="mt-1 text-[11px] text-zinc-500 dark:text-[#9ca396]">
            {confidentiality === 'Public'
              ? 'Organization name and city appear on the approved gig.'
              : confidentiality === 'Anonymized'
                ? 'Only industry and locality appear publicly; your name is hidden until contract.'
                : 'Client identity stays confidential until shortlisted / NDA stage.'}
          </p>
        </div>

        {errorMsg && <p className="text-xs font-bold text-[#EF4444]">{errorMsg}</p>}

        <div className="flex flex-wrap gap-2 border-t border-black/8 pt-3 dark:border-white/8">
          <Button
            type="button"
            variant="secondary"
            disabled={submitting}
            onClick={() => void handleSave('Draft')}
          >
            Save Draft
          </Button>
          <Button
            type="button"
            variant="accent"
            disabled={submitting}
            onClick={() => void handleSave('Submitted')}
          >
            <Send className="h-4 w-4" />
            {submitting ? 'Submitting...' : 'Submit for LEM Validation'}
          </Button>
        </div>
      </Card>
    </div>
  );
}

export function PitcherProblemsPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [submissions, setSubmissions] = useState<ProblemSubmission[]>([]);
  const [missingMigration, setMissingMigration] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [clarifications, setClarifications] = useState<ProblemClarification[]>([]);
  const [draft, setDraft] = useState<GigDraft | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [draftFeedback, setDraftFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    if (!profile) return;
    const res = await fetchMyProblemSubmissions(profile.id);
    setSubmissions(res.submissions);
    setMissingMigration(res.missingMigration);
    if (res.submissions.length > 0 && !selectedId) {
      setSelectedId(res.submissions[0].id);
    }
    setLoading(false);
  }, [profile, selectedId]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (!selectedId) return;
    void Promise.all([
      fetchClarificationsForSubmission(selectedId),
      fetchGigDraftBySubmission(selectedId),
    ]).then(([clars, gd]) => {
      setClarifications(clars);
      setDraft(gd);
      setDraftFeedback(gd?.pitcher_feedback ?? '');
    });
  }, [selectedId]);

  const selected = submissions.find((s) => s.id === selectedId) ?? null;

  const handleAnswerClarification = async (clarId: string) => {
    if (!profile || !answers[clarId]?.trim()) return;
    setBusy(true);
    try {
      await answerClarification(clarId, profile.id, answers[clarId]);
      const updated = await fetchClarificationsForSubmission(selectedId!);
      setClarifications(updated);
      setNotice('Clarification response recorded for LEM validation.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitDraft = async (subId: string) => {
    setBusy(true);
    try {
      await updateProblemSubmission(subId, { status: 'Submitted' });
      await loadList();
      setNotice('Draft submitted for LEM Admin validation.');
    } finally {
      setBusy(false);
    }
  };

  const handleDraftDecision = async (approved: boolean) => {
    if (!draft) return;
    setBusy(true);
    try {
      await submitPitcherDraftDecision(draft.id, approved, draftFeedback);
      const gd = await fetchGigDraftBySubmission(draft.submission_id);
      setDraft(gd);
      await loadList();
      setNotice(
        approved
          ? 'Scope approved! LEM Admin can now complete final checks and publish the gig.'
          : 'Feedback recorded. LEM will update the draft specification.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">My Problems &amp; PIE Scope Review</h1>
          <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
            Track validation progress, answer LEM clarification questions, and approve
            converted gig specifications before public release.
          </p>
        </div>
        <Button
          size="sm"
          variant="accent"
          onClick={() => navigate('/business/submit-problem')}
        >
          <Plus className="h-4 w-4" />
          Submit New Problem
        </Button>
      </div>

      {missingMigration && (
        <Card className="border-[#FACC15]/40 bg-[#FACC15]/10 text-xs">
          <strong>Database Migration Pending:</strong> Run{' '}
          <code>supabase/migrations/005_lem_ecosystem_foundation.sql</code> &amp;{' '}
          <code>006_lem_security_and_rls_hardening.sql</code> in Supabase to enable live
          problem submissions.
        </Card>
      )}

      {notice && (
        <div className="rounded-2xl bg-[#CBE6D4] px-4 py-2.5 text-xs font-bold text-[#111310]">
          {notice}
        </div>
      )}

      {loading ? (
        <Card className="py-10 text-center text-xs text-zinc-500">
          Loading problem submissions...
        </Card>
      ) : submissions.length === 0 ? (
        <Card className="py-12 text-center space-y-3">
          <ClipboardList className="mx-auto h-8 w-8 text-[#CCF033]" />
          <div className="text-sm font-bold">No problems submitted yet</div>
          <p className="mx-auto max-w-md text-xs text-zinc-500 dark:text-[#9ca396]">
            Describe any recurring manual task, operational bottleneck, or hardware/software
            challenge—LEM handles technical scoping.
          </p>
          <Button
            size="sm"
            variant="accent"
            onClick={() => navigate('/business/submit-problem')}
          >
            Submit Your First Problem
          </Button>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-4 space-y-2.5">
            <h2 className="text-sm font-bold">Submitted Problems ({submissions.length})</h2>
            <div className="space-y-2">
              {submissions.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(s.id);
                    setNotice(null);
                  }}
                  className={`w-full rounded-2xl border p-3 text-left text-xs transition-colors ${
                    s.id === selectedId
                      ? 'border-[#CCF033] bg-[#CCF033]/12'
                      : 'border-black/10 hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{s.submission_code}</span>
                    <Badge
                      variant={
                        s.status === 'Published'
                          ? 'lime'
                          : s.status === 'Clarification Required'
                            ? 'warning'
                            : s.status === 'Awaiting Approval' || s.status === 'Gig Draft'
                              ? 'mint'
                              : 'neutral'
                      }
                    >
                      {s.status}
                    </Badge>
                  </div>
                  <div className="mt-1 font-bold text-sm">{s.title}</div>
                  <div className="mt-0.5 text-[11px] text-zinc-500">
                    Updated {formatDateShort(s.updated_at)}
                  </div>
                </button>
              ))}
            </div>
          </Card>

          <div className="lg:col-span-8 space-y-4">
            {selected && (
              <>
                <Card className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-zinc-500">
                        {selected.submission_code} · Confidentiality: {selected.confidentiality_level}
                      </div>
                      <h2 className="text-lg font-bold">{selected.title}</h2>
                    </div>
                    <Badge variant="lime">{selected.status}</Badge>
                  </div>

                  {/* Lifecycle Stepper */}
                  <div className="flex flex-wrap gap-1.5">
                    {LIFECYCLE_STAGES.map((stage) => {
                      const active = selected.status === stage;
                      return (
                        <span
                          key={stage}
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            active
                              ? 'bg-[#CCF033] text-[#111310]'
                              : 'bg-black/5 text-zinc-500 dark:bg-white/8 dark:text-zinc-400'
                          }`}
                        >
                          {stage}
                        </span>
                      );
                    })}
                  </div>

                  <div className="grid gap-3 rounded-2xl bg-black/[0.04] p-3.5 text-xs dark:bg-white/[0.04]">
                    <div>
                      <strong>Context:</strong> {selected.business_context}
                    </div>
                    <div>
                      <strong>Difficulty:</strong> {selected.main_difficulty}
                    </div>
                    {selected.desired_outcome && (
                      <div>
                        <strong>Desired Outcome:</strong> {selected.desired_outcome}
                      </div>
                    )}
                  </div>

                  {selected.status === 'Draft' && (
                    <Button
                      size="sm"
                      variant="accent"
                      disabled={busy}
                      onClick={() => void handleSubmitDraft(selected.id)}
                    >
                      Submit Draft for LEM Validation
                    </Button>
                  )}
                </Card>

                {/* Clarifications */}
                <Card className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <MessageSquare className="h-4 w-4 text-[#FACC15]" />
                    Clarification Requests ({clarifications.length})
                  </div>
                  {clarifications.length === 0 ? (
                    <p className="text-xs text-zinc-500">
                      No clarification questions from LEM yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {clarifications.map((c) => (
                        <div
                          key={c.id}
                          className="rounded-2xl border border-black/10 p-3 text-xs space-y-2 dark:border-white/10"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant="warning">{c.category}</Badge>
                            <Badge variant={c.status === 'Open' ? 'danger' : 'mint'}>
                              {c.status}
                            </Badge>
                          </div>
                          <div className="font-bold">{c.question}</div>
                          {c.answer ? (
                            <div className="rounded-xl bg-[#CBE6D4]/20 p-2.5">
                              <strong>Your Answer:</strong> {c.answer}
                            </div>
                          ) : (
                            <div className="flex gap-2">
                              <input
                                type="text"
                                className={inputBaseClass}
                                placeholder="Write your answer..."
                                value={answers[c.id] ?? ''}
                                onChange={(e) =>
                                  setAnswers((prev) => ({
                                    ...prev,
                                    [c.id]: e.target.value,
                                  }))
                                }
                              />
                              <Button
                                size="sm"
                                variant="accent"
                                disabled={busy}
                                onClick={() => void handleAnswerClarification(c.id)}
                              >
                                Reply
                              </Button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                {/* PIE Gig Draft Scope Approval */}
                {draft && (
                  <Card tone="white" className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-bold text-[#111310]">
                        <Sparkles className="h-4 w-4 text-[#111310]" />
                        LEM PIE Gig Draft — Review &amp; Approve Scope
                      </div>
                      <Badge variant={draft.pitcher_approved ? 'lime' : 'warning'}>
                        {draft.pitcher_approved ? 'Scope Approved by You' : 'Awaiting Your Approval'}
                      </Badge>
                    </div>

                    <div className="space-y-1 text-[#111310]">
                      <div className="text-base font-bold">{draft.title}</div>
                      <p className="text-xs text-zinc-600">{draft.problem_statement}</p>
                    </div>

                    <div className="grid gap-3 text-xs text-[#111310] sm:grid-cols-2">
                      <div className="rounded-2xl bg-black/[0.04] p-3 space-y-1.5">
                        <div className="font-bold">Confirmed vs. Inferred Requirements</div>
                        {draft.functional_requirements.map((req) => (
                          <div key={req.id} className="flex items-start gap-1.5">
                            <Badge variant={req.origin === 'confirmed' ? 'mint' : 'warning'}>
                              {req.origin}
                            </Badge>
                            <span>{req.text}</span>
                          </div>
                        ))}
                      </div>
                      <div className="rounded-2xl bg-black/[0.04] p-3 space-y-1.5">
                        <div className="font-bold">Deliverables &amp; Acceptance Criteria</div>
                        {draft.deliverables.map((d) => (
                          <div key={d} className="flex items-start gap-1.5">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                            <span>{d}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {draft.missing_information.length > 0 && (
                      <div className="rounded-2xl border border-[#FACC15]/50 bg-[#FACC15]/15 p-3 text-xs text-[#111310]">
                        <div className="flex items-center gap-1.5 font-bold">
                          <AlertCircle className="h-4 w-4" />
                          Unconfirmed / Missing Information Flagged by PIE:
                        </div>
                        <ul className="mt-1 list-disc pl-4 space-y-0.5">
                          {draft.missing_information.map((m) => (
                            <li key={m}>{m}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="space-y-2 border-t border-black/10 pt-3">
                      <FieldLabel>Scope Feedback / Clarification Note (Optional)</FieldLabel>
                      <input
                        type="text"
                        className={inputBaseClass}
                        placeholder="Confirm requirements or note changes needed before publish..."
                        value={draftFeedback}
                        onChange={(e) => setDraftFeedback(e.target.value)}
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="accent"
                          disabled={busy || draft.published_gig_id !== null}
                          onClick={() => void handleDraftDecision(true)}
                        >
                          <ShieldCheck className="h-4 w-4" />
                          Approve Scope for Publication
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={busy || draft.published_gig_id !== null}
                          onClick={() => void handleDraftDecision(false)}
                        >
                          Request Scope Changes
                        </Button>
                        {draft.published_gig_id && (
                          <Button
                            size="sm"
                            variant="mint"
                            onClick={() => navigate(`/gigs/${draft.published_gig_id}`)}
                          >
                            View Published Gig →
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
