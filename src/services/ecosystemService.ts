import { getSupabaseClient } from '@/db/supabaseClient';
import { isMissingMigrationError } from '@/lib/supabaseErrors';
import { calculateCommissionSplit, getActivePaymentProvider } from '@/services/paymentProvider';
import type {
  AdminAuditLog,
  ContactInquiry,
  Contract,
  Deliverable,
  Dispute,
  EngineerProfile,
  EngineerSkill,
  FinancialTransaction,
  GigApplication,
  GigDraft,
  MarketplaceGig,
  PaymentOrder,
  PayoutAccount,
  PitcherAccountType,
  PitcherProfile,
  ProblemClarification,
  ProblemSubmission,
  ProjectTask,
  QaChecklistItem,
  RefundRequest,
  ReputationReview,
  SettlementRecord,
  SkillGateAssessment,
  SkillGateAttempt,
  SkillGateCategory,
  SkillGateQuestion,
  SolverCertification,
  SolverPortfolioProject,
  UserProfile,
} from '@/types/marketplace';

function requireSupabase() {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase is not configured. Check your environment variables.');
  return client;
}

// ---------- Transparent Deterministic Gig Compatibility Analysis ----------
export interface GigCompatibilityResult {
  score: number;
  eligible: boolean;
  certificationStatus: 'Not Required' | 'Verified' | 'Missing Required Certification';
  matchedSkills: string[];
  missingSkills: string[];
  disciplineMatch: boolean;
  availabilityNote: string;
  explanation: string[];
}

const LEVEL_RANK: Record<string, number> = {
  'LEM Verified': 1,
  'LEM Advanced': 2,
  'LEM Expert': 3,
};

export function computeTransparentGigMatch(
  gig: MarketplaceGig,
  engineer: EngineerProfile | null,
  skills: EngineerSkill[],
  certifications: SolverCertification[]
): GigCompatibilityResult {
  const solverSkillSet = new Set(skills.map((s) => s.skill_name.trim().toLowerCase()));
  const matchedSkills = gig.required_skills.filter((sk) =>
    solverSkillSet.has(sk.trim().toLowerCase())
  );
  const missingSkills = gig.required_skills.filter(
    (sk) => !solverSkillSet.has(sk.trim().toLowerCase())
  );

  const skillRatio =
    gig.required_skills.length > 0 ? matchedSkills.length / gig.required_skills.length : 1;

  const solverDisciplines = new Set(
    [
      ...(engineer?.disciplines ?? []),
      ...(engineer?.discipline ? [engineer.discipline] : []),
    ].map((d) => d.trim().toLowerCase())
  );
  const gigDisciplines = new Set(
    [
      ...(gig.engineering_disciplines ?? []),
      ...(gig.technical_domain ? [gig.technical_domain] : []),
    ].map((d) => d.trim().toLowerCase())
  );
  const disciplineMatch =
    gigDisciplines.size === 0 ||
    Array.from(gigDisciplines).some((d) => solverDisciplines.has(d));

  let certificationStatus: GigCompatibilityResult['certificationStatus'] = 'Not Required';
  let eligible = true;
  const reqCat = gig.required_certification_category?.trim();
  if (reqCat) {
    const reqLevelRank = LEVEL_RANK[gig.required_certification_level ?? 'LEM Verified'] ?? 1;
    const now = Date.now();
    const activeCert = certifications.find(
      (c) =>
        c.status === 'Active' &&
        new Date(c.expires_at).getTime() > now &&
        c.category_name.trim().toLowerCase() === reqCat.toLowerCase() &&
        (LEVEL_RANK[c.level] ?? 0) >= reqLevelRank
    );
    if (activeCert) {
      certificationStatus = 'Verified';
    } else {
      certificationStatus = 'Missing Required Certification';
      eligible = false;
    }
  }

  const avail = engineer?.availability ?? 'Not set';
  const availScore = avail === 'Available' ? 15 : avail === 'Part-time / Weekends' ? 10 : 0;

  const certScore =
    certificationStatus === 'Verified'
      ? 25
      : certificationStatus === 'Not Required'
        ? 15
        : 0;
  const score = Math.min(
    100,
    Math.round(skillRatio * 45 + (disciplineMatch ? 15 : 0) + certScore + availScore)
  );

  const explanation: string[] = [];
  if (gig.required_skills.length > 0) {
    explanation.push(
      `Skills: ${matchedSkills.length}/${gig.required_skills.length} required skills matched.`
    );
  }
  explanation.push(
    disciplineMatch
      ? 'Discipline aligns with your engineering profile.'
      : 'Gig discipline differs from your primary listed disciplines.'
  );
  if (reqCat) {
    explanation.push(
      certificationStatus === 'Verified'
        ? `SkillGate verified in ${reqCat}.`
        : `Requires active SkillGate ${gig.required_certification_level ?? 'LEM Verified'} in ${reqCat}.`
    );
  }
  explanation.push(`Availability: ${avail}.`);

  return {
    score,
    eligible,
    certificationStatus,
    matchedSkills,
    missingSkills,
    disciplineMatch,
    availabilityNote: avail,
    explanation,
  };
}

