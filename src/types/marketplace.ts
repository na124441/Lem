export type UserRole = 'engineer' | 'business' | 'survey_admin';

export const BUSINESS_VERIFICATION_STATUSES = [
  'Unverified',
  'Pending Verification',
  'Verified',
  'Rejected',
] as const;
export type BusinessVerificationStatus = (typeof BUSINESS_VERIFICATION_STATUSES)[number];

export const PITCHER_ACCOUNT_TYPES = ['Individual', 'Business', 'Organization'] as const;
export type PitcherAccountType = (typeof PITCHER_ACCOUNT_TYPES)[number];

export const CONFIDENTIALITY_LEVELS = ['Public', 'Anonymized', 'Restricted'] as const;
export type ConfidentialityLevel = (typeof CONFIDENTIALITY_LEVELS)[number];

export const PROBLEM_SUBMISSION_STATUSES = [
  'Draft',
  'Submitted',
  'Under Review',
  'Clarification Required',
  'Validated',
  'Gig Draft',
  'Awaiting Approval',
  'Published',
  'Rejected',
  'Archived',
] as const;
export type ProblemSubmissionStatus = (typeof PROBLEM_SUBMISSION_STATUSES)[number];

export const PROBLEM_LIFECYCLE_STATUSES = [
  'Discovered',
  'Assessed',
  'Validated',
  'Publication Pending',
  'Published',
  'Application Received',
  'Assigned',
  'In Progress',
  'Completed',
  'Rejected',
  'Archived',
  'On Hold',
  'Cancelled',
] as const;
export type ProblemLifecycleStatus = (typeof PROBLEM_LIFECYCLE_STATUSES)[number];

export const PUBLICATION_STATUSES = [
  'Draft',
  'Publication Pending',
  'Published',
  'Application Received',
  'Assigned',
  'In Progress',
  'Completed',
  'Archived',
  'Cancelled',
] as const;
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];

