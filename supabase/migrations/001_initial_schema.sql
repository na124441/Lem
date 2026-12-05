-- LEM (Local Enterprise Mapping) Normalized PostgreSQL Schema
-- Designed for Supabase PostgreSQL with Row Level Security (RLS)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Helper trigger function to maintain updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. Businesses
CREATE TABLE IF NOT EXISTS public.businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_code TEXT NOT NULL UNIQUE,
  business_name TEXT NOT NULL,
  industry TEXT NOT NULL,
  business_size TEXT NOT NULL CHECK (business_size IN ('Micro', 'Small', 'Medium', 'Large', 'Unknown')),
  address TEXT NOT NULL,
  locality TEXT NOT NULL,
  website TEXT,
  contact_number TEXT NOT NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_businesses_name_lower ON public.businesses (LOWER(business_name));
CREATE INDEX IF NOT EXISTS idx_businesses_locality ON public.businesses (locality);
CREATE INDEX IF NOT EXISTS idx_businesses_industry ON public.businesses (industry);
CREATE INDEX IF NOT EXISTS idx_businesses_contact_number ON public.businesses (contact_number);

CREATE TRIGGER trg_businesses_updated_at
  BEFORE UPDATE ON public.businesses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Contacts
CREATE TABLE IF NOT EXISTS public.contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  contact_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('Owner', 'Manager', 'Employee', 'Other')),
  designation TEXT,
  contact_number TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contacts_business_id ON public.contacts (business_id);

CREATE TRIGGER trg_contacts_updated_at
  BEFORE UPDATE ON public.contacts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Surveys
CREATE TABLE IF NOT EXISTS public.surveys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
  survey_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  survey_area TEXT,
  surveyor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT NOT NULL CHECK (status IN ('In Progress', 'Completed', 'Follow-up Required')),
  operations_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  technology_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  commercial_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_surveys_business_id ON public.surveys (business_id);
CREATE INDEX IF NOT EXISTS idx_surveys_surveyor_id ON public.surveys (surveyor_id);
CREATE INDEX IF NOT EXISTS idx_surveys_status ON public.surveys (status);
CREATE INDEX IF NOT EXISTS idx_surveys_survey_date ON public.surveys (survey_date DESC);