// ---------- Pitcher Onboarding & Problem Submissions ----------

export async function registerPitcherOrganization(input: {
  account_type: PitcherAccountType;
  organization_name: string;
  designation: string;
  industry: string;
  business_size: string;
  address: string;
  locality: string;
  city: string;
  contact_number: string;
  website?: string;
  public_description?: string;
}) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('register_pitcher_organization', {
    p_account_type: input.account_type,
    p_organization_name: input.organization_name,
    p_designation: input.designation,
    p_industry: input.industry,
    p_business_size: input.business_size,
    p_address: input.address,
    p_locality: input.locality,
    p_city: input.city,
    p_contact_number: input.contact_number,
    p_website: input.website ?? null,
    p_public_description: input.public_description ?? null,
  });
  if (error) throw error;
  return data as { business_id: string; business_code: string };
}

export async function savePitcherProfileDirect(
  userId: string,
  patch: Partial<PitcherProfile>
) {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('pitcher_profiles')
    .upsert({ user_id: userId, ...patch });
  if (error) throw error;
}

export async function createProblemSubmission(input: {
  pitcher_id: string;
  business_id?: string | null;
  title: string;
  business_context: string;
  current_workflow?: string;
  existing_tools: string[];
  main_difficulty: string;
  desired_outcome?: string;
  operational_impact?: string;
  budget_min: number | null;
  budget_max: number | null;
  timeline_expectation?: string;
  constraints_text?: string;
  confidentiality_level: 'Public' | 'Anonymized' | 'Restricted';
  supporting_links?: { label: string; url: string }[];
  status: 'Draft' | 'Submitted';
}): Promise<ProblemSubmission> {
  const supabase = requireSupabase();
  const code = `PRB-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const { data, error } = await supabase
    .from('problem_submissions')
    .insert({
      submission_code: code,
      pitcher_id: input.pitcher_id,
      business_id: input.business_id ?? null,
      origin_type: 'direct_pitcher',
      title: input.title.trim(),
      business_context: input.business_context.trim(),
      current_workflow: input.current_workflow?.trim() || null,
      existing_tools: input.existing_tools,
      main_difficulty: input.main_difficulty.trim(),
      desired_outcome: input.desired_outcome?.trim() || null,
      operational_impact: input.operational_impact?.trim() || null,
      budget_min: input.budget_min,
      budget_max: input.budget_max,
      timeline_expectation: input.timeline_expectation?.trim() || null,
      constraints_text: input.constraints_text?.trim() || null,
      confidentiality_level: input.confidentiality_level,
      supporting_links: input.supporting_links ?? [],
      status: input.status,
    })
    .select()
    .single();
  if (error) throw error;
  return data as ProblemSubmission;
}

export async function updateProblemSubmission(
  submissionId: string,
  patch: Partial<ProblemSubmission>
) {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('problem_submissions')
    .update(patch)
    .eq('id', submissionId);
  if (error) throw error;
}

export async function fetchMyProblemSubmissions(
  pitcherId: string
): Promise<{ submissions: ProblemSubmission[]; missingMigration: boolean }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { submissions: [], missingMigration: false };
  const { data, error } = await supabase
    .from('problem_submissions')
    .select('*')
    .eq('pitcher_id', pitcherId)
    .order('updated_at', { ascending: false });
  if (error) {
    if (isMissingMigrationError(error)) return { submissions: [], missingMigration: true };
    throw error;
  }
  return { submissions: (data as ProblemSubmission[]) ?? [], missingMigration: false };
}

export async function fetchClarificationsForSubmission(
  submissionId: string
): Promise<ProblemClarification[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from('problem_clarifications')
    .select('*')
    .eq('submission_id', submissionId)
    .order('created_at', { ascending: true });
  return (data as ProblemClarification[]) ?? [];
}

export async function answerClarification(
  clarificationId: string,
  answeredBy: string,
  answer: string
) {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('problem_clarifications')
    .update({
      answer: answer.trim(),
      answered_by: answeredBy,
      answered_at: new Date().toISOString(),
      status: 'Answered',
    })
    .eq('id', clarificationId);
  if (error) throw error;
}

export async function fetchGigDraftBySubmission(
  submissionId: string
): Promise<GigDraft | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from('gig_drafts')
    .select('*')
    .eq('submission_id', submissionId)
    .maybeSingle();
  return (data as GigDraft) ?? null;
}

export async function submitPitcherDraftDecision(
  draftId: string,
  approved: boolean,
  feedback?: string
) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('submit_pitcher_draft_decision', {
    p_draft_id: draftId,
    p_approved: approved,
    p_feedback: feedback ?? null,
  });
  if (error) throw error;
  return data;
}

// ---------- Solver Portfolio & SkillGate ----------

export async function saveSolverPortfolio(
  solverId: string,
  item: Omit<SolverPortfolioProject, 'id' | 'solver_id' | 'created_at' | 'updated_at'> & {
    id?: string;
  }
) {
  const supabase = requireSupabase();
  if (item.id) {
    const { error } = await supabase
      .from('solver_portfolios')
      .update({
        title: item.title,
        description: item.description,
        role_summary: item.role_summary,
        technologies: item.technologies,
        repo_url: item.repo_url,
        live_url: item.live_url,
        outcomes: item.outcomes,
      })
      .eq('id', item.id)
      .eq('solver_id', solverId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('solver_portfolios').insert({
      solver_id: solverId,
      title: item.title,
      description: item.description,
      role_summary: item.role_summary,
      technologies: item.technologies,
      repo_url: item.repo_url,
      live_url: item.live_url,
      outcomes: item.outcomes,
    });
    if (error) throw error;
  }
}

export async function deleteSolverPortfolio(id: string) {
  const supabase = requireSupabase();
  const { error } = await supabase.from('solver_portfolios').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchSkillGateCatalog(): Promise<{
  categories: SkillGateCategory[];
  assessments: SkillGateAssessment[];
  missingMigration: boolean;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) return { categories: [], assessments: [], missingMigration: false };

  const [catRes, assessRes] = await Promise.all([
    supabase.from('skillgate_categories').select('*').order('display_order', { ascending: true }),
    supabase.from('skillgate_assessments').select('*').eq('is_active', true),
  ]);

  if (isMissingMigrationError(catRes.error) || isMissingMigrationError(assessRes.error)) {
    return { categories: [], assessments: [], missingMigration: true };
  }

  const categories = (catRes.data as SkillGateCategory[]) ?? [];
  const assessments = ((assessRes.data as SkillGateAssessment[]) ?? []).map((a) => ({
    ...a,
    category: categories.find((c) => c.id === a.category_id),
  }));

  return { categories, assessments, missingMigration: false };
}

export async function fetchMySkillGateAttempts(
  solverId: string
): Promise<SkillGateAttempt[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('skillgate_attempts')
    .select('*')
    .eq('solver_id', solverId)
    .order('created_at', { ascending: false });
  if (error) return [];
  return (data as SkillGateAttempt[]) ?? [];
}

export async function startSkillGateAttempt(assessmentId: string): Promise<{
  attempt: SkillGateAttempt;
  questions: SkillGateQuestion[];
}> {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('start_skillgate_attempt', {
    p_assessment_id: assessmentId,
  });
  if (error) throw error;
  return data as { attempt: SkillGateAttempt; questions: SkillGateQuestion[] };
}

export async function submitSkillGateAttempt(input: {
  attemptId: string;
  answers: Record<string, number>;
  practicalRepoUrl: string;
  practicalNotes: string;
}) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('submit_skillgate_attempt', {
    p_attempt_id: input.attemptId,
    p_answers: input.answers,
    p_practical_repo_url: input.practicalRepoUrl,
    p_practical_notes: input.practicalNotes,
  });
  if (error) throw error;
  return data as { attempt_id: string; knowledge_score: number; status: string };
}

// ---------- ContractFlow, Deliverables, Workspace Tasks, Disputes & Reputation ----------

export async function createProjectWithContract(input: {
  applicationId: string;
  totalAmount: number | null;
  platformFeePercent?: number;
  targetEndDate?: string | null;
  revisionLimit?: number;
  scopeSummary?: string;
}) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('create_project_with_contract', {
    p_application_id: input.applicationId,
    p_total_amount: input.totalAmount,
    p_platform_fee_percent: input.platformFeePercent ?? 10,
    p_target_end_date: input.targetEndDate || null,
    p_revision_limit: input.revisionLimit ?? 2,
    p_scope_summary: input.scopeSummary ?? null,
  });
  if (error) throw error;
  return data as { project_id: string; contract_id: string; contract_code: string };
}

export async function fetchProjectContract(projectId: string): Promise<Contract | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('contracts')
    .select('*')
    .eq('project_id', projectId)
    .maybeSingle();
  if (error) return null;
  return (data as Contract) ?? null;
}

export async function approveContract(contractId: string) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('approve_contract', {
    p_contract_id: contractId,
  });
  if (error) throw error;
  return data;
}

export async function fetchProjectDeliverables(projectId: string): Promise<Deliverable[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from('deliverables')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });
  return (data as Deliverable[]) ?? [];
}

export async function submitDeliverable(input: {
  project_id: string;
  milestone_id: string;
  solver_id: string;
  version_number: number;
  title: string;
  summary_notes: string;
  artifact_url?: string;
  repo_commit_url?: string;
  test_report_notes?: string;
  qa_checklist: QaChecklistItem[];
  verification_mode: 'Automated' | 'Manual' | 'Hybrid';
}) {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('deliverables')
    .insert({
      ...input,
      artifact_url: input.artifact_url?.trim() || null,
      repo_commit_url: input.repo_commit_url?.trim() || null,
      test_report_notes: input.test_report_notes?.trim() || null,
      status: 'Submitted',
      pitcher_decision: 'Pending',
      lem_qa_decision: 'Pending',
    })
    .select()
    .single();
  if (error) throw error;

  await supabase
    .from('project_milestones')
    .update({ status: 'Submitted', qa_status: 'Submitted', deliverable_notes: input.summary_notes })
    .eq('id', input.milestone_id);

  return data as Deliverable;
}

export async function reviewDeliverable(
  deliverableId: string,
  decision: 'Approved' | 'Verified' | 'Revision Requested' | 'Rejected',
  feedback: string
) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('review_deliverable', {
    p_deliverable_id: deliverableId,
    p_decision: decision,
    p_feedback: feedback || null,
  });
  if (error) throw error;
  return data as { deliverable_status: string };
}

export async function fetchProjectTasks(projectId: string): Promise<ProjectTask[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from('project_tasks')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: true });
  return (data as ProjectTask[]) ?? [];
}

export async function createProjectTask(input: {
  project_id: string;
  milestone_id?: string | null;
  title: string;
  description?: string;
  assignee_role: 'Solver' | 'Pitcher' | 'LEM QA';
  created_by: string;
}) {
  const supabase = requireSupabase();
  const { error } = await supabase.from('project_tasks').insert({
    project_id: input.project_id,
    milestone_id: input.milestone_id ?? null,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    assignee_role: input.assignee_role,
    status: 'Todo',
    created_by: input.created_by,
  });
  if (error) throw error;
}

export async function updateProjectTaskStatus(
  taskId: string,
  status: ProjectTask['status']
) {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('project_tasks')
    .update({ status })
    .eq('id', taskId);
  if (error) throw error;
}

export async function fetchProjectDisputes(projectId: string): Promise<Dispute[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from('disputes')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });
  return (data as Dispute[]) ?? [];
}

export async function raiseProjectDispute(input: {
  project_id: string;
  contract_id: string | null;
  raised_by: string;
  against_user_id: string | null;
  reason: string;
  description: string;
}) {
  const supabase = requireSupabase();
  const { error } = await supabase.from('disputes').insert({
    project_id: input.project_id,
    contract_id: input.contract_id,
    raised_by: input.raised_by,
    against_user_id: input.against_user_id,
    reason: input.reason.trim(),
    description: input.description.trim(),
    status: 'Open',
  });
  if (error) throw error;
}

export async function submitReputationReview(input: {
  project_id: string;
  reviewer_id: string;
  reviewed_user_id: string;
  reviewed_role: 'engineer' | 'business';
  dimensions: Record<string, number>;
  review_text: string;
}) {
  const supabase = requireSupabase();
  const vals = Object.values(input.dimensions);
  const overall =
    vals.length > 0
      ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10
      : 5;

  const { error } = await supabase.from('reputation_reviews').insert({
    project_id: input.project_id,
    reviewer_id: input.reviewer_id,
    reviewed_user_id: input.reviewed_user_id,
    reviewed_role: input.reviewed_role,
    overall_rating: overall,
    dimensions: input.dimensions,
    review_text: input.review_text.trim() || null,
  });
  if (error) throw error;
}

export async function fetchReputationReviewsForUser(
  userId: string
): Promise<ReputationReview[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from('reputation_reviews')
    .select('*')
    .eq('reviewed_user_id', userId)
    .order('created_at', { ascending: false });
  return (data as ReputationReview[]) ?? [];
}

// ---------- Finance Foundation (Non-live Ledger) ----------

export async function fetchMyPayoutAccount(solverId: string): Promise<PayoutAccount | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from('payout_accounts')
    .select('*')
    .eq('solver_id', solverId)
    .maybeSingle();
  return (data as PayoutAccount) ?? null;
}

export async function saveMyPayoutAccount(
  solverId: string,
  input: {
    account_holder_name: string;
    bank_name?: string;
    account_last4?: string;
    ifsc_code?: string;
    upi_id?: string;
  }
) {
  const supabase = requireSupabase();
  const { error } = await supabase.from('payout_accounts').upsert(
    {
      solver_id: solverId,
      account_holder_name: input.account_holder_name.trim(),
      bank_name: input.bank_name?.trim() || null,
      account_last4: input.account_last4?.trim() || null,
      ifsc_code: input.ifsc_code?.trim().toUpperCase() || null,
      upi_id: input.upi_id?.trim() || null,
      kyc_status: 'Pending Review',
      provider: getActivePaymentProvider().id,
    },
    { onConflict: 'solver_id' }
  );
  if (error) throw error;
}

export async function fetchFinanceForUser(): Promise<{
  orders: PaymentOrder[];
  settlements: SettlementRecord[];
  transactions: FinancialTransaction[];
}> {
  const supabase = getSupabaseClient();
  if (!supabase) return { orders: [], settlements: [], transactions: [] };
  const [o, s, t] = await Promise.all([
    supabase.from('payment_orders').select('*').order('created_at', { ascending: false }),
    supabase.from('settlement_records').select('*').order('created_at', { ascending: false }),
    supabase.from('financial_transactions').select('*').order('created_at', { ascending: false }),
  ]);
  return {
    orders: (o.data as PaymentOrder[]) ?? [],
    settlements: (s.data as SettlementRecord[]) ?? [],
    transactions: (t.data as FinancialTransaction[]) ?? [],
  };
}

// ---------- Admin Control Center Operations ----------

export async function fetchAdminControlCenterSnapshot() {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const [
    usersRes,
    pitchersRes,
    membershipsRes,
    submissionsRes,
    draftsRes,
    gigsRes,
    appsRes,
    attemptsRes,
    certsRes,
    contractsRes,
    deliverablesRes,
    disputesRes,
    ordersRes,
    settlementsRes,
    refundsRes,
    logsRes,
    inquiriesRes,
  ] = await Promise.all([
    supabase.from('user_profiles').select('*').order('created_at', { ascending: false }),
    supabase.from('pitcher_profiles').select('*'),
    supabase.from('business_memberships').select('*').order('created_at', { ascending: false }),
    supabase.from('problem_submissions').select('*').order('updated_at', { ascending: false }),
    supabase.from('gig_drafts').select('*').order('updated_at', { ascending: false }),
    supabase.from('marketplace_gigs').select('*').order('updated_at', { ascending: false }),
    supabase.from('gig_applications').select('*').order('created_at', { ascending: false }),
    supabase.from('skillgate_attempts').select('*').order('created_at', { ascending: false }),
    supabase.from('solver_certifications').select('*').order('issued_at', { ascending: false }),
    supabase.from('contracts').select('*').order('created_at', { ascending: false }),
    supabase.from('deliverables').select('*').order('created_at', { ascending: false }),
    supabase.from('disputes').select('*').order('created_at', { ascending: false }),
    supabase.from('payment_orders').select('*').order('created_at', { ascending: false }),
    supabase.from('settlement_records').select('*').order('created_at', { ascending: false }),
    supabase.from('refund_requests').select('*').order('created_at', { ascending: false }),
    supabase.from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(50),
    supabase.from('contact_inquiries').select('*').order('created_at', { ascending: false }),
  ]);

  const missingMigration = isMissingMigrationError(submissionsRes.error);

  return {
    missingMigration,
    users: (usersRes.data as UserProfile[]) ?? [],
    pitchers: (pitchersRes.data as PitcherProfile[]) ?? [],
    memberships: (membershipsRes.data as { id: string; user_id: string; business_id: string; membership_role: string; verification_status: string; verification_notes: string | null; created_at: string }[]) ?? [],
    submissions: (submissionsRes.data as ProblemSubmission[]) ?? [],
    drafts: (draftsRes.data as GigDraft[]) ?? [],
    gigs: (gigsRes.data as MarketplaceGig[]) ?? [],
    applications: (appsRes.data as GigApplication[]) ?? [],
    attempts: (attemptsRes.data as SkillGateAttempt[]) ?? [],
    certifications: (certsRes.data as SolverCertification[]) ?? [],
    contracts: (contractsRes.data as Contract[]) ?? [],
    deliverables: (deliverablesRes.data as Deliverable[]) ?? [],
    disputes: (disputesRes.data as Dispute[]) ?? [],
    orders: (ordersRes.data as PaymentOrder[]) ?? [],
    settlements: (settlementsRes.data as SettlementRecord[]) ?? [],
    refunds: (refundsRes.data as RefundRequest[]) ?? [],
    auditLogs: (logsRes.data as AdminAuditLog[]) ?? [],
    inquiries: (inquiriesRes.data as ContactInquiry[]) ?? [],
  };
}

export async function logAdminAction(
  actorId: string | null,
  action: string,
  entityType: string,
  entityId: string | null,
  notes: string
) {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  await supabase.from('admin_audit_logs').insert({
    actor_id: actorId,
    action,
    entity_type: entityType,
    entity_id: entityId,
    notes,
  });
}

export async function updateUserAccountStatusAdmin(
  actorId: string,
  targetUserId: string,
  accountStatus: 'Active' | 'Pending' | 'Suspended'
) {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('user_profiles')
    .update({ account_status: accountStatus })
    .eq('id', targetUserId);
  if (error) throw error;
  await logAdminAction(
    actorId,
    `SET_USER_${accountStatus.toUpperCase()}`,
    'user_profile',
    targetUserId,
    `Updated user status to ${accountStatus}`
  );
}

export async function verifyBusinessMembershipAdmin(
  actorId: string,
  membershipId: string,
  businessId: string,
  status: 'Verified' | 'Rejected'
) {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('business_memberships')
    .update({ verification_status: status })
    .eq('id', membershipId);
  if (error) throw error;

  await supabase
    .from('businesses')
    .update({ verification_status: status })
    .eq('id', businessId);

  await logAdminAction(
    actorId,
    `VERIFY_BUSINESS_${status.toUpperCase()}`,
    'business_membership',
    membershipId,
    `Set business ${businessId} verification to ${status}`
  );
}

export async function updateSubmissionStatusAdmin(
  actorId: string,
  submissionId: string,
  status: ProblemSubmission['status'],
  notes?: string
) {
  const supabase = requireSupabase();
  const patch: Record<string, unknown> = { status };
  if (notes !== undefined) patch.admin_review_notes = notes;
  if (status === 'Validated') {
    patch.validated_by = actorId;
    patch.validated_at = new Date().toISOString();
  }
  const { error } = await supabase
    .from('problem_submissions')
    .update(patch)
    .eq('id', submissionId);
  if (error) throw error;
  await logAdminAction(
    actorId,
    `SUBMISSION_STATUS_${status.toUpperCase().replace(/\s+/g, '_')}`,
    'problem_submission',
    submissionId,
    notes || `Status set to ${status}`
  );
}

export async function askClarificationAdmin(input: {
  submission_id: string;
  asked_by: string;
  category: ProblemClarification['category'];
  question: string;
}) {
  const supabase = requireSupabase();
  const { error } = await supabase.from('problem_clarifications').insert({
    submission_id: input.submission_id,
    asked_by: input.asked_by,
    category: input.category,
    question: input.question.trim(),
    status: 'Open',
  });
  if (error) throw error;

  await supabase
    .from('problem_submissions')
    .update({ status: 'Clarification Required' })
    .eq('id', input.submission_id);

  await logAdminAction(
    input.asked_by,
    'ASK_CLARIFICATION',
    'problem_submission',
    input.submission_id,
    input.question.trim()
  );
}

export async function upsertGigDraftAdmin(
  actorId: string,
  submissionId: string,
  draft: Omit<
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
  >
): Promise<GigDraft> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('gig_drafts')
    .upsert(
      {
        submission_id: submissionId,
        created_by: actorId,
        ...draft,
      },
      { onConflict: 'submission_id' }
    )
    .select()
    .single();
  if (error) throw error;

  await supabase
    .from('problem_submissions')
    .update({ status: 'Gig Draft' })
    .eq('id', submissionId);

  await logAdminAction(
    actorId,
    'GENERATE_OR_UPDATE_GIG_DRAFT',
    'gig_draft',
    data.id,
    `Saved PIE draft "${draft.title}"`
  );
  return data as GigDraft;
}

export async function publishGigDraftAdmin(
  draftId: string,
  allowBtnaOverride = false
): Promise<string> {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('approve_and_publish_gig_draft', {
    p_draft_id: draftId,
    p_allow_btna_verified_override: allowBtnaOverride,
  });
  if (error) throw error;
  return data as string;
}

export async function promoteBtnaProblemToSubmissionAdmin(input: {
  problemId: string;
  sanitizedTitle: string;
  sanitizedContext: string;
  sanitizedDifficulty: string;
  disclosureConfirmed: boolean;
  confidentialityLevel: 'Public' | 'Anonymized' | 'Restricted';
  notes?: string;
}): Promise<string> {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('promote_btna_problem_to_submission', {
    p_problem_id: input.problemId,
    p_sanitized_title: input.sanitizedTitle,
    p_sanitized_context: input.sanitizedContext,
    p_sanitized_difficulty: input.sanitizedDifficulty,
    p_disclosure_confirmed: input.disclosureConfirmed,
    p_confidentiality_level: input.confidentialityLevel,
    p_notes: input.notes ?? null,
  });
  if (error) throw error;
  return data as string;
}

export async function reviewSkillGateAttemptAdmin(input: {
  attemptId: string;
  practicalScore: number;
  codeQualityScore: number;
  documentationScore: number;
  decision: 'Passed' | 'Failed' | 'Needs Review';
  notes: string;
}) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.rpc('review_skillgate_attempt', {
    p_attempt_id: input.attemptId,
    p_practical_score: input.practicalScore,
    p_code_quality_score: input.codeQualityScore,
    p_documentation_score: input.documentationScore,
    p_decision: input.decision,
    p_notes: input.notes,
  });
  if (error) throw error;
  return data as { total_score: number; decision: string; certification_id?: string };
}

export async function reviewProposalAdmin(
  actorId: string,
  applicationId: string,
  adminReviewStatus: NonNullable<GigApplication['admin_review_status']>,
  technicalScore: number | null,
  notes: string
) {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('gig_applications')
    .update({
      admin_review_status: adminReviewStatus,
      technical_score: technicalScore,
      admin_review_notes: notes.trim() || null,
    })
    .eq('id', applicationId);
  if (error) throw error;
  await logAdminAction(
    actorId,
    'TECHNICAL_REVIEW_PROPOSAL',
    'gig_application',
    applicationId,
    `Review: ${adminReviewStatus}`
  );
}

export async function resolveDisputeAdmin(
  actorId: string,
  disputeId: string,
  status: Dispute['status'],
  resolutionNotes: string
) {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('disputes')
    .update({
      status,
      resolution_notes: resolutionNotes.trim(),
      resolved_by: actorId,
      resolved_at: status === 'Resolved' || status === 'Closed' ? new Date().toISOString() : null,
    })
    .eq('id', disputeId);
  if (error) throw error;
  await logAdminAction(
    actorId,
    `DISPUTE_${status.toUpperCase()}`,
    'dispute',
    disputeId,
    resolutionNotes
  );
}

export async function createPaymentOrderAdmin(input: {
  actorId: string;
  contract_id: string;
  milestone_id: string | null;
  pitcher_id: string;
  gross_amount: number;
  platform_fee_percent: number;
  notes?: string;
}) {
  const supabase = requireSupabase();
  const split = calculateCommissionSplit(input.gross_amount, input.platform_fee_percent);
  const code = `ORD-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const provider = getActivePaymentProvider();

  const { data, error } = await supabase
    .from('payment_orders')
    .insert({
      order_code: code,
      contract_id: input.contract_id,
      milestone_id: input.milestone_id,
      pitcher_id: input.pitcher_id,
      gross_amount: split.grossAmount,
      platform_fee_amount: split.platformFeeAmount,
      solver_net_amount: split.solverNetAmount,
      provider: provider.id,
      status: 'Pending',
      notes: input.notes || 'Order recorded in non-live finance ledger.',
    })
    .select()
    .single();
  if (error) throw error;

  await logAdminAction(
    input.actorId,
    'CREATE_PAYMENT_ORDER',
    'payment_order',
    data.id,
    `Recorded ${code} for ₹${split.grossAmount} (Provider: ${provider.id})`
  );
  return data as PaymentOrder;
}

export async function submitContactInquiry(input: {
  name: string;
  email: string;
  organization?: string;
  role_interest: string;
  subject: string;
  message: string;
}) {
  const supabase = requireSupabase();
  const { error } = await supabase.from('contact_inquiries').insert({
    name: input.name.trim(),
    email: input.email.trim(),
    organization: input.organization?.trim() || null,
    role_interest: input.role_interest,
    subject: input.subject.trim(),
    message: input.message.trim(),
  });
  if (error) throw error;
}