export const WORK_MODES = ['Remote', 'On-site', 'Hybrid'] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const APPLICATION_STATUSES = [
  'Draft',
  'Submitted',
  'Under Review',
  'Shortlisted',
  'Accepted',
  'Rejected',
  'Withdrawn',
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const PROJECT_STATUSES = [
  'Awaiting Confirmation',
  'Active',
  'Requirements Clarification',
  'In Progress',
  'Submitted for Review',
  'Revision Requested',
  'Completed',
  'Cancelled',
  'Disputed',
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const MILESTONE_STATUSES = [
  'Pending',
  'In Progress',
  'Submitted',
  'Approved',
  'Revision Requested',
] as const;
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

export const DELIVERABLE_STATUSES = [
  'Submitted',
  'Under Review',
  'Accepted',
  'Revision Requested',
  'Rejected',
  'Final Acceptance',
] as const;
export type DeliverableStatus = (typeof DELIVERABLE_STATUSES)[number];

export const SKILLGATE_LEVELS = ['LEM Verified', 'LEM Advanced', 'LEM Expert'] as const;
export type SkillGateLevel = (typeof SKILLGATE_LEVELS)[number];

export const ENGINEERING_DISCIPLINES = [
  'Software Engineering',
  'AI / ML',
  'Data Engineering',
  'Embedded Systems',
  'Electronics',
  'Mechanical Engineering',
  'Robotics',
  'Cloud and DevOps',
  'Cybersecurity',
  'UI/UX',
] as const;
export type EngineeringDiscipline = (typeof ENGINEERING_DISCIPLINES)[number];

export const MARKETPLACE_CATEGORIES = [
  'Software Engineering',
  'Web Development',
  'AI / ML',
  'Data Engineering',
  'Business Automation',
  'Embedded Systems',
  'Electronics',
  'Mechanical Engineering',
  'Robotics',
  'Cloud and DevOps',
  'Cloud / DevOps',
  'Database Systems',
  'Mobile Development',
  'Hardware / IoT',
  'Cybersecurity',
  'UI/UX',
] as const;

export const COMMON_TECH_SKILLS = [
  'Python',
  'TypeScript',
  'JavaScript',
  'React',
  'Next.js',
  'Node.js',
  'FastAPI',
  'SQL',
  'PostgreSQL',
  'Supabase',
  'PyTorch',
  'Docker',
  'AWS',
  'Linux',
  'C++',
  'Embedded C',
  'RTOS',
  'ROS2',
  'PCB Design',
  'CAD / SolidWorks',
  'Figma',
  'Flutter',
  'n8n',
  'OCR',
] as const;

export interface UserProfile {
  id: string;
  auth_user_id: string;
  role: UserRole;
  display_name: string;
  bio: string | null;
  location: string | null;
  profile_image: string | null;
  phone?: string | null;
  phone_verified?: boolean;
  email_verified?: boolean;
  account_status?: 'Active' | 'Pending' | 'Suspended';
  avatar_url?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PitcherProfile {
  user_id: string;
  account_type: PitcherAccountType;
  organization_name: string | null;
  designation: string | null;
  industry: string | null;
  city: string | null;
  locality: string | null;
  website: string | null;
  bio: string | null;
  verification_status: BusinessVerificationStatus;
  verification_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PortfolioLink {
  title: string;
  url: string;
  description?: string;
}

export interface SolverPortfolioProject {
  id: string;
  solver_id: string;
  title: string;
  description: string;
  role_summary: string | null;
  technologies: string[];
  repo_url: string | null;
  live_url: string | null;
  outcomes: string | null;
  created_at: string;
  updated_at: string;
}

export interface EngineerProfile {
  user_id: string;
  headline: string | null;
  discipline: string | null;
  disciplines?: string[];
  education?: string | null;
  experience: string | null;
  proficiency_level: string | null;
  availability: string | null;
  preferred_engagement: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  website_url: string | null;
  resume_path: string | null;
  portfolio_links: PortfolioLink[];
  onboarding_step?: number;
  completed_projects_count?: number;
  average_rating?: number | null;
  created_at: string;
  updated_at: string;
}

export interface EngineerSkill {
  id: string;
  engineer_id: string;
  skill_name: string;
  proficiency: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
}

export interface SolverCertification {
  id: string;
  solver_id: string;
  category_id: string;
  category_name: string;
  level: SkillGateLevel;
  attempt_id: string | null;
  certificate_code: string;
  issued_by: string | null;
  issued_at: string;
  expires_at: string;
  status: 'Active' | 'Expired' | 'Revoked';
  created_at: string;
}

export interface EngineerDirectoryEntry {
  profile: UserProfile;
  engineer: EngineerProfile;
  skills: EngineerSkill[];
  certifications?: SolverCertification[];
  portfolios?: SolverPortfolioProject[];
}

export interface BusinessMembership {
  id: string;
  user_id: string;
  business_id: string;
  membership_role: 'Owner' | 'Manager' | 'Representative';
  verification_status: BusinessVerificationStatus;
  verification_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApprovedRequirements {
  deliverables?: string;
  quality_expectations?: string;
  testing_requirements?: string;
  documentation_requirements?: string;
  known_constraints?: string;
  preferred_technologies?: string[];
}

export interface RequirementItem {
  id: string;
  text: string;
  origin: 'confirmed' | 'inferred';
  priority?: 'Must' | 'Should' | 'Could';
}

export interface ProposedApproach {
  name: string;
  summary: string;
  stack: string[];
  tradeoffs: string;
}

export interface ProblemSubmission {
  id: string;
  submission_code: string;
  pitcher_id: string;
  business_id: string | null;
  source_btna_problem_id: string | null;
  origin_type: 'direct_pitcher' | 'sanitized_btna';
  title: string;
  business_context: string;
  current_workflow: string | null;
  existing_tools: string[];
  main_difficulty: string;
  desired_outcome: string | null;
  operational_impact: string | null;
  budget_min: number | null;
  budget_max: number | null;
  timeline_expectation: string | null;
  constraints_text: string | null;
  confidentiality_level: ConfidentialityLevel;
  supporting_links: { label: string; url: string }[];
  status: ProblemSubmissionStatus;
  admin_review_notes: string | null;
  validated_by: string | null;
  validated_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProblemClarification {
  id: string;
  submission_id: string;
  asked_by: string | null;
  category: 'Scope' | 'Technical' | 'Constraints' | 'Budget' | 'Timeline' | 'Confidentiality';
  question: string;
  answer: string | null;
  answered_by: string | null;
  answered_at: string | null;
  status: 'Open' | 'Answered' | 'Resolved';
  created_at: string;
  updated_at: string;
}

export interface GigDraft {
  id: string;
  submission_id: string;
  created_by: string | null;
  pie_provider: 'manual' | 'deterministic_pie' | 'ai_provider';
  title: string;
  overview: string;
  business_context: string;
  problem_statement: string;
  objectives: string[];
  functional_requirements: RequirementItem[];
  non_functional_requirements: RequirementItem[];
  deliverables: string[];
  engineering_disciplines: string[];
  required_skills: string[];
  required_certification_category: string | null;
  required_certification_level: SkillGateLevel | null;
  complexity: 'Low' | 'Medium' | 'High';
  budget_min: number | null;
  budget_max: number | null;
  timeline: string | null;
  application_deadline: string | null;
  acceptance_criteria: string[];
  constraints: string[];
  dependencies: string[];
  missing_information: string[];
  proposed_approaches: ProposedApproach[];
  feasibility_status: 'Not Evaluated' | 'Needs Review' | 'Feasible' | 'Infeasible';
  feasibility_notes: string | null;
  confidentiality_level: ConfidentialityLevel;
  pitcher_approved: boolean;
  pitcher_approved_at: string | null;
  pitcher_feedback: string | null;
  admin_approved: boolean;
  admin_approved_at: string | null;
  published_gig_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface MarketplaceGig {
  id: string;
  source_problem_id: string | null;
  source_survey_id: string | null;
  source_submission_id?: string | null;
  source_draft_id?: string | null;
  business_id: string;
  published_title: string;
  published_description: string;
  overview?: string | null;
  problem_statement?: string | null;
  current_workflow_summary: string | null;
  desired_outcome: string | null;
  approved_requirements: ApprovedRequirements;
  objectives?: string[];
  functional_requirements?: RequirementItem[];
  non_functional_requirements?: RequirementItem[];
  acceptance_criteria?: string[];
  dependencies?: string[];
  technical_domain: string | null;
  engineering_disciplines?: string[];
  required_skills: string[];
  required_certification_category?: string | null;
  required_certification_level?: SkillGateLevel | null;
  complexity: 'Low' | 'Medium' | 'High' | null;
  budget_min: number | null;
  budget_max: number | null;
  budget_type: string | null;
  estimated_duration: string | null;
  work_mode: WorkMode;
  city: string;
  locality: string;
  business_display_name: string;
  business_industry: string;
  business_verification_status: BusinessVerificationStatus;
  confidentiality_level?: ConfidentialityLevel;
  application_deadline?: string | null;
  publication_status: PublicationStatus;
  published_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  application_count?: number;
}

export interface GigApplication {
  id: string;
  gig_id: string;
  engineer_id: string;
  cover_message: string;
  problem_understanding: string | null;
  proposed_solution: string;
  technical_approach: string;
  technology_stack?: string[];
  implementation_plan?: string | null;
  risks_dependencies?: string | null;
  relevant_experience: string | null;
  portfolio_references: string | null;
  clarifications_needed: string | null;
  proposed_budget: number | null;
  proposed_duration: string | null;
  availability: string | null;
  status: ApplicationStatus;
  admin_review_status?: 'Pending' | 'Recommended' | 'Needs Review' | 'Not Recommended';
  admin_review_notes?: string | null;
  technical_score?: number | null;
  pitcher_notes?: string | null;
  created_at: string;
  updated_at: string;
  gig?: MarketplaceGig;
  engineer_profile?: UserProfile & {
    engineer?: EngineerProfile;
    skills?: EngineerSkill[];
    certifications?: SolverCertification[];
  };
}

export interface SkillGateCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  evaluation_focus: string;
  display_order: number;
}

export interface SkillGateAssessment {
  id: string;
  category_id: string;
  title: string;
  level: SkillGateLevel;
  description: string;
  duration_minutes: number;
  question_count: number;
  pass_percentage: number;
  weights: {
    fundamentals: number;
    problem_solving: number;
    practical: number;
    code_quality: number;
    documentation: number;
  };
  practical_prompt: string;
  practical_test_criteria: string[];
  retake_cooldown_hours: number;
  validity_months: number;
  is_active: boolean;
  category?: SkillGateCategory;
}

export interface SkillGateQuestion {
  id: string;
  assessment_id?: string;
  section: 'fundamentals' | 'problem_solving' | 'debugging';
  prompt: string;
  question_type: 'mcq' | 'scenario';
  options: string[];
  difficulty: 'Standard' | 'Intermediate' | 'Advanced';
}

export interface SkillGateAttempt {
  id: string;
  assessment_id: string;
  solver_id: string;
  started_at: string;
  expires_at: string;
  submitted_at: string | null;
  question_ids: string[];
  answers: Record<string, number>;
  knowledge_score: number | null;
  practical_repo_url: string | null;
  practical_notes: string | null;
  practical_artifacts: unknown[];
  fundamentals_score: number | null;
  problem_solving_score: number | null;
  practical_score: number | null;
  code_quality_score: number | null;
  documentation_score: number | null;
  total_score: number | null;
  status: 'In Progress' | 'Submitted' | 'Needs Review' | 'Passed' | 'Failed' | 'Expired';
  reviewer_id: string | null;
  reviewer_notes: string | null;
  reviewed_at: string | null;
  created_at: string;
  assessment?: SkillGateAssessment;
  solver_profile?: UserProfile;
}

export interface Project {
  id: string;
  gig_id: string;
  business_id: string;
  engineer_id: string;
  accepted_application_id: string;
  project_status: ProjectStatus;
  start_date: string | null;
  target_completion: string | null;
  completion_date: string | null;
  created_at: string;
  updated_at: string;
  gig?: MarketplaceGig;
}

export interface Contract {
  id: string;
  contract_code: string;
  project_id: string;
  gig_id: string;
  pitcher_id: string | null;
  business_id: string;
  solver_id: string;
  scope_summary: string;
  deliverables_summary: string;
  timeline_summary: string;
  start_date: string | null;
  target_end_date: string | null;
  total_amount: number;
  platform_fee_percent: number;
  platform_fee_amount: number;
  solver_net_amount: number;
  acceptance_criteria: string[];
  revision_limit: number;
  ip_ownership_terms: string;
  confidentiality_terms: string;
  termination_terms: string;
  dispute_terms: string;
  pitcher_approved: boolean;
  pitcher_approved_at: string | null;
  solver_approved: boolean;
  solver_approved_at: string | null;
  admin_approved: boolean;
  admin_approved_at: string | null;
  status: 'Draft' | 'Pending Approvals' | 'Active' | 'Completed' | 'Terminated' | 'Disputed';
  created_at: string;
  updated_at: string;
}

export interface ProjectMilestone {
  id: string;
  project_id: string;
  sequence_order?: number;
  title: string;
  description: string | null;
  due_date: string | null;
  payment_percentage?: number;
  amount?: number;
  acceptance_criteria?: string | null;
  qa_status?: 'Not Submitted' | 'Submitted' | 'Under Review' | 'Accepted' | 'Revision Requested' | 'Rejected';
  status: MilestoneStatus;
  deliverable_path: string | null;
  deliverable_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface QaChecklistItem {
  label: string;
  checked: boolean;
}

export interface Deliverable {
  id: string;
  project_id: string;
  milestone_id: string;
  solver_id: string;
  version_number: number;
  title: string;
  summary_notes: string;
  artifact_url: string | null;
  repo_commit_url: string | null;
  test_report_notes: string | null;
  qa_checklist: QaChecklistItem[];
  verification_mode: 'Automated' | 'Manual' | 'Hybrid';
  status: DeliverableStatus;
  pitcher_decision: 'Pending' | 'Approved' | 'Revision Requested' | 'Rejected' | null;
  pitcher_feedback: string | null;
  lem_qa_decision: 'Pending' | 'Verified' | 'Revision Requested' | 'Rejected' | null;
  lem_qa_feedback: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface ProjectTask {
  id: string;
  project_id: string;
  milestone_id: string | null;
  title: string;
  description: string | null;
  assignee_role: 'Solver' | 'Pitcher' | 'LEM QA';
  status: 'Todo' | 'In Progress' | 'Review' | 'Done';
  created_by: string | null;
  created_at: string;
}

export interface Dispute {
  id: string;
  project_id: string;
  contract_id: string | null;
  raised_by: string;
  against_user_id: string | null;
  reason: string;
  description: string;
  evidence_links: { label: string; url: string }[];
  status: 'Open' | 'Under Investigation' | 'Resolved' | 'Closed';
  resolution_notes: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
}

export type PaymentState = 'Pending' | 'Processing' | 'Completed' | 'Failed' | 'Reversed';
export type PaymentProviderType = 'sandbox' | 'razorpay_route' | 'cashfree_easysplit';

export interface PayoutAccount {
  id: string;
  solver_id: string;
  account_holder_name: string;
  bank_name: string | null;
  account_last4: string | null;
  ifsc_code: string | null;
  upi_id: string | null;
  kyc_status: 'Not Submitted' | 'Pending Review' | 'Verified' | 'Rejected';
  provider: PaymentProviderType;
  provider_linked_account_id: string | null;
  verification_notes: string | null;
  created_at: string;
}

export interface PaymentOrder {
  id: string;
  order_code: string;
  contract_id: string;
  milestone_id: string | null;
  pitcher_id: string;
  gross_amount: number;
  platform_fee_amount: number;
  solver_net_amount: number;
  currency: string;
  provider: PaymentProviderType;
  provider_order_id: string | null;
  status: PaymentState;
  notes: string | null;
  created_at: string;
}

export interface FinancialTransaction {
  id: string;
  order_id: string | null;
  contract_id: string;
  milestone_id: string | null;
  transaction_type: 'Customer Collection' | 'Platform Commission' | 'Solver Settlement' | 'Refund';
  amount: number;
  currency: string;
  provider: string;
  provider_tx_id: string | null;
  status: PaymentState;
  reconciled_at: string | null;
  created_at: string;
}

export interface SettlementRecord {
  id: string;
  milestone_id: string;
  contract_id: string;
  solver_id: string;
  gross_amount: number;
  commission_amount: number;
  net_payable: number;
  eligibility_status: 'Locked' | 'Eligible' | 'On Hold' | 'Released';
  payout_status: PaymentState;
  provider_payout_id: string | null;
  settled_at: string | null;
  created_at: string;
}

export interface InvoiceRecord {
  id: string;
  invoice_number: string;
  order_id: string | null;
  contract_id: string;
  issued_to_user_id: string;
  subtotal: number;
  platform_fee: number;
  tax_amount: number;
  total_amount: number;
  status: 'Draft' | 'Issued' | 'Paid' | 'Void';
  created_at: string;
}

export interface RefundRequest {
  id: string;
  order_id: string;
  contract_id: string;
  requested_by: string;
  amount: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Processing' | 'Completed' | 'Rejected';
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface ReputationReview {
  id: string;
  project_id: string;
  reviewer_id: string;
  reviewed_user_id: string;
  reviewed_role: 'engineer' | 'business';
  overall_rating: number;
  dimensions: Record<string, number>;
  review_text: string | null;
  created_at: string;
}

export interface AdminAuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  notes: string | null;
  created_at: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  organization: string | null;
  role_interest: string;
  subject: string;
  message: string;
  status: 'New' | 'Reviewed' | 'Resolved';
  created_at: string;
}

export interface Conversation {
  id: string;
  gig_id: string | null;
  application_id: string | null;
  project_id: string | null;
  business_id: string;
  engineer_id: string;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  message_body: string;
  attachment_path: string | null;
  created_at: string;
  read_at: string | null;
}

export interface Review {
  id: string;
  project_id: string;
  reviewer_id: string;
  reviewed_user_id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
}

export interface MarketplaceNotification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  link_url: string | null;
  is_read: boolean;
  created_at: string;
}

export interface GigSearchFilters {
  keyword?: string;
  domain?: string;
  industry?: string;
  skill?: string;
  location?: string;
  complexity?: string;
  workMode?: string;
  verifiedOnly?: boolean;
  sortBy?: 'newest' | 'budget_desc' | 'complexity' | 'applications';
}
