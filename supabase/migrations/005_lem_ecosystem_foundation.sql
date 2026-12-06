-- LEM Ecosystem Foundation Migration (005)
-- Additive, non-destructive schema evolution preserving 001..004 BTNA & Marketplace data.
-- Introduces logical domain separation:
--   - private_research schema (strictly non-API-exposed sanitization & internal BTNA audit records)
--   - Identity & Dual Onboarding (pitcher_profiles, solver_portfolios)
--   - Problem Submissions, Clarifications & Problem Intelligence Engine (PIE) gig_drafts
--   - LEM SkillGate Qualification Engine (categories, assessments, questions, keys, attempts, certifications)
--   - LEM ContractFlow, Deliverables/QA, Workspace Tasks & Disputes
--   - LEM Finance Foundation (non-live payment orders, transactions, settlements, invoices, refunds)
--   - Two-sided Reputation Engine & Admin Audit Logs

-- ============================================================
-- 1. PRIVATE RESEARCH SCHEMA (Isolated from PostgREST public API)
-- ============================================================
CREATE SCHEMA IF NOT EXISTS private_research;
REVOKE ALL ON SCHEMA private_research FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS private_research.sanitization_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_btna_problem_id UUID NOT NULL REFERENCES public.problems(id) ON DELETE CASCADE,
  source_business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  target_submission_id UUID,
  disclosure_consent_verified BOOLEAN NOT NULL DEFAULT FALSE,
  redacted_fields TEXT[] NOT NULL DEFAULT '{}',
  sanitized_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  sanitization_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS private_research.internal_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  author_auth_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  note_body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 2. IDENTITY & DUAL ONBOARDING EXTENSIONS
-- ============================================================
ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'Active'
    CHECK (account_status IN ('Active', 'Pending', 'Suspended')),
  ADD COLUMN IF NOT EXISTS avatar_url TEXT;

CREATE TABLE IF NOT EXISTS public.pitcher_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  account_type TEXT NOT NULL DEFAULT 'Business'
    CHECK (account_type IN ('Individual', 'Business', 'Organization')),
  organization_name TEXT,
  designation TEXT,
  industry TEXT,
  city TEXT DEFAULT 'Greater Noida',
  locality TEXT,
  website TEXT,
  bio TEXT,
  verification_status TEXT NOT NULL DEFAULT 'Pending Verification'
    CHECK (verification_status IN ('Unverified', 'Pending Verification', 'Verified', 'Rejected')),
  verification_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_pitcher_profiles_updated_at
  BEFORE UPDATE ON public.pitcher_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.engineer_profiles
  ADD COLUMN IF NOT EXISTS education TEXT,
  ADD COLUMN IF NOT EXISTS disciplines TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS onboarding_step INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS completed_projects_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS average_rating NUMERIC;

CREATE TABLE IF NOT EXISTS public.solver_portfolios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  solver_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  role_summary TEXT,
  technologies TEXT[] NOT NULL DEFAULT '{}',
  repo_url TEXT,
  live_url TEXT,
  outcomes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_solver_portfolios_solver ON public.solver_portfolios (solver_id);

CREATE TRIGGER trg_solver_portfolios_updated_at
  BEFORE UPDATE ON public.solver_portfolios
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- 3. PROBLEM SUBMISSIONS, CLARIFICATIONS & PIE GIG DRAFTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.problem_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_code TEXT NOT NULL UNIQUE,
  pitcher_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  business_id UUID REFERENCES public.businesses(id) ON DELETE SET NULL,
  source_btna_problem_id UUID REFERENCES public.problems(id) ON DELETE SET NULL,
  origin_type TEXT NOT NULL DEFAULT 'direct_pitcher'
    CHECK (origin_type IN ('direct_pitcher', 'sanitized_btna')),
  title TEXT NOT NULL,
  business_context TEXT NOT NULL,
  current_workflow TEXT,
  existing_tools TEXT[] NOT NULL DEFAULT '{}',
  main_difficulty TEXT NOT NULL,
  desired_outcome TEXT,
  operational_impact TEXT,
  budget_min NUMERIC,
  budget_max NUMERIC,
  timeline_expectation TEXT,
  constraints_text TEXT,
  confidentiality_level TEXT NOT NULL DEFAULT 'Public'
    CHECK (confidentiality_level IN ('Public', 'Anonymized', 'Restricted')),
  supporting_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'Submitted'
    CHECK (status IN (
      'Draft', 'Submitted', 'Under Review', 'Clarification Required',
      'Validated', 'Gig Draft', 'Awaiting Approval', 'Published',
      'Rejected', 'Archived'
    )),
  admin_review_notes TEXT,
  validated_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  validated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_problem_submissions_pitcher ON public.problem_submissions (pitcher_id);
