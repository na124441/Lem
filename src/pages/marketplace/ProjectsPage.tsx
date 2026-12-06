import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileSignature,
  Kanban,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  addProjectMilestone,
  fetchMessages,
  fetchMyProjects,
  fetchProjectDetails,
  sendMessage,
  submitReview,
  updateProjectStatus,
} from '@/services/marketplaceService';
import {
  approveContract,
  createProjectTask,
  fetchProjectContract,
  fetchProjectDeliverables,
  fetchProjectDisputes,
  fetchProjectTasks,
  raiseProjectDispute,
  reviewDeliverable,
  submitDeliverable,
  submitReputationReview,
  updateProjectTaskStatus,
} from '@/services/ecosystemService';
import { getActivePaymentProvider } from '@/services/paymentProvider';
import { formatDateShort } from '@/lib/utils';
import {
  PROJECT_STATUSES,
  type Contract,
  type Deliverable,
  type Dispute,
  type Message,
  type Project,
  type ProjectMilestone,
  type ProjectStatus,
  type ProjectTask,
  type QaChecklistItem,
} from '@/types/marketplace';
import {
  Badge,
  Button,
  Card,
  FieldLabel,
  inputBaseClass,
  textareaBaseClass,
} from '@/components/ui/Primitives';

export function ProjectsListPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyProjects().then((res) => {
      setProjects(res);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-4 pb-10">
      <div>
        <h1 className="text-xl font-bold">ContractFlow &amp; Project Workspaces</h1>
        <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
          Milestone-governed engineering contracts, versioned QA deliverables, and team
          communication.
        </p>
      </div>

      {loading ? (
        <Card className="py-10 text-center text-xs text-zinc-500">Loading...</Card>
      ) : projects.length === 0 ? (
        <Card className="py-10 text-center text-sm text-zinc-500">
          No projects yet. Projects and ContractFlow agreements are created when a
          Problem Pitcher selects a solver proposal.
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {projects.map((p) => (
            <Card
              key={p.id}
              onClick={() => navigate(`/projects/${p.id}`)}
              className="space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-bold">{p.gig?.published_title ?? 'Project'}</div>
                <Badge variant={p.project_status === 'Completed' ? 'mint' : 'lime'}>
                  {p.project_status}
                </Badge>
              </div>
              <div className="text-xs text-zinc-500 dark:text-[#9ca396]">
                {p.gig?.business_display_name} · Started {formatDateShort(p.created_at)}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

type WorkspaceTab = 'contract' | 'deliverables' | 'tasks' | 'discussion' | 'disputes';

export function ProjectWorkspacePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const paymentProvider = getActivePaymentProvider();

  const [tab, setTab] = useState<WorkspaceTab>('contract');
  const [project, setProject] = useState<Project | null>(null);
  const [contract, setContract] = useState<Contract | null>(null);
  const [milestones, setMilestones] = useState<ProjectMilestone[]>([]);
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Forms state
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneDesc, setNewMilestoneDesc] = useState('');

  const [delMilestoneId, setDelMilestoneId] = useState('');
  const [delTitle, setDelTitle] = useState('');
  const [delSummary, setDelSummary] = useState('');
  const [delRepoUrl, setDelRepoUrl] = useState('');
  const [delArtifactUrl, setDelArtifactUrl] = useState('');
  const [delTestReport, setDelTestReport] = useState('');
  const [delMode, setDelMode] = useState<'Automated' | 'Manual' | 'Hybrid'>('Hybrid');
  const [delChecklist, setDelChecklist] = useState<QaChecklistItem[]>([
    { label: 'Acceptance criteria tested end-to-end', checked: false },
    { label: 'Setup / handover documentation included', checked: false },
    { label: 'No hardcoded secrets or unverified claims', checked: false },
  ]);
  const [reviewFeedback, setReviewFeedback] = useState<Record<string, string>>({});

  const [taskTitle, setTaskTitle] = useState('');
  const [taskAssignee, setTaskAssignee] = useState<'Solver' | 'Pitcher' | 'LEM QA'>('Solver');

  const [chatText, setChatText] = useState('');

  const [disputeReason, setDisputeReason] = useState('');
  const [disputeDesc, setDisputeDesc] = useState('');

  // Multi-dimensional reputation review
  const [dimRatings, setDimRatings] = useState<Record<string, number>>({
    quality_or_clarity: 5,
    communication_or_responsiveness: 5,
    timeliness_or_timely_reviews: 5,
    adherence_or_compliance: 5,
    documentation_or_fairness: 5,
  });
  const [reviewText, setReviewText] = useState('');
  const [reviewSent, setReviewSent] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    const [details, ctr, dels, tsks, disps] = await Promise.all([
      fetchProjectDetails(id),
      fetchProjectContract(id),
      fetchProjectDeliverables(id),
      fetchProjectTasks(id),
      fetchProjectDisputes(id),
    ]);
    setProject(details.project);
    setMilestones(details.milestones);
    if (details.milestones.length > 0 && !delMilestoneId) {
      setDelMilestoneId(details.milestones[0].id);
    }
    setConversationId(details.conversationId);
    setContract(ctr);
    setDeliverables(dels);
    setTasks(tsks);
    setDisputes(disps);
    if (details.conversationId) {
      const msgs = await fetchMessages(details.conversationId);
      setMessages(msgs);
    }
    setLoading(false);
  }, [id, delMilestoneId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <Card className="py-10 text-center text-xs text-zinc-500">
        Loading ContractFlow workspace...
      </Card>
    );
  }

  if (!project) {
    return (
      <Card className="py-10 text-center text-sm text-zinc-500">
        Project workspace not found or access restricted.
      </Card>
    );
  }

  const isSolver = profile?.id === project.engineer_id;
  const isAdmin = profile?.role === 'survey_admin';
  const isPitcher = !isSolver && !isAdmin;

  const handleStatusChange = async (next: ProjectStatus) => {
    await updateProjectStatus(project.id, next);
    await load();
  };

  const handleApproveContract = async () => {
    if (!contract) return;
    setErrorMsg(null);
    try {
      await approveContract(contract.id);
      setNotice('Contract approval recorded.');
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to approve contract.');
    }
  };

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMilestoneTitle.trim()) return;
    await addProjectMilestone(project.id, newMilestoneTitle, newMilestoneDesc);
    setNewMilestoneTitle('');
    setNewMilestoneDesc('');
    await load();
  };

  const handleSubmitDeliverable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !delMilestoneId) return;
    setErrorMsg(null);
    try {
      const existingCount = deliverables.filter((d) => d.milestone_id === delMilestoneId).length;
      await submitDeliverable({
        project_id: project.id,
        milestone_id: delMilestoneId,
        solver_id: profile.id,
        version_number: existingCount + 1,
        title: delTitle,
        summary_notes: delSummary,
        artifact_url: delArtifactUrl,
        repo_commit_url: delRepoUrl,
        test_report_notes: delTestReport,
        qa_checklist: delChecklist,
        verification_mode: delMode,
      });
      setDelTitle('');
      setDelSummary('');
      setDelRepoUrl('');
      setDelArtifactUrl('');
      setDelTestReport('');
      setNotice(`Deliverable v${existingCount + 1} submitted for QA verification.`);
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Deliverable submission failed.');
    }
  };

  const handleReviewDeliverable = async (
    deliverableId: string,
    decision: 'Approved' | 'Verified' | 'Revision Requested' | 'Rejected'
  ) => {
    setErrorMsg(null);
    try {
      const res = await reviewDeliverable(
        deliverableId,
        decision,
        reviewFeedback[deliverableId] ?? ''
      );
      setNotice(`Deliverable QA updated: ${res.deliverable_status}`);
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Review failed.');
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !taskTitle.trim()) return;
    await createProjectTask({
      project_id: project.id,
      title: taskTitle,
      assignee_role: taskAssignee,
      created_by: profile.id,
    });
    setTaskTitle('');
    await load();
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conversationId || !profile || !chatText.trim()) return;
    await sendMessage(conversationId, profile.id, chatText);
    setChatText('');
    const msgs = await fetchMessages(conversationId);
    setMessages(msgs);
  };

  const handleRaiseDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !disputeReason.trim() || !disputeDesc.trim()) return;
    await raiseProjectDispute({
      project_id: project.id,
      contract_id: contract?.id ?? null,
      raised_by: profile.id,
      against_user_id: isSolver ? contract?.pitcher_id ?? null : project.engineer_id,
      reason: disputeReason,
      description: disputeDesc,
    });
    setDisputeReason('');
    setDisputeDesc('');
    setNotice('Dispute logged for LEM mediation.');
    await load();
  };

  const handleReputationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    const reviewedUserId = isSolver ? contract?.pitcher_id ?? project.business_id : project.engineer_id;
    const reviewedRole = isSolver ? 'business' : 'engineer';
    const avg = Math.round(
      Object.values(dimRatings).reduce((a, b) => a + b, 0) / Object.values(dimRatings).length
    );

    try {
      await submitReputationReview({
        project_id: project.id,
        reviewer_id: profile.id,
        reviewed_user_id: reviewedUserId,
        reviewed_role: reviewedRole,
        dimensions: dimRatings,
        review_text: reviewText,
      });
    } catch {
      // Fallback to base reviews table if migration 005 isn't deployed
      await submitReview({
        project_id: project.id,
        reviewer_id: profile.id,
        reviewed_user_id: reviewedUserId,
        rating: avg,
        review_text: reviewText,
      });
    }
    setReviewSent(true);
  };

  const reviewDimLabels = isSolver
    ? [
        { key: 'quality_or_clarity', label: 'Requirement Clarity' },
        { key: 'communication_or_responsiveness', label: 'Responsiveness' },
        { key: 'timeliness_or_timely_reviews', label: 'Timely Deliverable Reviews' },
        { key: 'adherence_or_compliance', label: 'Payment Compliance' },
        { key: 'documentation_or_fairness', label: 'Fair Scope & Evaluation' },
      ]
    : [
        { key: 'quality_or_clarity', label: 'Technical Quality' },
        { key: 'communication_or_responsiveness', label: 'Communication' },
        { key: 'timeliness_or_timely_reviews', label: 'On-Time Delivery' },
        { key: 'adherence_or_compliance', label: 'Requirement Adherence' },
        { key: 'documentation_or_fairness', label: 'Documentation Quality' },
      ];

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="secondary" size="sm" onClick={() => navigate('/projects')}>
          <ArrowLeft className="h-4 w-4" />
          All Workspaces
        </Button>

        <div className="flex items-center gap-2">
          <select
            className={`${inputBaseClass} w-auto`}
            value={project.project_status}
            onChange={(e) => void handleStatusChange(e.target.value as ProjectStatus)}
          >
            {PROJECT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Card tone="white" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-zinc-500">
              {contract?.contract_code ?? 'Project Workspace'} · {project.gig?.business_display_name}
            </div>
            <h1 className="text-xl font-bold text-[#111310]">
              {project.gig?.published_title ?? 'Project Workspace'}
            </h1>
          </div>
          <Badge variant="lime">{project.project_status}</Badge>
        </div>

        {/* Workspace Tab Navigation */}
        <div className="flex flex-wrap gap-1.5 border-t border-black/8 pt-3">
          {(
            [
              { id: 'contract', label: 'ContractFlow & Milestones', icon: FileSignature },
              { id: 'deliverables', label: `Deliverables & QA (${deliverables.length})`, icon: ClipboardCheck },
              { id: 'tasks', label: `Task Board (${tasks.length})`, icon: Kanban },
              { id: 'discussion', label: `Discussion (${messages.length})`, icon: MessageSquare },
              { id: 'disputes', label: `Disputes (${disputes.length})`, icon: AlertTriangle },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  tab === t.id
                    ? 'bg-[#111310] text-[#CCF033]'
                    : 'bg-black/5 text-zinc-700 hover:bg-black/10'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </Card>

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

      {/* TAB 1: ContractFlow & Milestones */}
      {tab === 'contract' && (
        <div className="space-y-4">
          {contract ? (
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-[#CCF033] [.light_&]:text-blue-700">
                    LEM ContractFlow · {contract.contract_code}
                  </div>
                  <h2 className="text-base font-bold">Milestone-Based Engineering Agreement</h2>
                </div>
                <Badge variant={contract.status === 'Active' ? 'lime' : 'warning'}>
                  {contract.status}
                </Badge>
              </div>

              <div className="grid gap-3 rounded-2xl bg-black/[0.04] p-3.5 text-xs dark:bg-white/[0.04] sm:grid-cols-3">
                <div>
                  <div className="text-zinc-500">Contract Value</div>
                  <div className="mt-0.5 text-sm font-bold tabular-nums">
                    ₹{Number(contract.total_amount).toLocaleString('en-IN')}
                  </div>
                </div>
                <div>
                  <div className="text-zinc-500">
                    LEM Commission ({contract.platform_fee_percent}%)
                  </div>
                  <div className="mt-0.5 text-sm font-bold tabular-nums">
                    ₹{Number(contract.platform_fee_amount).toLocaleString('en-IN')}
                  </div>
                </div>
                <div>
                  <div className="text-zinc-500">Solver Net Share</div>
                  <div className="mt-0.5 text-sm font-bold text-[#CCF033] [.light_&]:text-emerald-700 tabular-nums">
                    ₹{Number(contract.solver_net_amount).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div className="grid gap-3 text-xs sm:grid-cols-2">
                <div>
                  <strong>Scope Summary:</strong> {contract.scope_summary}
                </div>
                <div>
                  <strong>Deliverables:</strong> {contract.deliverables_summary}
                </div>
                <div>
                  <strong>IP Ownership:</strong> {contract.ip_ownership_terms}
                </div>
                <div>
                  <strong>Confidentiality &amp; Revisions:</strong> Max {contract.revision_limit} revision cycle(s). {contract.confidentiality_terms}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/8 pt-3 dark:border-white/8">
                <div className="flex flex-wrap gap-2 text-xs">
                  <Badge variant={contract.pitcher_approved ? 'mint' : 'neutral'}>
                    Pitcher: {contract.pitcher_approved ? 'Approved' : 'Pending'}
                  </Badge>
                  <Badge variant={contract.solver_approved ? 'mint' : 'neutral'}>
                    Solver: {contract.solver_approved ? 'Approved' : 'Pending'}
                  </Badge>
                  <Badge variant={contract.admin_approved ? 'lime' : 'neutral'}>
                    LEM Role: {contract.admin_approved ? 'Verified' : 'Optional/Pending'}
                  </Badge>
                </div>

                {((isSolver && !contract.solver_approved) ||
                  (isPitcher && !contract.pitcher_approved) ||
                  (isAdmin && !contract.admin_approved)) && (
                  <Button
                    size="sm"
                    variant="accent"
                    onClick={() => void handleApproveContract()}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Approve &amp; Sign Contract
                  </Button>
                )}
              </div>

              <div className="text-[11px] text-zinc-500 dark:text-[#9ca396]">
                Payment Engine: <strong>{paymentProvider.label}</strong>. {paymentProvider.complianceNotice}
              </div>
            </Card>
          ) : (
            <Card className="text-xs text-zinc-500">
              Legacy project workspace (no ContractFlow agreement row attached yet).
            </Card>
          )}

          {/* Milestone Schedule */}
          <Card className="space-y-4">
            <h2 className="text-base font-bold">Milestones &amp; Settlement Schedule</h2>
            <div className="space-y-2.5">
              {milestones.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-col gap-2 rounded-2xl border border-black/10 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-white/10"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold">{m.title}</span>
                      {m.payment_percentage ? (
                        <Badge variant="lime">
                          {m.payment_percentage}% · ₹{Number(m.amount ?? 0).toLocaleString('en-IN')}
                        </Badge>
                      ) : null}
                    </div>
                    {m.description && (
                      <div className="mt-0.5 text-xs text-zinc-500 dark:text-[#9ca396]">
                        {m.description}
                      </div>
                    )}
                    {m.acceptance_criteria && (
                      <div className="mt-0.5 text-[11px] text-zinc-400">
                        Acceptance: {m.acceptance_criteria}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {m.qa_status && <Badge variant="mint">QA: {m.qa_status}</Badge>}
                    <Badge variant={m.status === 'Approved' ? 'lime' : 'neutral'}>
                      {m.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddMilestone} className="grid gap-2 sm:grid-cols-3 pt-2">
              <input
                type="text"
                className={inputBaseClass}
                placeholder="New milestone title..."
                value={newMilestoneTitle}
                onChange={(e) => setNewMilestoneTitle(e.target.value)}
              />
              <input
                type="text"
                className={inputBaseClass}
                placeholder="Acceptance criteria / details..."
                value={newMilestoneDesc}
                onChange={(e) => setNewMilestoneDesc(e.target.value)}
              />
              <Button type="submit" variant="secondary">
                <Plus className="h-4 w-4" />
                Add Milestone
              </Button>
            </form>
          </Card>
        </div>
      )}

      {/* TAB 2: Versioned Deliverables & Joint QA */}
      {tab === 'deliverables' && (
        <div className="space-y-4">
          {isSolver && (
            <Card className="space-y-4">
              <h2 className="text-base font-bold">Submit Versioned Deliverable for QA</h2>
              <form onSubmit={handleSubmitDeliverable} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <FieldLabel required>Target Milestone</FieldLabel>
                    <select
                      className={inputBaseClass}
                      value={delMilestoneId}
                      onChange={(e) => setDelMilestoneId(e.target.value)}
                    >
                      {milestones.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <FieldLabel>Verification Mode</FieldLabel>
                    <select
                      className={inputBaseClass}
                      value={delMode}
                      onChange={(e) =>
                        setDelMode(e.target.value as 'Automated' | 'Manual' | 'Hybrid')
                      }
                    >
                      <option value="Hybrid">Hybrid (Automated Tests + Human QA)</option>
                      <option value="Automated">Automated Software Checks</option>
                      <option value="Manual">Manual / Hardware Inspection</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <FieldLabel required>Deliverable Title</FieldLabel>
                    <input
                      type="text"
                      required
                      className={inputBaseClass}
                      placeholder="e.g. Stock Ledger API & Unit Tests Release"
                      value={delTitle}
                      onChange={(e) => setDelTitle(e.target.value)}
                    />
                  </div>
                  <div>
                    <FieldLabel>GitHub Repo / Commit URL</FieldLabel>
                    <input
                      type="url"
                      className={inputBaseClass}
                      placeholder="https://github.com/..."
                      value={delRepoUrl}
                      onChange={(e) => setDelRepoUrl(e.target.value)}
                    />
                  </div>
                  <div>
                    <FieldLabel>Staging / Artifact / Test Report URL</FieldLabel>
                    <input
                      type="url"
                      className={inputBaseClass}
                      placeholder="https://..."
                      value={delArtifactUrl}
                      onChange={(e) => setDelArtifactUrl(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel required>Deliverable Summary Notes</FieldLabel>
                  <textarea
                    required
                    rows={2}
                    className={textareaBaseClass}
                    value={delSummary}
                    onChange={(e) => setDelSummary(e.target.value)}
                  />
                </div>

                <div>
                  <FieldLabel>Test Verification Evidence</FieldLabel>
                  <textarea
                    rows={2}
                    className={textareaBaseClass}
                    placeholder="Command outputs, test cases passed, hardware bench results..."
                    value={delTestReport}
                    onChange={(e) => setDelTestReport(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <FieldLabel>Self-Verification QA Checklist</FieldLabel>
                  {delChecklist.map((item, idx) => (
                    <label key={item.label} className="flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={(e) => {
                          const next = [...delChecklist];
                          next[idx] = { ...next[idx], checked: e.target.checked };
                          setDelChecklist(next);
                        }}
                        className="h-4 w-4 accent-[#CCF033]"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>

                <Button type="submit" variant="accent">
                  <Send className="h-3.5 w-3.5" />
                  Submit Deliverable for Joint QA
                </Button>
              </form>
            </Card>
          )}

          <Card className="space-y-3">
            <h2 className="text-base font-bold">
              Deliverable History &amp; Acceptance ({deliverables.length})
            </h2>
            {deliverables.length === 0 ? (
              <p className="text-xs text-zinc-500">
                No deliverables submitted yet. Uploading or submitting never auto-accepts—both
                Pitcher acceptance and LEM technical QA are tracked explicitly.
              </p>
            ) : (
              <div className="space-y-3">
                {deliverables.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-2xl border border-black/10 p-4 text-xs space-y-2.5 dark:border-white/10"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <Badge variant="neutral">v{d.version_number} · {d.verification_mode}</Badge>
                        <div className="mt-1 text-sm font-bold">{d.title}</div>
                        <div className="text-[11px] text-zinc-500">
                          Submitted {formatDateShort(d.created_at)}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="mint">
                          Pitcher: {d.pitcher_decision ?? 'Pending'}
                        </Badge>
                        <Badge variant="mint">
                          LEM QA: {d.lem_qa_decision ?? 'Pending'}
                        </Badge>
                        <Badge variant={d.status === 'Final Acceptance' ? 'lime' : 'warning'}>
                          {d.status}
                        </Badge>
                      </div>
                    </div>

                    <p className="text-zinc-600 dark:text-[#9ca396]">{d.summary_notes}</p>
                    {d.test_report_notes && (
                      <div className="rounded-xl bg-black/[0.04] p-2.5 dark:bg-white/[0.04]">
                        <strong>Test Report:</strong> {d.test_report_notes}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-3">
                      {d.repo_commit_url && (
                        <a
                          href={d.repo_commit_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-[#CCF033] [.light_&]:text-blue-600 hover:underline"
                        >
                          Repository <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {d.artifact_url && (
                        <a
                          href={d.artifact_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-[#CBE6D4] [.light_&]:text-teal-700 hover:underline"
                        >
                          Artifact / Demo <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>

                    {(isPitcher || isAdmin) && d.status !== 'Final Acceptance' && (
                      <div className="space-y-2 border-t border-black/8 pt-2.5 dark:border-white/8">
                        <input
                          type="text"
                          className={inputBaseClass}
                          placeholder="QA feedback or revision notes..."
                          value={reviewFeedback[d.id] ?? ''}
                          onChange={(e) =>
                            setReviewFeedback((prev) => ({
                              ...prev,
                              [d.id]: e.target.value,
                            }))
                          }
                        />
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="accent"
                            onClick={() =>
                              void handleReviewDeliverable(
                                d.id,
                                isAdmin ? 'Verified' : 'Approved'
                              )
                            }
                          >
                            {isAdmin ? 'Verify Technical QA' : 'Approve Deliverable'}
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              void handleReviewDeliverable(d.id, 'Revision Requested')
                            }
                          >
                            Request Revision
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => void handleReviewDeliverable(d.id, 'Rejected')}
                          >
                            Reject
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 3: Task Board */}
      {tab === 'tasks' && (
        <Card className="space-y-4">
          <h2 className="text-base font-bold">Workspace Task Board</h2>
          <form onSubmit={handleCreateTask} className="grid gap-2 sm:grid-cols-4">
            <input
              type="text"
              className={`${inputBaseClass} sm:col-span-2`}
              placeholder="New engineering or verification task..."
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
            />
            <select
              className={inputBaseClass}
              value={taskAssignee}
              onChange={(e) =>
                setTaskAssignee(e.target.value as 'Solver' | 'Pitcher' | 'LEM QA')
              }
            >
              <option value="Solver">Solver</option>
              <option value="Pitcher">Problem Pitcher</option>
              <option value="LEM QA">LEM QA</option>
            </select>
            <Button type="submit" variant="accent">
              <Plus className="h-4 w-4" />
              Add Task
            </Button>
          </form>

          <div className="grid gap-3 sm:grid-cols-4">
            {(['Todo', 'In Progress', 'Review', 'Done'] as const).map((col) => (
              <div
                key={col}
                className="rounded-2xl border border-black/10 p-3 space-y-2 dark:border-white/10"
              >
                <div className="text-xs font-bold">{col}</div>
                {tasks
                  .filter((t) => t.status === col)
                  .map((t) => (
                    <div
                      key={t.id}
                      className="rounded-xl bg-black/[0.04] p-2.5 text-xs space-y-1.5 dark:bg-white/[0.05]"
                    >
                      <div className="font-semibold">{t.title}</div>
                      <div className="flex items-center justify-between gap-1">
                        <Badge variant="neutral">{t.assignee_role}</Badge>
                        <select
                          className="rounded-lg border border-black/15 bg-transparent px-1.5 py-0.5 text-[10px] dark:border-white/15"
                          value={t.status}
                          onChange={(e) =>
                            void updateProjectTaskStatus(
                              t.id,
                              e.target.value as ProjectTask['status']
                            ).then(load)
                          }
                        >
                          <option value="Todo">Todo</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Review">Review</option>
                          <option value="Done">Done</option>
                        </select>
                      </div>
                    </div>
                  ))}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* TAB 4: Discussion */}
      {tab === 'discussion' && (
        <Card className="space-y-3">
          <h2 className="text-base font-bold">Project Workspace Discussion</h2>
          <div className="max-h-72 space-y-2 overflow-y-auto rounded-2xl border border-black/10 p-3 dark:border-white/10">
            {messages.length === 0 ? (
              <p className="py-6 text-center text-xs text-zinc-500">
                No messages yet. Keep all scope, deliverable, and verification notes inside
                this workspace rather than external chat apps.
              </p>
            ) : (
              messages.map((msg) => {
                const mine = msg.sender_id === profile?.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs ${
                        mine
                          ? 'bg-[#CCF033] text-[#111310] font-semibold'
                          : 'bg-[#CBE6D4]/20 text-zinc-800 dark:text-zinc-100'
                      }`}
                    >
                      {msg.message_body}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSendChat} className="flex gap-2">
            <input
              type="text"
              className={inputBaseClass}
              placeholder="Write a project update or message..."
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
            />
            <Button type="submit" variant="accent" disabled={!conversationId}>
              <Send className="h-4 w-4" />
              Send
            </Button>
          </form>
        </Card>
      )}

      {/* TAB 5: Disputes */}
      {tab === 'disputes' && (
        <div className="space-y-4">
          <Card className="space-y-3">
            <h2 className="text-base font-bold">Raise a Contract or Quality Concern</h2>
            <form onSubmit={handleRaiseDispute} className="space-y-3">
              <div>
                <FieldLabel required>Reason Summary</FieldLabel>
                <input
                  type="text"
                  required
                  className={inputBaseClass}
                  placeholder="e.g. Deliverable does not match acceptance criteria #2"
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel required>Detailed Description</FieldLabel>
                <textarea
                  required
                  rows={3}
                  className={textareaBaseClass}
                  value={disputeDesc}
                  onChange={(e) => setDisputeDesc(e.target.value)}
                />
              </div>
              <Button type="submit" size="sm" variant="danger">
                Submit Dispute to LEM Mediation
              </Button>
            </form>
          </Card>

          {disputes.length > 0 && (
            <Card className="space-y-2.5">
              <h3 className="text-sm font-bold">Logged Disputes ({disputes.length})</h3>
              {disputes.map((dp) => (
                <div
                  key={dp.id}
                  className="rounded-2xl border border-black/10 p-3 text-xs space-y-1 dark:border-white/10"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{dp.reason}</span>
                    <Badge variant={dp.status === 'Resolved' ? 'mint' : 'danger'}>
                      {dp.status}
                    </Badge>
                  </div>
                  <p className="text-zinc-500">{dp.description}</p>
                  {dp.resolution_notes && (
                    <div className="rounded-xl bg-[#CBE6D4]/20 p-2">
                      <strong>Resolution:</strong> {dp.resolution_notes}
                    </div>
                  )}
                </div>
              ))}
            </Card>
          )}
        </div>
      )}

      {/* Two-Sided Reputation Evaluation when Completed */}
      {project.project_status === 'Completed' && (
        <Card tone="mint" className="space-y-4 text-[#111310]">
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="h-5 w-5" />
            Project Completed — Two-Sided Reputation Evaluation
          </div>
          {reviewSent ? (
            <p className="text-xs font-bold">
              Thank you! Your multi-dimensional reputation review has been recorded.
            </p>
          ) : (
            <form onSubmit={handleReputationSubmit} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                {reviewDimLabels.map((dim) => (
                  <div key={dim.key} className="space-y-1">
                    <div className="text-xs font-bold">{dim.label}</div>
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() =>
                            setDimRatings((prev) => ({ ...prev, [dim.key]: n }))
                          }
                          className={`rounded-full p-1.5 ${
                            n <= (dimRatings[dim.key] ?? 5)
                              ? 'bg-[#CCF033] text-[#111310]'
                              : 'bg-white/60'
                          }`}
                        >
                          <Star className="h-3.5 w-3.5 fill-current" />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <textarea
                rows={2}
                className={textareaBaseClass}
                placeholder="Share structured feedback on execution, clarity, and collaboration..."
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
              />
              <Button type="submit" variant="primary" size="sm">
                Submit Reputation Review
              </Button>
            </form>
          )}
        </Card>
      )}
    </div>
  );
}
