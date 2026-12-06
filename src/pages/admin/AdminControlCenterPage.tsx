import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  Banknote,
  Building2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Globe,
  Lock,
  Radar,
  Scale,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLem } from '@/context/LemContext';
import {
  askClarificationAdmin,
  createPaymentOrderAdmin,
  fetchAdminControlCenterSnapshot,
  promoteBtnaProblemToSubmissionAdmin,
  publishGigDraftAdmin,
  resolveDisputeAdmin,
  reviewDeliverable,
  reviewProposalAdmin,
  reviewSkillGateAttemptAdmin,
  updateSubmissionStatusAdmin,
  updateUserAccountStatusAdmin,
  upsertGigDraftAdmin,
  verifyBusinessMembershipAdmin,
} from '@/services/ecosystemService';
import { deterministicPieProvider } from '@/services/pieEngine';
import { getActivePaymentProvider } from '@/services/paymentProvider';
import { formatDateShort } from '@/lib/utils';
import {
  ENGINEERING_DISCIPLINES,
  SKILLGATE_LEVELS,
  type AdminAuditLog,
  type ConfidentialityLevel,
  type ContactInquiry,
  type Contract,
  type Deliverable,
  type Dispute,
  type GigApplication,
  type GigDraft,
  type MarketplaceGig,
  type PaymentOrder,
  type ProblemClarification,
  type ProblemSubmission,
  type RefundRequest,
  type SettlementRecord,
  type SkillGateAttempt,
  type SkillGateLevel,
  type SolverCertification,
  type UserProfile,
} from '@/types/marketplace';
import {
  Badge,
  Button,
  Card,
  FieldLabel,
  MultiChipSelect,
  inputBaseClass,
  textareaBaseClass,
} from '@/components/ui/Primitives';

type AdminTab =
  | 'overview'
  | 'problems'
  | 'btna'
  | 'skillgate'
  | 'proposals_qa'
  | 'users'
  | 'finance'
  | 'audit';

interface AdminSnapshot {
  missingMigration: boolean;
  users: UserProfile[];
  memberships: {
    id: string;
    user_id: string;
    business_id: string;
    membership_role: string;
    verification_status: string;
    verification_notes: string | null;
    created_at: string;
  }[];
  submissions: ProblemSubmission[];
  drafts: GigDraft[];
  gigs: MarketplaceGig[];
  applications: GigApplication[];
  attempts: SkillGateAttempt[];
  certifications: SolverCertification[];
  contracts: Contract[];
  deliverables: Deliverable[];
  disputes: Dispute[];
  orders: PaymentOrder[];
  settlements: SettlementRecord[];
  refunds: RefundRequest[];
  auditLogs: AdminAuditLog[];
  inquiries: ContactInquiry[];
}