CREATE INDEX IF NOT EXISTS idx_problem_submissions_status ON public.problem_submissions (status);

CREATE TRIGGER trg_problem_submissions_updated_at
  BEFORE UPDATE ON public.problem_submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.problem_clarifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.problem_submissions(id) ON DELETE CASCADE,
  asked_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  category TEXT NOT NULL DEFAULT 'Scope'
    CHECK (category IN ('Scope', 'Technical', 'Constraints', 'Budget', 'Timeline', 'Confidentiality')),
  question TEXT NOT NULL,
  answer TEXT,
  answered_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  answered_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Answered', 'Resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_problem_clarifications_sub ON public.problem_clarifications (submission_id);

CREATE TRIGGER trg_problem_clarifications_updated_at
  BEFORE UPDATE ON public.problem_clarifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.gig_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL UNIQUE REFERENCES public.problem_submissions(id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  pie_provider TEXT NOT NULL DEFAULT 'deterministic_pie'
    CHECK (pie_provider IN ('manual', 'deterministic_pie', 'ai_provider')),
  title TEXT NOT NULL,
  overview TEXT NOT NULL,
  business_context TEXT NOT NULL,
  problem_statement TEXT NOT NULL,
  objectives TEXT[] NOT NULL DEFAULT '{}',
  functional_requirements JSONB NOT NULL DEFAULT '[]'::jsonb,
  non_functional_requirements JSONB NOT NULL DEFAULT '[]'::jsonb,
  deliverables JSONB NOT NULL DEFAULT '[]'::jsonb,
  engineering_disciplines TEXT[] NOT NULL DEFAULT '{}',
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  required_certification_category TEXT,
  required_certification_level TEXT CHECK (
    required_certification_level IS NULL OR
    required_certification_level IN ('LEM Verified', 'LEM Advanced', 'LEM Expert')
  ),
  complexity TEXT NOT NULL DEFAULT 'Medium' CHECK (complexity IN ('Low', 'Medium', 'High')),
  budget_min NUMERIC,
  budget_max NUMERIC,
  timeline TEXT,
  application_deadline DATE,
  acceptance_criteria JSONB NOT NULL DEFAULT '[]'::jsonb,
  constraints JSONB NOT NULL DEFAULT '[]'::jsonb,
  dependencies JSONB NOT NULL DEFAULT '[]'::jsonb,
  missing_information TEXT[] NOT NULL DEFAULT '{}',
  proposed_approaches JSONB NOT NULL DEFAULT '[]'::jsonb,
  feasibility_status TEXT NOT NULL DEFAULT 'Needs Review'
    CHECK (feasibility_status IN ('Not Evaluated', 'Needs Review', 'Feasible', 'Infeasible')),
  feasibility_notes TEXT,
  confidentiality_level TEXT NOT NULL DEFAULT 'Public'
    CHECK (confidentiality_level IN ('Public', 'Anonymized', 'Restricted')),
  pitcher_approved BOOLEAN NOT NULL DEFAULT FALSE,
  pitcher_approved_at TIMESTAMPTZ,
  pitcher_feedback TEXT,
  admin_approved BOOLEAN NOT NULL DEFAULT FALSE,
  admin_approved_at TIMESTAMPTZ,
  published_gig_id UUID REFERENCES public.marketplace_gigs(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_gig_drafts_submission ON public.gig_drafts (submission_id);

CREATE TRIGGER trg_gig_drafts_updated_at
  BEFORE UPDATE ON public.gig_drafts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Extend marketplace_gigs for standardized PIE output & certification gating
ALTER TABLE public.marketplace_gigs
  ADD COLUMN IF NOT EXISTS source_submission_id UUID REFERENCES public.problem_submissions(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS source_draft_id UUID REFERENCES public.gig_drafts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS overview TEXT,
  ADD COLUMN IF NOT EXISTS problem_statement TEXT,
  ADD COLUMN IF NOT EXISTS objectives TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS functional_requirements JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS non_functional_requirements JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS acceptance_criteria JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS dependencies JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS engineering_disciplines TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS required_certification_category TEXT,
  ADD COLUMN IF NOT EXISTS required_certification_level TEXT,
  ADD COLUMN IF NOT EXISTS confidentiality_level TEXT NOT NULL DEFAULT 'Public',
  ADD COLUMN IF NOT EXISTS application_deadline DATE;

-- Extend gig_applications with structured engineering proposal fields & joint evaluation
ALTER TABLE public.gig_applications
  ADD COLUMN IF NOT EXISTS technology_stack TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS implementation_plan TEXT,
  ADD COLUMN IF NOT EXISTS risks_dependencies TEXT,
  ADD COLUMN IF NOT EXISTS admin_review_status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (admin_review_status IN ('Pending', 'Recommended', 'Needs Review', 'Not Recommended')),
  ADD COLUMN IF NOT EXISTS admin_review_notes TEXT,
  ADD COLUMN IF NOT EXISTS technical_score NUMERIC,
  ADD COLUMN IF NOT EXISTS pitcher_notes TEXT;

-- ============================================================
-- 4. LEM SKILLGATE — ENGINEERING QUALIFICATION SYSTEM
-- ============================================================
CREATE TABLE IF NOT EXISTS public.skillgate_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  evaluation_focus TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.skillgate_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.skillgate_categories(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('LEM Verified', 'LEM Advanced', 'LEM Expert')),
  description TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 35,
  question_count INTEGER NOT NULL DEFAULT 5,
  pass_percentage NUMERIC NOT NULL DEFAULT 70,
  weights JSONB NOT NULL DEFAULT '{"fundamentals":15,"problem_solving":25,"practical":35,"code_quality":15,"documentation":10}'::jsonb,
  practical_prompt TEXT NOT NULL,
  practical_test_criteria TEXT[] NOT NULL DEFAULT '{}',
  retake_cooldown_hours INTEGER NOT NULL DEFAULT 24,
  validity_months INTEGER NOT NULL DEFAULT 12,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_skillgate_assessments_updated_at
  BEFORE UPDATE ON public.skillgate_assessments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.skillgate_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES public.skillgate_assessments(id) ON DELETE CASCADE,
  section TEXT NOT NULL CHECK (section IN ('fundamentals', 'problem_solving', 'debugging')),
  prompt TEXT NOT NULL,
  question_type TEXT NOT NULL DEFAULT 'mcq' CHECK (question_type IN ('mcq', 'scenario')),
  options JSONB NOT NULL,
  difficulty TEXT NOT NULL DEFAULT 'Standard' CHECK (difficulty IN ('Standard', 'Intermediate', 'Advanced')),
  explanation TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skillgate_questions_assessment ON public.skillgate_questions (assessment_id);

-- Separate answer key table: NEVER exposed to non-admin clients
CREATE TABLE IF NOT EXISTS public.skillgate_question_keys (
  question_id UUID PRIMARY KEY REFERENCES public.skillgate_questions(id) ON DELETE CASCADE,
  correct_option_index INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS public.skillgate_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES public.skillgate_assessments(id) ON DELETE CASCADE,
  solver_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  submitted_at TIMESTAMPTZ,
  question_ids UUID[] NOT NULL DEFAULT '{}',
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  knowledge_score NUMERIC,
  practical_repo_url TEXT,
  practical_notes TEXT,
  practical_artifacts JSONB NOT NULL DEFAULT '[]'::jsonb,
  fundamentals_score NUMERIC,
  problem_solving_score NUMERIC,
  practical_score NUMERIC,
  code_quality_score NUMERIC,
  documentation_score NUMERIC,
  total_score NUMERIC,
  status TEXT NOT NULL DEFAULT 'In Progress'
    CHECK (status IN ('In Progress', 'Submitted', 'Needs Review', 'Passed', 'Failed', 'Expired')),
  reviewer_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  reviewer_notes TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skillgate_attempts_solver ON public.skillgate_attempts (solver_id, created_at DESC);

CREATE TRIGGER trg_skillgate_attempts_updated_at
  BEFORE UPDATE ON public.skillgate_attempts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.solver_certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  solver_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.skillgate_categories(id) ON DELETE CASCADE,
  category_name TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('LEM Verified', 'LEM Advanced', 'LEM Expert')),
  attempt_id UUID REFERENCES public.skillgate_attempts(id) ON DELETE SET NULL,
  certificate_code TEXT NOT NULL UNIQUE,
  issued_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Expired', 'Revoked')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_solver_certs_solver ON public.solver_certifications (solver_id);

-- ============================================================
-- 5. LEM CONTRACTFLOW, DELIVERABLES, WORKSPACE TASKS & DISPUTES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_code TEXT NOT NULL UNIQUE,
  project_id UUID NOT NULL UNIQUE REFERENCES public.projects(id) ON DELETE CASCADE,
  gig_id UUID NOT NULL REFERENCES public.marketplace_gigs(id) ON DELETE CASCADE,
  pitcher_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  solver_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  scope_summary TEXT NOT NULL,
  deliverables_summary TEXT NOT NULL,
  timeline_summary TEXT NOT NULL,
  start_date DATE,
  target_end_date DATE,
  total_amount NUMERIC NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  platform_fee_percent NUMERIC NOT NULL DEFAULT 10 CHECK (platform_fee_percent >= 0 AND platform_fee_percent <= 50),
  platform_fee_amount NUMERIC NOT NULL DEFAULT 0,
  solver_net_amount NUMERIC NOT NULL DEFAULT 0,
  acceptance_criteria TEXT[] NOT NULL DEFAULT '{}',
  revision_limit INTEGER NOT NULL DEFAULT 2,
  ip_ownership_terms TEXT NOT NULL DEFAULT 'Full IP transfers to the Problem Pitcher upon final milestone acceptance and settlement.',
  confidentiality_terms TEXT NOT NULL DEFAULT 'Both parties agree to protect non-public operational records, source datasets, and business workflows.',
  termination_terms TEXT NOT NULL DEFAULT 'Either party may request termination with documented reason; completed and accepted milestones remain payable.',
  dispute_terms TEXT NOT NULL DEFAULT 'Disputes are reviewed by LEM technical & mediation team against agreed acceptance criteria.',
  pitcher_approved BOOLEAN NOT NULL DEFAULT FALSE,
  pitcher_approved_at TIMESTAMPTZ,
  solver_approved BOOLEAN NOT NULL DEFAULT FALSE,
  solver_approved_at TIMESTAMPTZ,
  admin_approved BOOLEAN NOT NULL DEFAULT FALSE,
  admin_approved_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'Pending Approvals'
    CHECK (status IN ('Draft', 'Pending Approvals', 'Active', 'Completed', 'Terminated', 'Disputed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_contracts_updated_at
  BEFORE UPDATE ON public.contracts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.project_milestones
  ADD COLUMN IF NOT EXISTS sequence_order INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS payment_percentage NUMERIC NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS amount NUMERIC NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS acceptance_criteria TEXT,
  ADD COLUMN IF NOT EXISTS qa_status TEXT NOT NULL DEFAULT 'Not Submitted'
    CHECK (qa_status IN ('Not Submitted', 'Submitted', 'Under Review', 'Accepted', 'Revision Requested', 'Rejected'));

CREATE TABLE IF NOT EXISTS public.deliverables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  milestone_id UUID NOT NULL REFERENCES public.project_milestones(id) ON DELETE CASCADE,
  solver_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  summary_notes TEXT NOT NULL,
  artifact_url TEXT,
  repo_commit_url TEXT,
  test_report_notes TEXT,
  qa_checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  verification_mode TEXT NOT NULL DEFAULT 'Hybrid' CHECK (verification_mode IN ('Automated', 'Manual', 'Hybrid')),
  status TEXT NOT NULL DEFAULT 'Submitted'
    CHECK (status IN ('Submitted', 'Under Review', 'Accepted', 'Revision Requested', 'Rejected', 'Final Acceptance')),
  pitcher_decision TEXT CHECK (pitcher_decision IS NULL OR pitcher_decision IN ('Pending', 'Approved', 'Revision Requested', 'Rejected')),
  pitcher_feedback TEXT,
  lem_qa_decision TEXT CHECK (lem_qa_decision IS NULL OR lem_qa_decision IN ('Pending', 'Verified', 'Revision Requested', 'Rejected')),
  lem_qa_feedback TEXT,
  reviewed_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_deliverables_project ON public.deliverables (project_id, created_at DESC);

CREATE TRIGGER trg_deliverables_updated_at
  BEFORE UPDATE ON public.deliverables
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.project_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  milestone_id UUID REFERENCES public.project_milestones(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  assignee_role TEXT NOT NULL DEFAULT 'Solver' CHECK (assignee_role IN ('Solver', 'Pitcher', 'LEM QA')),
  status TEXT NOT NULL DEFAULT 'Todo' CHECK (status IN ('Todo', 'In Progress', 'Review', 'Done')),
  created_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_project_tasks_project ON public.project_tasks (project_id);

CREATE TRIGGER trg_project_tasks_updated_at
  BEFORE UPDATE ON public.project_tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.disputes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  contract_id UUID REFERENCES public.contracts(id) ON DELETE SET NULL,
  raised_by UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  against_user_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  description TEXT NOT NULL,
  evidence_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Under Investigation', 'Resolved', 'Closed')),
  resolution_notes TEXT,
  resolved_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_disputes_project ON public.disputes (project_id);

CREATE TRIGGER trg_disputes_updated_at
  BEFORE UPDATE ON public.disputes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- 6. PAYMENTS & FINANCE FOUNDATION (Provider-Abstracted, Non-Live)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.payout_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  solver_id UUID NOT NULL UNIQUE REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  account_holder_name TEXT NOT NULL,
  bank_name TEXT,
  account_last4 TEXT,
  ifsc_code TEXT,
  upi_id TEXT,
  kyc_status TEXT NOT NULL DEFAULT 'Not Submitted'
    CHECK (kyc_status IN ('Not Submitted', 'Pending Review', 'Verified', 'Rejected')),
  provider TEXT NOT NULL DEFAULT 'sandbox'
    CHECK (provider IN ('sandbox', 'razorpay_route', 'cashfree_easysplit')),
  provider_linked_account_id TEXT,
  verification_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_payout_accounts_updated_at
  BEFORE UPDATE ON public.payout_accounts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.payment_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT NOT NULL UNIQUE,
  contract_id UUID NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  milestone_id UUID REFERENCES public.project_milestones(id) ON DELETE SET NULL,
  pitcher_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  gross_amount NUMERIC NOT NULL CHECK (gross_amount >= 0),
  platform_fee_amount NUMERIC NOT NULL DEFAULT 0,
  solver_net_amount NUMERIC NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR',
  provider TEXT NOT NULL DEFAULT 'sandbox'
    CHECK (provider IN ('sandbox', 'razorpay_route', 'cashfree_easysplit')),
  provider_order_id TEXT,
  status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'Processing', 'Completed', 'Failed', 'Reversed')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_payment_orders_updated_at
  BEFORE UPDATE ON public.payment_orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.financial_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.payment_orders(id) ON DELETE SET NULL,
  contract_id UUID NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  milestone_id UUID REFERENCES public.project_milestones(id) ON DELETE SET NULL,
  transaction_type TEXT NOT NULL
    CHECK (transaction_type IN ('Customer Collection', 'Platform Commission', 'Solver Settlement', 'Refund')),
  amount NUMERIC NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  provider TEXT NOT NULL DEFAULT 'sandbox',
  provider_tx_id TEXT,
  status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'Processing', 'Completed', 'Failed', 'Reversed')),
  reconciled_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.settlement_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  milestone_id UUID NOT NULL UNIQUE REFERENCES public.project_milestones(id) ON DELETE CASCADE,
  contract_id UUID NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  solver_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  gross_amount NUMERIC NOT NULL DEFAULT 0,
  commission_amount NUMERIC NOT NULL DEFAULT 0,
  net_payable NUMERIC NOT NULL DEFAULT 0,
  eligibility_status TEXT NOT NULL DEFAULT 'Locked'
    CHECK (eligibility_status IN ('Locked', 'Eligible', 'On Hold', 'Released')),
  payout_status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (payout_status IN ('Pending', 'Processing', 'Completed', 'Failed', 'Reversed')),
  provider_payout_id TEXT,
  settled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_settlement_records_updated_at
  BEFORE UPDATE ON public.settlement_records
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.invoices_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT NOT NULL UNIQUE,
  order_id UUID REFERENCES public.payment_orders(id) ON DELETE SET NULL,
  contract_id UUID NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  issued_to_user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  subtotal NUMERIC NOT NULL DEFAULT 0,
  platform_fee NUMERIC NOT NULL DEFAULT 0,
  tax_amount NUMERIC NOT NULL DEFAULT 0,
  total_amount NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Issued', 'Paid', 'Void')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.refund_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.payment_orders(id) ON DELETE CASCADE,
  contract_id UUID NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  requested_by UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL CHECK (amount > 0),
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'Approved', 'Processing', 'Completed', 'Rejected')),
  reviewed_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 7. TWO-SIDED REPUTATION ENGINE, AUDIT LOGS & CONTACT
-- ============================================================
CREATE TABLE IF NOT EXISTS public.reputation_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  reviewed_user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  reviewed_role TEXT NOT NULL CHECK (reviewed_role IN ('engineer', 'business')),
  overall_rating NUMERIC NOT NULL CHECK (overall_rating >= 1 AND overall_rating <= 5),
  dimensions JSONB NOT NULL DEFAULT '{}'::jsonb,
  review_text TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, reviewer_id)
);

CREATE INDEX IF NOT EXISTS idx_reputation_reviews_user ON public.reputation_reviews (reviewed_user_id);

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  previous_state JSONB,
  new_state JSONB,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created ON public.admin_audit_logs (created_at DESC);

CREATE TABLE IF NOT EXISTS public.contact_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  organization TEXT,
  role_interest TEXT NOT NULL DEFAULT 'Problem Pitcher',
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Reviewed', 'Resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
