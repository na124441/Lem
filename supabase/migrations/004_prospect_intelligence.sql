-- Admin-only Private Prospect Intelligence Tables
-- Protected strictly by public.is_survey_admin() RLS (inaccessible to public, engineers, and business users)

CREATE TABLE IF NOT EXISTS public.prospect_businesses (
  business_id TEXT PRIMARY KEY,
  business_name TEXT NOT NULL,
  category TEXT NOT NULL,
  subcategory TEXT,
  tier TEXT NOT NULL,
  city TEXT NOT NULL,
  locality TEXT NOT NULL,
  sector TEXT,
  address TEXT NOT NULL,
  latitude NUMERIC,
  longitude NUMERIC,
  website TEXT,
  public_business_contact TEXT,
  public_business_email TEXT,
  source_urls TEXT[] NOT NULL DEFAULT '{}',
  discovery_date DATE NOT NULL,
  operational_profile TEXT NOT NULL,
  digital_maturity_estimate TEXT,
  business_size_estimate TEXT,
  business_complexity_estimate TEXT,
  inferred_technical_problems TEXT[] NOT NULL DEFAULT '{}',
  confidence_distribution JSONB NOT NULL DEFAULT '{}'::jsonb,
  evidence_quality TEXT,
  estimated_problem_severity NUMERIC,
  estimated_economic_value NUMERIC,
  lem_suitability TEXT,
  registration_probability NUMERIC,
  paid_project_probability NUMERIC,
  prospect_priority_score NUMERIC,
  founder_field_score NUMERIC,
  recommended_discovery_questions TEXT[] NOT NULL DEFAULT '{}',
  counterevidence TEXT,
  research_status TEXT,
  last_verified_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_prospect_businesses_tier ON public.prospect_businesses (tier);
CREATE INDEX IF NOT EXISTS idx_prospect_businesses_founder_score ON public.prospect_businesses (founder_field_score DESC);
CREATE INDEX IF NOT EXISTS idx_prospect_businesses_priority_score ON public.prospect_businesses (prospect_priority_score DESC);

CREATE TABLE IF NOT EXISTS public.prospect_candidate_problems (
  candidate_problem_id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES public.prospect_businesses(business_id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  problem_class TEXT NOT NULL,
  problem_title TEXT NOT NULL,
  supporting_characteristics TEXT,
  observable_evidence TEXT,
  industry_evidence TEXT,
  estimated_frequency TEXT,
  estimated_severity NUMERIC,
  potential_impact NUMERIC,
  existing_solutions TEXT,
  alternative_explanations TEXT,
  disproving_evidence TEXT,
  p_problem_exists NUMERIC,
  p_painful NUMERIC,
  p_willing_to_pay NUMERIC,
  p_lem_feasible NUMERIC,
  p_discovery_conversation NUMERIC,
  distribution_weight NUMERIC,
  evidence_tier TEXT,
  proposed_engineering_solution TEXT,
  solution_complexity TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_prospect_problems_business ON public.prospect_candidate_problems (business_id);

-- Strict Admin-Only RLS: Only authenticated users with role = 'survey_admin' can read or write
ALTER TABLE public.prospect_businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prospect_candidate_problems ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Survey admins only access prospect_businesses"
  ON public.prospect_businesses FOR ALL TO authenticated
  USING (public.is_survey_admin())
  WITH CHECK (public.is_survey_admin());

CREATE POLICY "Survey admins only access prospect_candidate_problems"
  ON public.prospect_candidate_problems FOR ALL TO authenticated
  USING (public.is_survey_admin())
  WITH CHECK (public.is_survey_admin());