CREATE TRIGGER trg_surveys_updated_at
  BEFORE UPDATE ON public.surveys
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Problems
CREATE TABLE IF NOT EXISTS public.problems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  problem_code TEXT NOT NULL,
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  survey_id UUID NOT NULL REFERENCES public.surveys(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  current_workflow TEXT,
  existing_tools TEXT[] NOT NULL DEFAULT '{}',
  frequency TEXT NOT NULL CHECK (frequency IN ('Daily', 'Weekly', 'Monthly', 'Occasionally')),
  employees_affected INTEGER,
  time_consumed TEXT,
  error_frequency TEXT,
  impact TEXT,
  desired_outcome TEXT,
  existing_workaround TEXT,
  priority TEXT NOT NULL CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
  surveyor_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_problems_business_id ON public.problems (business_id);
CREATE INDEX IF NOT EXISTS idx_problems_survey_id ON public.problems (survey_id);
CREATE INDEX IF NOT EXISTS idx_problems_priority ON public.problems (priority);

CREATE TRIGGER trg_problems_updated_at
  BEFORE UPDATE ON public.problems
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. Problem Financials (explicitly distinguishes actual vs estimate vs unknown; never coerces unknown to 0)
CREATE TABLE IF NOT EXISTS public.problem_financials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  problem_id UUID NOT NULL UNIQUE REFERENCES public.problems(id) ON DELETE CASCADE,
  time_per_occurrence_mins NUMERIC,
  occurrences_count NUMERIC,
  occurrences_unit TEXT CHECK (occurrences_unit IN ('day', 'week', 'month')),
  employees_affected INTEGER,
  estimated_labor_cost NUMERIC,
  reported_loss NUMERIC,
  reported_loss_basis TEXT NOT NULL DEFAULT 'unknown' CHECK (reported_loss_basis IN ('actual', 'estimate', 'unknown')),
  estimated_loss NUMERIC,
  estimated_loss_basis TEXT NOT NULL DEFAULT 'unknown' CHECK (estimated_loss_basis IN ('actual', 'estimate', 'unknown')),
  previous_attempts TEXT,
  previous_spending NUMERIC,
  previous_spending_basis TEXT NOT NULL DEFAULT 'unknown' CHECK (previous_spending_basis IN ('actual', 'estimate', 'unknown')),
  proposed_budget NUMERIC,
  proposed_budget_basis TEXT NOT NULL DEFAULT 'unknown' CHECK (proposed_budget_basis IN ('actual', 'estimate', 'unknown')),
  preferred_engagement TEXT CHECK (preferred_engagement IN ('One-time project', 'Hourly technical assistance', 'Monthly maintenance', 'Ongoing development', 'Unknown')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_problem_financials_problem_id ON public.problem_financials (problem_id);

CREATE TRIGGER trg_problem_financials_updated_at
  BEFORE UPDATE ON public.problem_financials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. Opportunities
CREATE TABLE IF NOT EXISTS public.opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  problem_id UUID NOT NULL UNIQUE REFERENCES public.problems(id) ON DELETE CASCADE,
  proposed_solution TEXT,
  technical_domain TEXT,
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  complexity TEXT CHECK (complexity IN ('Low', 'Medium', 'High')),
  estimated_duration TEXT,
  hardware_requirements TEXT,
  external_dependencies TEXT,
  data_availability TEXT,
  integration_requirements TEXT,
  quality_requirements TEXT,
  testing_requirements TEXT,
  documentation_requirements TEXT,
  feasibility_status TEXT NOT NULL DEFAULT 'Not Evaluated' CHECK (feasibility_status IN ('Not Evaluated', 'Needs Research', 'Feasible', 'Infeasible')),
  is_promoted_gig BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_opportunities_problem_id ON public.opportunities (problem_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_domain ON public.opportunities (technical_domain);
CREATE INDEX IF NOT EXISTS idx_opportunities_feasibility ON public.opportunities (feasibility_status);

CREATE TRIGGER trg_opportunities_updated_at
  BEFORE UPDATE ON public.opportunities
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. Followups
CREATE TABLE IF NOT EXISTS public.followups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  survey_id UUID NOT NULL REFERENCES public.surveys(id) ON DELETE CASCADE,
  contact_person TEXT,
  followup_permission BOOLEAN NOT NULL DEFAULT FALSE,
  contact_preference TEXT,
  followup_status TEXT NOT NULL DEFAULT 'Not Required' CHECK (followup_status IN ('Not Required', 'Pending', 'Contacted', 'Interested', 'Proposal Sent', 'Closed')),
  next_followup_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_followups_business_id ON public.followups (business_id);
CREATE INDEX IF NOT EXISTS idx_followups_status ON public.followups (followup_status);

CREATE TRIGGER trg_followups_updated_at
  BEFORE UPDATE ON public.followups
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Row Level Security (RLS)
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.surveys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.problem_financials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.followups ENABLE ROW LEVEL SECURITY;

-- Policies: Authenticated surveyors can read and manage field research records
CREATE POLICY "Authenticated users can read businesses"
  ON public.businesses FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert businesses"
  ON public.businesses FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update businesses"
  ON public.businesses FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can read contacts"
  ON public.contacts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert contacts"
  ON public.contacts FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update contacts"
  ON public.contacts FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can read surveys"
  ON public.surveys FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert surveys"
  ON public.surveys FOR INSERT TO authenticated WITH CHECK (surveyor_id IS NULL OR surveyor_id = auth.uid());
CREATE POLICY "Authenticated users can update surveys"
  ON public.surveys FOR UPDATE TO authenticated USING (surveyor_id IS NULL OR surveyor_id = auth.uid());

CREATE POLICY "Authenticated users can read problems"
  ON public.problems FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert problems"
  ON public.problems FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update problems"
  ON public.problems FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can delete problems"
  ON public.problems FOR DELETE TO authenticated USING (true);

CREATE POLICY "Authenticated users can read problem_financials"
  ON public.problem_financials FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can upsert problem_financials"
  ON public.problem_financials FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can read opportunities"
  ON public.opportunities FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can upsert opportunities"
  ON public.opportunities FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can read followups"
  ON public.followups FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can upsert followups"
  ON public.followups FOR ALL TO authenticated USING (true) WITH CHECK (true);