export function AdminControlCenterPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { problems: btnaProblems, businesses: btnaBusinesses } = useLem();
  const paymentProvider = getActivePaymentProvider();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [snap, setSnap] = useState<AdminSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Selected submission & PIE draft editor state
  const [selectedSubId, setSelectedSubId] = useState<string>('');
  const [clarQuestion, setClarQuestion] = useState('');
  const [clarCategory, setClarCategory] = useState<ProblemClarification['category']>('Scope');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftOverview, setDraftOverview] = useState('');
  const [draftStatement, setDraftStatement] = useState('');
  const [draftDisciplines, setDraftDisciplines] = useState<string[]>(['Software Engineering']);
  const [draftSkillsText, setDraftSkillsText] = useState('');
  const [draftCertCat, setDraftCertCat] = useState('');
  const [draftCertLevel, setDraftCertLevel] = useState<SkillGateLevel>('LEM Verified');
  const [draftBudgetMin, setDraftBudgetMin] = useState('');
  const [draftBudgetMax, setDraftBudgetMax] = useState('');
  const [draftTimeline, setDraftTimeline] = useState('');
  const [draftComplexity, setDraftComplexity] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [activePieDraft, setActivePieDraft] = useState<Omit<
    GigDraft,
    | 'id'
    | 'submission_id'
    | 'created_by'
    | 'pitcher_approved'
    | 'pitcher_approved_at'
    | 'pitcher_feedback'
    | 'admin_approved'
    | 'admin_approved_at'
    | 'published_gig_id'
    | 'created_at'
    | 'updated_at'
  > | null>(null);

  // BTNA Bridge state
  const [btnaProbId, setBtnaProbId] = useState('');
  const [sanitizedTitle, setSanitizedTitle] = useState('');
  const [sanitizedContext, setSanitizedContext] = useState('');
  const [sanitizedDifficulty, setSanitizedDifficulty] = useState('');
  const [disclosureConfirmed, setDisclosureConfirmed] = useState(false);
  const [btnaConf, setBtnaConf] = useState<ConfidentialityLevel>('Anonymized');

  // SkillGate Review state
  const [sgPractical, setSgPractical] = useState<Record<string, string>>({});
  const [sgQuality, setSgQuality] = useState<Record<string, string>>({});
  const [sgDocs, setSgDocs] = useState<Record<string, string>>({});
  const [sgNotes, setSgNotes] = useState<Record<string, string>>({});

  // Proposal Review / QA / Dispute state
  const [propScore, setPropScore] = useState<Record<string, string>>({});
  const [propNotes, setPropNotes] = useState<Record<string, string>>({});
  const [qaFeedback, setQaFeedback] = useState<Record<string, string>>({});
  const [disputeNotes, setDisputeNotes] = useState<Record<string, string>>({});

  const loadSnapshot = useCallback(async () => {
    const res = await fetchAdminControlCenterSnapshot();
    if (res) {
      setSnap(res);
      if (res.submissions.length > 0 && !selectedSubId) {
        setSelectedSubId(res.submissions[0].id);
      }
    }
    setLoading(false);
  }, [selectedSubId]);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot]);

  const selectedSub = snap?.submissions.find((s) => s.id === selectedSubId) ?? null;
  const existingDraft = snap?.drafts.find((d) => d.submission_id === selectedSubId) ?? null;

  useEffect(() => {
    if (!selectedSub) return;
    if (existingDraft) {
      setDraftTitle(existingDraft.title);
      setDraftOverview(existingDraft.overview);
      setDraftStatement(existingDraft.problem_statement);
      setDraftDisciplines(existingDraft.engineering_disciplines);
      setDraftSkillsText(existingDraft.required_skills.join(', '));
      setDraftCertCat(existingDraft.required_certification_category ?? '');
      setDraftCertLevel(existingDraft.required_certification_level ?? 'LEM Verified');
      setDraftBudgetMin(existingDraft.budget_min ? String(existingDraft.budget_min) : '');
      setDraftBudgetMax(existingDraft.budget_max ? String(existingDraft.budget_max) : '');
      setDraftTimeline(existingDraft.timeline ?? '');
      setDraftComplexity(existingDraft.complexity);
      setActivePieDraft(existingDraft);
    } else {
      setDraftTitle(selectedSub.title);
      setDraftOverview('');
      setDraftStatement(selectedSub.main_difficulty);
      setDraftDisciplines(['Software Engineering']);
      setDraftSkillsText('');
      setDraftCertCat('');
      setDraftBudgetMin(selectedSub.budget_min ? String(selectedSub.budget_min) : '');
      setDraftBudgetMax(selectedSub.budget_max ? String(selectedSub.budget_max) : '');
      setDraftTimeline(selectedSub.timeline_expectation ?? '');
      setDraftComplexity('Medium');
      setActivePieDraft(null);
    }
  }, [selectedSubId, existingDraft, selectedSub]);

  const handleRunPie = async () => {
    if (!selectedSub) return;
    setBusy(true);
    setNotice(null);
    try {
      const analyzed = await deterministicPieProvider.analyze({ submission: selectedSub });
      setActivePieDraft(analyzed);
      setDraftTitle(analyzed.title);
      setDraftOverview(analyzed.overview);
      setDraftStatement(analyzed.problem_statement);
      setDraftDisciplines(analyzed.engineering_disciplines);
      setDraftSkillsText(analyzed.required_skills.join(', '));
      setDraftCertCat(analyzed.required_certification_category ?? '');
      setDraftCertLevel(analyzed.required_certification_level ?? 'LEM Verified');
      setDraftBudgetMin(analyzed.budget_min ? String(analyzed.budget_min) : '');
      setDraftBudgetMax(analyzed.budget_max ? String(analyzed.budget_max) : '');
      setDraftTimeline(analyzed.timeline ?? '');
      setDraftComplexity(analyzed.complexity);
      setNotice('PIE deterministic analysis generated draft specification. Review before saving.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveGigDraft = async () => {
    if (!profile || !selectedSub) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const base =
        activePieDraft ??
        (await deterministicPieProvider.analyze({ submission: selectedSub }));
      await upsertGigDraftAdmin(profile.id, selectedSub.id, {
        ...base,
        title: draftTitle.trim(),
        overview: draftOverview.trim() || base.overview,
        problem_statement: draftStatement.trim(),
        engineering_disciplines: draftDisciplines,
        required_skills: draftSkillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        required_certification_category: draftCertCat.trim() || null,
        required_certification_level: draftCertCat.trim() ? draftCertLevel : null,
        budget_min: draftBudgetMin ? Number(draftBudgetMin) : null,
        budget_max: draftBudgetMax ? Number(draftBudgetMax) : null,
        timeline: draftTimeline.trim() || null,
        complexity: draftComplexity,
      });
      await loadSnapshot();
      setNotice('Gig Draft saved. Pitcher can now review & approve scope.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save Gig Draft.');
    } finally {
      setBusy(false);
    }
  };

  const handlePublishDraft = async (overrideBtna = false) => {
    if (!existingDraft) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const gigId = await publishGigDraftAdmin(existingDraft.id, overrideBtna);
      await loadSnapshot();
      setNotice(`Gig published to marketplace! ID: ${gigId}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Publication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleAskClarification = async () => {
    if (!profile || !selectedSub || !clarQuestion.trim()) return;
    setBusy(true);
    try {
      await askClarificationAdmin({
        submission_id: selectedSub.id,
        asked_by: profile.id,
        category: clarCategory,
        question: clarQuestion,
      });
      setClarQuestion('');
      await loadSnapshot();
      setNotice('Clarification request sent to Problem Pitcher.');
    } finally {
      setBusy(false);
    }
  };

  const handlePromoteBtna = async () => {
    if (!btnaProbId) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await promoteBtnaProblemToSubmissionAdmin({
        problemId: btnaProbId,
        sanitizedTitle,
        sanitizedContext,
        sanitizedDifficulty,
        disclosureConfirmed,
        confidentialityLevel: btnaConf,
        notes: 'Sanitized via LEM Admin Control Center',
      });
      setDisclosureConfirmed(false);
      await loadSnapshot();
      setNotice('Private BTNA problem sanitized and moved to Problem Submissions queue.');
      setTab('problems');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'BTNA promotion failed.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <Card className="py-12 text-center text-xs text-zinc-500">
        Loading LEM Admin Control Center...
      </Card>
    );
  }

  const solvers = (snap?.users ?? []).filter((u) => u.role === 'engineer');
  const pitchers = (snap?.users ?? []).filter((u) => u.role === 'business');
  const activeGigs = (snap?.gigs ?? []).filter((g) =>
    ['Published', 'Application Received', 'Assigned', 'In Progress'].includes(
      g.publication_status
    )
  );
  const zeroApplicantGigs = activeGigs.filter(
    (g) => !(snap?.applications ?? []).some((a) => a.gig_id === g.id)
  );
  const totalCollected = (snap?.orders ?? [])
    .filter((o) => o.status === 'Completed')
    .reduce((s, o) => s + Number(o.gross_amount || 0), 0);
  const payableSolvers = (snap?.settlements ?? [])
    .filter((s) => s.eligibility_status === 'Eligible' && s.payout_status !== 'Completed')
    .reduce((s, x) => s + Number(x.net_payable || 0), 0);
  const lemCommission = (snap?.orders ?? [])
    .filter((o) => o.status === 'Completed')
    .reduce((s, o) => s + Number(o.platform_fee_amount || 0), 0);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold">LEM Admin Control Center</h1>
            <Badge variant="lime">Authorized Admin</Badge>
          </div>
          <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
            Govern problem validation, PIE specs, SkillGate evaluations, joint QA, finance
            ledger, disputes, and BTNA privacy boundaries.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="mint" onClick={() => navigate('/studio')}>
            <Radar className="h-3.5 w-3.5" />
            BTNA Studio
          </Button>
          <Button size="sm" variant="secondary" onClick={() => navigate('/studio/intelligence')}>
            Prospect Intel
          </Button>
          <Button size="sm" variant="secondary" onClick={() => navigate('/studio/map')}>
            <Globe className="h-3.5 w-3.5" />
            Prospect Map
          </Button>
        </div>
      </div>

      {snap?.missingMigration && (
        <Card className="border-[#FACC15]/40 bg-[#FACC15]/10 text-xs">
          <strong>Database Migrations 005 / 006 / 007 Not Yet Applied:</strong> Run the SQL
          migrations in <code>supabase/migrations/</code> to unlock PIE drafts, SkillGate,
          ContractFlow, and Admin Audit Logs on your live Supabase project.
        </Card>
      )}

      {notice && (
        <div className="rounded-2xl bg-[#CBE6D4] px-4 py-2.5 text-xs font-bold text-[#111310]">
          {notice}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-2xl bg-[#EF4444]/15 px-4 py-2.5 text-xs font-bold text-[#EF4444]">
          {errorMsg}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'overview', label: 'Overview & Analytics', icon: Activity },
            { id: 'problems', label: `Validation & PIE (${snap?.submissions.length ?? 0})`, icon: Sparkles },
            { id: 'btna', label: `BTNA Sanitize Bridge (${btnaProblems.length})`, icon: Lock },
            { id: 'skillgate', label: `SkillGate Queue (${snap?.attempts.filter((a) => a.status === 'Needs Review').length ?? 0})`, icon: Award },
            { id: 'proposals_qa', label: `Proposals & QA (${snap?.deliverables.length ?? 0})`, icon: ClipboardCheck },
            { id: 'users', label: `Users & Orgs (${snap?.users.length ?? 0})`, icon: Users },
            { id: 'finance', label: `Finance & Disputes (${snap?.disputes.length ?? 0})`, icon: Banknote },
            { id: 'audit', label: `Audit Logs (${snap?.auditLogs.length ?? 0})`, icon: FileText },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-colors ${
                tab === item.id
                  ? 'bg-[#CCF033] text-[#111310]'
                  : 'border border-black/10 bg-white text-zinc-700 hover:bg-black/5 dark:border-white/10 dark:bg-[#151713] dark:text-zinc-300'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Overview & Analytics */}
      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Card tone="white">
              <div className="text-xs font-bold text-zinc-600">Problems Submitted</div>
              <div className="mt-2 text-2xl font-bold text-[#111310] tabular-nums">
                {snap?.submissions.length ?? 0}
              </div>
              <div className="mt-1 text-[11px] text-zinc-500">
                Validated:{' '}
                {(snap?.submissions ?? []).filter((s) =>
                  ['Validated', 'Gig Draft', 'Awaiting Approval', 'Published'].includes(s.status)
                ).length}
              </div>
            </Card>
            <Card tone="mint">
              <div className="text-xs font-bold text-[#111310]/80">Public Gigs Active</div>
              <div className="mt-2 text-2xl font-bold text-[#111310] tabular-nums">
                {activeGigs.length}
              </div>
              <div className="mt-1 text-[11px] text-[#111310]/70">
                Zero applicants: {zeroApplicantGigs.length}
              </div>
            </Card>
            <Card>
              <div className="text-xs font-bold text-zinc-500">Solvers / Pitchers</div>
              <div className="mt-2 text-2xl font-bold tabular-nums">
                {solvers.length} / {pitchers.length}
              </div>
              <div className="mt-1 text-[11px] text-zinc-500">
                SkillGate certs: {snap?.certifications.filter((c) => c.status === 'Active').length ?? 0}
              </div>
            </Card>
            <Card tone="lime">
              <div className="text-xs font-bold text-[#111310]/80">Contracts &amp; Disputes</div>
              <div className="mt-2 text-2xl font-bold text-[#111310] tabular-nums">
                {snap?.contracts.length ?? 0} / {snap?.disputes.filter((d) => d.status === 'Open').length ?? 0}
              </div>
              <div className="mt-1 text-[11px] text-[#111310]/75">
                Active contracts / Open disputes
              </div>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <Card className="space-y-1">
              <div className="text-xs font-bold text-zinc-500">Collected Orders (Reconciled)</div>
              <div className="text-xl font-bold tabular-nums">
                ₹{totalCollected.toLocaleString('en-IN')}
              </div>
            </Card>
            <Card className="space-y-1">
              <div className="text-xs font-bold text-zinc-500">Eligible Payable to Solvers</div>
              <div className="text-xl font-bold tabular-nums text-[#CCF033] [.light_&]:text-emerald-700">
                ₹{payableSolvers.toLocaleString('en-IN')}
              </div>
            </Card>
            <Card className="space-y-1">
              <div className="text-xs font-bold text-zinc-500">LEM Commission Reconciled</div>
              <div className="text-xl font-bold tabular-nums">
                ₹{lemCommission.toLocaleString('en-IN')}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: Problem Validation & PIE Draft Engine */}
      {tab === 'problems' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-4 space-y-2.5">
            <h2 className="text-sm font-bold">
              Problem Submissions ({snap?.submissions.length ?? 0})
            </h2>
            {(snap?.submissions.length ?? 0) === 0 ? (
              <p className="text-xs text-zinc-500">No submissions yet.</p>
            ) : (
              <div className="space-y-2">
                {snap?.submissions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSubId(s.id)}
                    className={`w-full rounded-2xl border p-3 text-left text-xs ${
                      s.id === selectedSubId
                        ? 'border-[#CCF033] bg-[#CCF033]/15'
                        : 'border-black/10 hover:bg-black/5 dark:border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{s.submission_code}</span>
                      <Badge variant="mint">{s.status}</Badge>
                    </div>
                    <div className="mt-1 font-bold text-sm">{s.title}</div>
                    <div className="mt-0.5 text-[11px] text-zinc-500">
                      Origin: {s.origin_type} · {s.confidentiality_level}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </Card>

          <Card className="lg:col-span-8 space-y-4">
            {!selectedSub ? (
              <div className="py-12 text-center text-xs text-zinc-500">
                Select a problem submission on the left to validate or run PIE.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-black/8 pb-3 dark:border-white/8">
                  <div>
                    <div className="text-xs text-zinc-500">
                      {selectedSub.submission_code} · Origin: {selectedSub.origin_type}
                    </div>
                    <h2 className="text-base font-bold">{selectedSub.title}</h2>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      size="sm"
                      variant="mint"
                      disabled={busy}
                      onClick={() =>
                        void updateSubmissionStatusAdmin(
                          profile!.id,
                          selectedSub.id,
                          'Validated'
                        ).then(loadSnapshot)
                      }
                    >
                      Mark Validated
                    </Button>
                    <Button
                      size="sm"
                      variant="accent"
                      disabled={busy}
                      onClick={() => void handleRunPie()}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Run PIE Analyzer
                    </Button>
                  </div>
                </div>

                <div className="rounded-2xl bg-black/[0.04] p-3 text-xs space-y-1 dark:bg-white/[0.04]">
                  <div>
                    <strong>Context:</strong> {selectedSub.business_context}
                  </div>
                  <div>
                    <strong>Difficulty:</strong> {selectedSub.main_difficulty}
                  </div>
                  {selectedSub.desired_outcome && (
                    <div>
                      <strong>Desired Outcome:</strong> {selectedSub.desired_outcome}
                    </div>
                  )}
                </div>

                {/* Ask Clarification */}
                <div className="grid gap-2 sm:grid-cols-4">
                  <select
                    className={inputBaseClass}
                    value={clarCategory}
                    onChange={(e) =>
                      setClarCategory(e.target.value as ProblemClarification['category'])
                    }
                  >
                    <option value="Scope">Scope</option>
                    <option value="Technical">Technical</option>
                    <option value="Constraints">Constraints</option>
                    <option value="Budget">Budget</option>
                    <option value="Timeline">Timeline</option>
                  </select>
                  <input
                    type="text"
                    className={`${inputBaseClass} sm:col-span-2`}
                    placeholder="Ask clarification question to Problem Pitcher..."
                    value={clarQuestion}
                    onChange={(e) => setClarQuestion(e.target.value)}
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => void handleAskClarification()}
                  >
                    Send Question
                  </Button>
                </div>

                {/* PIE Gig Draft Editor & Dual Approval Gate */}
                <div className="space-y-3 border-t border-black/8 pt-3 dark:border-white/8">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold">Standardized Gig Draft (PIE Output)</h3>
                    {existingDraft && (
                      <div className="flex gap-1.5">
                        <Badge variant={existingDraft.pitcher_approved ? 'lime' : 'warning'}>
                          Pitcher: {existingDraft.pitcher_approved ? 'Approved' : 'Pending'}
                        </Badge>
                        <Badge variant={existingDraft.admin_approved ? 'mint' : 'neutral'}>
                          Admin: {existingDraft.admin_approved ? 'Approved' : 'Draft'}
                        </Badge>
                      </div>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <FieldLabel required>Gig Title</FieldLabel>
                      <input
                        type="text"
                        className={inputBaseClass}
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <FieldLabel required>Problem Statement</FieldLabel>
                      <textarea
                        rows={3}
                        className={textareaBaseClass}
                        value={draftStatement}
                        onChange={(e) => setDraftStatement(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel>Required Skills (comma separated)</FieldLabel>
                      <input
                        type="text"
                        className={inputBaseClass}
                        value={draftSkillsText}
                        onChange={(e) => setDraftSkillsText(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel>Timeline</FieldLabel>
                      <input
                        type="text"
                        className={inputBaseClass}
                        value={draftTimeline}
                        onChange={(e) => setDraftTimeline(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel>Budget Min (INR)</FieldLabel>
                      <input
                        type="number"
                        className={inputBaseClass}
                        value={draftBudgetMin}
                        onChange={(e) => setDraftBudgetMin(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel>Budget Max (INR)</FieldLabel>
                      <input
                        type="number"
                        className={inputBaseClass}
                        value={draftBudgetMax}
                        onChange={(e) => setDraftBudgetMax(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel>Required SkillGate Category (Optional)</FieldLabel>
                      <select
                        className={inputBaseClass}
                        value={draftCertCat}
                        onChange={(e) => setDraftCertCat(e.target.value)}
                      >
                        <option value="">No certification gate</option>
                        {ENGINEERING_DISCIPLINES.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <FieldLabel>Required SkillGate Level</FieldLabel>
                      <select
                        className={inputBaseClass}
                        value={draftCertLevel}
                        onChange={(e) => setDraftCertLevel(e.target.value as SkillGateLevel)}
                      >
                        {SKILLGATE_LEVELS.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {lvl}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <FieldLabel>Engineering Disciplines</FieldLabel>
                    <MultiChipSelect
                      options={ENGINEERING_DISCIPLINES}
                      selected={draftDisciplines as (typeof ENGINEERING_DISCIPLINES)[number][]}
                      onChange={setDraftDisciplines}
                    />
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button
                      size="sm"
                      variant="mint"
                      disabled={busy}
                      onClick={() => void handleSaveGigDraft()}
                    >
                      Save Gig Draft for Pitcher Review
                    </Button>
                    {existingDraft && !existingDraft.published_gig_id && (
                      <Button
                        size="sm"
                        variant="accent"
                        disabled={busy}
                        onClick={() =>
                          void handlePublishDraft(
                            selectedSub.origin_type === 'sanitized_btna'
                          )
                        }
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Approve &amp; Publish to Marketplace
                      </Button>
                    )}
                  </div>
                </div>
              </>
            )}
          </Card>
        </div>
      )}

      {/* TAB 3: Private BTNA to Public Submission Bridge */}
      {tab === 'btna' && (
        <Card className="space-y-4">
          <div className="flex items-start gap-2.5">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#FACC15]" />
            <div>
              <h2 className="text-base font-bold">
                Private BTNA → Sanitized Submission Bridge
              </h2>
              <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
                Explicitly strips phone numbers, surveyor notes, and internal financials,
                verifies business disclosure consent, and logs to{' '}
                <code>private_research.sanitization_records</code>.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel required>Select Private BTNA Problem</FieldLabel>
              <select
                className={inputBaseClass}
                value={btnaProbId}
                onChange={(e) => {
                  const id = e.target.value;
                  setBtnaProbId(id);
                  const p = btnaProblems.find((x) => x.id === id);
                  const b = btnaBusinesses.find((x) => x.id === p?.business_id);
                  if (p) {
                    setSanitizedTitle(p.title);
                    setSanitizedContext(
                      `Local ${b?.industry ?? 'SME'} unit in ${b?.locality ?? 'Greater Noida'} seeking operational improvement.`
                    );
                    setSanitizedDifficulty(p.description);
                  }
                }}
              >
                <option value="">Choose a surveyed BTNA problem...</option>
                {btnaProblems.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.problem_code} — {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <FieldLabel>Confidentiality Mode</FieldLabel>
              <select
                className={inputBaseClass}
                value={btnaConf}
                onChange={(e) => setBtnaConf(e.target.value as ConfidentialityLevel)}
              >
                <option value="Anonymized">Anonymized (Hide Business Name)</option>
                <option value="Public">Public (Business Name Visible)</option>
                <option value="Restricted">Restricted (Confidential Client)</option>
              </select>
            </div>
          </div>

          {btnaProbId && (
            <div className="space-y-3">
              <div>
                <FieldLabel required>Sanitized Submission Title</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  value={sanitizedTitle}
                  onChange={(e) => setSanitizedTitle(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel required>Sanitized Context (No Phone / Personal PII)</FieldLabel>
                <textarea
                  rows={2}
                  className={textareaBaseClass}
                  value={sanitizedContext}
                  onChange={(e) => setSanitizedContext(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel required>Sanitized Problem Statement</FieldLabel>
                <textarea
                  rows={3}
                  className={textareaBaseClass}
                  value={sanitizedDifficulty}
                  onChange={(e) => setSanitizedDifficulty(e.target.value)}
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={disclosureConfirmed}
                  onChange={(e) => setDisclosureConfirmed(e.target.checked)}
                  className="h-4 w-4 accent-[#CCF033]"
                />
                I confirm business disclosure permission was verified and private BTNA PII is removed.
              </label>
              <Button
                size="sm"
                variant="accent"
                disabled={busy || !disclosureConfirmed}
                onClick={() => void handlePromoteBtna()}
              >
                Promote to Sanitized Problem Submission
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* TAB 4: SkillGate Review Queue */}
      {tab === 'skillgate' && (
        <Card className="space-y-4">
          <h2 className="text-base font-bold">
            SkillGate Practical Evaluations ({snap?.attempts.length ?? 0})
          </h2>
          {(snap?.attempts.length ?? 0) === 0 ? (
            <p className="text-xs text-zinc-500">No SkillGate attempts submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {snap?.attempts.map((att) => {
                const solver = snap.users.find((u) => u.id === att.solver_id);
                return (
                  <div
                    key={att.id}
                    className="rounded-2xl border border-black/10 p-4 text-xs space-y-3 dark:border-white/10"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm">
                          {solver?.display_name ?? att.solver_id}
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          Knowledge Score: {att.knowledge_score ?? '—'}% · Submitted{' '}
                          {att.submitted_at ? formatDateShort(att.submitted_at) : 'In Progress'}
                        </div>
                      </div>
                      <Badge variant={att.status === 'Passed' ? 'lime' : 'warning'}>
                        {att.status}
                      </Badge>
                    </div>

                    {att.practical_repo_url && (
                      <a
                        href={att.practical_repo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-[#CCF033] [.light_&]:text-blue-600 hover:underline"
                      >
                        Inspect Practical Repository <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {att.practical_notes && (
                      <p className="rounded-xl bg-black/[0.04] p-2.5 dark:bg-white/[0.04]">
                        {att.practical_notes}
                      </p>
                    )}

                    {att.status === 'Needs Review' && (
                      <div className="grid gap-2 border-t border-black/8 pt-3 sm:grid-cols-4 dark:border-white/8">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          className={inputBaseClass}
                          placeholder="Practical % (35%)"
                          value={sgPractical[att.id] ?? '80'}
                          onChange={(e) =>
                            setSgPractical((p) => ({ ...p, [att.id]: e.target.value }))
                          }
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          className={inputBaseClass}
                          placeholder="Code Quality % (15%)"
                          value={sgQuality[att.id] ?? '80'}
                          onChange={(e) =>
                            setSgQuality((p) => ({ ...p, [att.id]: e.target.value }))
                          }
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          className={inputBaseClass}
                          placeholder="Docs % (10%)"
                          value={sgDocs[att.id] ?? '80'}
                          onChange={(e) =>
                            setSgDocs((p) => ({ ...p, [att.id]: e.target.value }))
                          }
                        />
                        <input
                          type="text"
                          className={inputBaseClass}
                          placeholder="Reviewer feedback"
                          value={sgNotes[att.id] ?? ''}
                          onChange={(e) =>
                            setSgNotes((p) => ({ ...p, [att.id]: e.target.value }))
                          }
                        />
                        <div className="sm:col-span-4 flex gap-2">
                          <Button
                            size="sm"
                            variant="accent"
                            disabled={busy}
                            onClick={() =>
                              void reviewSkillGateAttemptAdmin({
                                attemptId: att.id,
                                practicalScore: Number(sgPractical[att.id] ?? 80),
                                codeQualityScore: Number(sgQuality[att.id] ?? 80),
                                documentationScore: Number(sgDocs[att.id] ?? 80),
                                decision: 'Passed',
                                notes: sgNotes[att.id] ?? 'Verified practical submission.',
                              }).then(loadSnapshot)
                            }
                          >
                            Pass &amp; Issue Category Certificate
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={busy}
                            onClick={() =>
                              void reviewSkillGateAttemptAdmin({
                                attemptId: att.id,
                                practicalScore: Number(sgPractical[att.id] ?? 40),
                                codeQualityScore: Number(sgQuality[att.id] ?? 40),
                                documentationScore: Number(sgDocs[att.id] ?? 40),
                                decision: 'Failed',
                                notes: sgNotes[att.id] ?? 'Practical implementation incomplete.',
                              }).then(loadSnapshot)
                            }
                          >
                            Fail Attempt
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* TAB 5: Joint Proposals & Deliverable QA */}
      {tab === 'proposals_qa' && (
        <div className="space-y-5">
          <Card className="space-y-3">
            <h2 className="text-base font-bold">
              Proposal Technical Review ({snap?.applications.length ?? 0})
            </h2>
            {(snap?.applications ?? []).map((app) => {
              const solver = snap?.users.find((u) => u.id === app.engineer_id);
              return (
                <div
                  key={app.id}
                  className="rounded-2xl border border-black/10 p-3.5 text-xs space-y-2 dark:border-white/10"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-sm">
                        {solver?.display_name ?? app.engineer_id}
                      </span>{' '}
                      · Status: <strong>{app.status}</strong>
                    </div>
                    <Badge variant="mint">
                      LEM Review: {app.admin_review_status ?? 'Pending'}
                    </Badge>
                  </div>
                  <p className="text-zinc-500">{app.proposed_solution}</p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      className={inputBaseClass}
                      placeholder="Technical feasibility score (0-100)"
                      value={propScore[app.id] ?? ''}
                      onChange={(e) =>
                        setPropScore((p) => ({ ...p, [app.id]: e.target.value }))
                      }
                    />
                    <input
                      type="text"
                      className={inputBaseClass}
                      placeholder="LEM review note for Problem Pitcher"
                      value={propNotes[app.id] ?? ''}
                      onChange={(e) =>
                        setPropNotes((p) => ({ ...p, [app.id]: e.target.value }))
                      }
                    />
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        variant="accent"
                        onClick={() =>
                          void reviewProposalAdmin(
                            profile!.id,
                            app.id,
                            'Recommended',
                            propScore[app.id] ? Number(propScore[app.id]) : null,
                            propNotes[app.id] ?? ''
                          ).then(loadSnapshot)
                        }
                      >
                        Recommend
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          void reviewProposalAdmin(
                            profile!.id,
                            app.id,
                            'Needs Review',
                            propScore[app.id] ? Number(propScore[app.id]) : null,
                            propNotes[app.id] ?? ''
                          ).then(loadSnapshot)
                        }
                      >
                        Flag
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </Card>

          <Card className="space-y-3">
            <h2 className="text-base font-bold">
              Deliverable Quality Assurance ({snap?.deliverables.length ?? 0})
            </h2>
            {(snap?.deliverables ?? []).map((d) => (
              <div
                key={d.id}
                className="rounded-2xl border border-black/10 p-3.5 text-xs space-y-2 dark:border-white/10"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-sm">
                    {d.title} (v{d.version_number})
                  </div>
                  <div className="flex gap-1.5">
                    <Badge variant="mint">Pitcher: {d.pitcher_decision ?? 'Pending'}</Badge>
                    <Badge variant="lime">LEM QA: {d.lem_qa_decision ?? 'Pending'}</Badge>
                  </div>
                </div>
                <p>{d.summary_notes}</p>
                {d.status !== 'Final Acceptance' && (
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      className={`${inputBaseClass} flex-1`}
                      placeholder="QA verification notes..."
                      value={qaFeedback[d.id] ?? ''}
                      onChange={(e) =>
                        setQaFeedback((p) => ({ ...p, [d.id]: e.target.value }))
                      }
                    />
                    <Button
                      size="sm"
                      variant="accent"
                      onClick={() =>
                        void reviewDeliverable(
                          d.id,
                          'Verified',
                          qaFeedback[d.id] ?? 'Verified by LEM QA'
                        ).then(loadSnapshot)
                      }
                    >
                      Verify QA
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        void reviewDeliverable(
                          d.id,
                          'Revision Requested',
                          qaFeedback[d.id] ?? 'Revisions requested by LEM QA'
                        ).then(loadSnapshot)
                      }
                    >
                      Request Revision
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* TAB 6: Users & Organization Verification */}
      {tab === 'users' && (
        <div className="space-y-5">
          <Card className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Building2 className="h-4 w-4 text-[#CCF033]" />
              Organization Claim &amp; Verification Requests ({snap?.memberships.length ?? 0})
            </div>
            {(snap?.memberships ?? []).map((m) => {
              const user = snap?.users.find((u) => u.id === m.user_id);
              return (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-black/10 p-3 text-xs dark:border-white/10"
                >
                  <div>
                    <div className="font-bold">
                      {user?.display_name ?? m.user_id} · {m.membership_role}
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      Business ID: {m.business_id} · {m.verification_notes}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        m.verification_status === 'Verified'
                          ? 'lime'
                          : m.verification_status === 'Rejected'
                            ? 'rose'
                            : 'warning'
                      }
                    >
                      {m.verification_status}
                    </Badge>
                    {m.verification_status !== 'Verified' && (
                      <Button
                        size="sm"
                        variant="accent"
                        onClick={() =>
                          void verifyBusinessMembershipAdmin(
                            profile!.id,
                            m.id,
                            m.business_id,
                            'Verified'
                          ).then(loadSnapshot)
                        }
                      >
                        Verify
                      </Button>
                    )}
                    {m.verification_status !== 'Rejected' && (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() =>
                          void verifyBusinessMembershipAdmin(
                            profile!.id,
                            m.id,
                            m.business_id,
                            'Rejected'
                          ).then(loadSnapshot)
                        }
                      >
                        Reject
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </Card>

          <Card className="space-y-3">
            <h2 className="text-sm font-bold">Registered Users ({snap?.users.length ?? 0})</h2>
            {(snap?.users ?? []).map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-black/10 p-3 text-xs dark:border-white/10"
              >
                <div>
                  <div className="font-bold">{u.display_name}</div>
                  <div className="text-[11px] text-zinc-500">
                    Role: {u.role} · Location: {u.location ?? '—'} · Joined{' '}
                    {formatDateShort(u.created_at)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={u.account_status === 'Suspended' ? 'rose' : 'mint'}>
                    {u.account_status ?? 'Active'}
                  </Badge>
                  {u.role !== 'survey_admin' && (
                    <Button
                      size="sm"
                      variant={u.account_status === 'Suspended' ? 'accent' : 'secondary'}
                      onClick={() =>
                        void updateUserAccountStatusAdmin(
                          profile!.id,
                          u.id,
                          u.account_status === 'Suspended' ? 'Active' : 'Suspended'
                        ).then(loadSnapshot)
                      }
                    >
                      {u.account_status === 'Suspended' ? 'Reactivate' : 'Suspend'}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </Card>

          {(snap?.inquiries.length ?? 0) > 0 && (
            <Card className="space-y-2.5">
              <h2 className="text-sm font-bold">Contact Inquiries ({snap?.inquiries.length})</h2>
              {snap?.inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="rounded-2xl border border-black/10 p-3 text-xs dark:border-white/10"
                >
                  <div className="font-bold">
                    {inq.subject} · {inq.name} ({inq.email})
                  </div>
                  <p className="mt-1 text-zinc-500">{inq.message}</p>
                </div>
              ))}
            </Card>
          )}
        </div>
      )}

      {/* TAB 7: Finance & Disputes */}
      {tab === 'finance' && (
        <div className="space-y-5">
          <Card className="border-[#FACC15]/40 bg-[#FACC15]/10 text-xs">
            <strong>{paymentProvider.label}:</strong> {paymentProvider.complianceNotice}
          </Card>

          <Card className="space-y-3">
            <h2 className="text-base font-bold">
              Contracts &amp; Payment Orders ({snap?.contracts.length ?? 0} Contracts /{' '}
              {snap?.orders.length ?? 0} Orders)
            </h2>
            {(snap?.contracts ?? []).map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-black/10 p-3 text-xs dark:border-white/10"
              >
                <div>
                  <div className="font-bold">
                    {c.contract_code} · ₹{Number(c.total_amount).toLocaleString('en-IN')} (Fee{' '}
                    {c.platform_fee_percent}%)
                  </div>
                  <div className="text-[11px] text-zinc-500">Status: {c.status}</div>
                </div>
                {c.pitcher_id && (
                  <Button
                    size="sm"
                    variant="mint"
                    onClick={() =>
                      void createPaymentOrderAdmin({
                        actorId: profile!.id,
                        contract_id: c.id,
                        milestone_id: null,
                        pitcher_id: c.pitcher_id!,
                        gross_amount: Number(c.total_amount),
                        platform_fee_percent: Number(c.platform_fee_percent),
                      }).then(loadSnapshot)
                    }
                  >
                    Record Payment Order
                  </Button>
                )}
              </div>
            ))}
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center gap-2 text-base font-bold">
              <Scale className="h-4 w-4 text-[#EF4444]" />
              Dispute Resolution ({snap?.disputes.length ?? 0})
            </div>
            {(snap?.disputes ?? []).map((dp) => (
              <div
                key={dp.id}
                className="rounded-2xl border border-black/10 p-3.5 text-xs space-y-2 dark:border-white/10"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold">{dp.reason}</span>
                  <Badge variant={dp.status === 'Resolved' ? 'mint' : 'danger'}>
                    {dp.status}
                  </Badge>
                </div>
                <p className="text-zinc-500">{dp.description}</p>
                {dp.status !== 'Resolved' && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      className={inputBaseClass}
                      placeholder="Documented resolution decision..."
                      value={disputeNotes[dp.id] ?? ''}
                      onChange={(e) =>
                        setDisputeNotes((p) => ({ ...p, [dp.id]: e.target.value }))
                      }
                    />
                    <Button
                      size="sm"
                      variant="accent"
                      onClick={() =>
                        void resolveDisputeAdmin(
                          profile!.id,
                          dp.id,
                          'Resolved',
                          disputeNotes[dp.id] ?? 'Resolved after technical review.'
                        ).then(loadSnapshot)
                      }
                    >
                      Mark Resolved
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* TAB 8: Audit Logs */}
      {tab === 'audit' && (
        <Card className="space-y-3">
          <h2 className="text-base font-bold">
            Administrative Audit Trail ({snap?.auditLogs.length ?? 0})
          </h2>
          {(snap?.auditLogs.length ?? 0) === 0 ? (
            <p className="text-xs text-zinc-500">No administrative actions logged yet.</p>
          ) : (
            <div className="space-y-2">
              {snap?.auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-black/10 px-3 py-2 text-xs dark:border-white/10"
                >
                  <div>
                    <Badge variant="neutral">{log.action}</Badge>
                    <span className="ml-2 font-semibold">{log.entity_type}</span>
                    {log.notes && (
                      <span className="ml-2 text-zinc-500">{log.notes}</span>
                    )}
                  </div>
                  <span className="text-[11px] text-zinc-400">
                    {formatDateShort(log.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
