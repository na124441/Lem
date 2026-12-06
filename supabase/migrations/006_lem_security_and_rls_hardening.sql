-- LEM Security Hardening, RLS Policies & Privileged Backend RPCs (006)
-- Run after 005_lem_ecosystem_foundation.sql

-- ============================================================
-- 1. ROLE & PRIVILEGE ESCALATION PROTECTION
-- ============================================================
CREATE OR REPLACE FUNCTION public.prevent_user_profile_privilege_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow direct DB migrations / service role when auth.uid() IS NULL
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF NOT public.is_survey_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Unauthorized role change is forbidden.';
    END IF;
    IF NEW.account_status IS DISTINCT FROM OLD.account_status THEN
      RAISE EXCEPTION 'Unauthorized account_status change is forbidden.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_escalation ON public.user_profiles;
CREATE TRIGGER trg_prevent_profile_escalation
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_user_profile_privilege_escalation();

-- Tighten business_memberships INSERT so users cannot self-verify on existing businesses
DROP POLICY IF EXISTS "Business users can request membership" ON public.business_memberships;
CREATE POLICY "Business users can request pending membership"
  ON public.business_memberships FOR INSERT TO authenticated
  WITH CHECK (
    public.is_survey_admin()
    OR (
      user_id = public.current_profile_id()
      AND verification_status = 'Pending Verification'
    )
  );

-- Safe atomic registration for a new Pitcher Organization (cannot claim existing BTNA business)
CREATE OR REPLACE FUNCTION public.register_pitcher_organization(
  p_account_type TEXT,
  p_organization_name TEXT,
  p_designation TEXT,
  p_industry TEXT,
  p_business_size TEXT,
  p_address TEXT,
  p_locality TEXT,
  p_city TEXT,
  p_contact_number TEXT,
  p_website TEXT DEFAULT NULL,
  p_public_description TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile_id UUID;
  v_auth_uid UUID;
  v_biz_id UUID;
  v_code TEXT;
BEGIN
  v_auth_uid := auth.uid();
  v_profile_id := public.current_profile_id();
  IF v_auth_uid IS NULL OR v_profile_id IS NULL THEN
    RAISE EXCEPTION 'Authentication and profile required.';
  END IF;

  IF p_account_type NOT IN ('Individual', 'Business', 'Organization') THEN
    RAISE EXCEPTION 'Invalid account type.';
  END IF;

  INSERT INTO public.pitcher_profiles (
    user_id, account_type, organization_name, designation,
    industry, city, locality, website, bio, verification_status
  ) VALUES (
    v_profile_id, p_account_type, NULLIF(TRIM(p_organization_name), ''),
    NULLIF(TRIM(p_designation), ''), p_industry, COALESCE(NULLIF(TRIM(p_city), ''), 'Greater Noida'),
    NULLIF(TRIM(p_locality), ''), NULLIF(TRIM(p_website), ''),
    NULLIF(TRIM(p_public_description), ''), 'Pending Verification'
  )
  ON CONFLICT (user_id) DO UPDATE SET
    account_type = EXCLUDED.account_type,
    organization_name = COALESCE(EXCLUDED.organization_name, public.pitcher_profiles.organization_name),
    designation = COALESCE(EXCLUDED.designation, public.pitcher_profiles.designation),
    industry = COALESCE(EXCLUDED.industry, public.pitcher_profiles.industry),
    city = COALESCE(EXCLUDED.city, public.pitcher_profiles.city),
    locality = COALESCE(EXCLUDED.locality, public.pitcher_profiles.locality),
    website = COALESCE(EXCLUDED.website, public.pitcher_profiles.website),
    bio = COALESCE(EXCLUDED.bio, public.pitcher_profiles.bio);

  v_code := 'ORG-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', '') FROM 1 FOR 6));

  INSERT INTO public.businesses (
    business_code, business_name, industry, business_size,
    address, locality, city, website, contact_number,
    public_description, verification_status, created_by
  ) VALUES (
    v_code,
    COALESCE(NULLIF(TRIM(p_organization_name), ''), 'Independent Problem Pitcher'),
    COALESCE(NULLIF(TRIM(p_industry), ''), 'Other'),
    COALESCE(NULLIF(TRIM(p_business_size), ''), 'Small'),
    COALESCE(NULLIF(TRIM(p_address), ''), 'Not specified'),
    COALESCE(NULLIF(TRIM(p_locality), ''), 'Knowledge Park 2 (KP2)'),
    COALESCE(NULLIF(TRIM(p_city), ''), 'Greater Noida'),
    NULLIF(TRIM(p_website), ''),
    COALESCE(NULLIF(TRIM(p_contact_number), ''), 'Not provided'),
    NULLIF(TRIM(p_public_description), ''),
    'Pending Verification',
    v_auth_uid
  )
  RETURNING id INTO v_biz_id;

  -- Membership is active for their own newly-created org, while business_verification_status stays Pending Verification
  INSERT INTO public.business_memberships (
    user_id, business_id, membership_role, verification_status, verification_notes
  ) VALUES (
    v_profile_id, v_biz_id, 'Owner', 'Verified', 'Creator of self-registered pitcher organization'
  );

  RETURN jsonb_build_object('business_id', v_biz_id, 'business_code', v_code);
END;
$$;

-- Tighten marketplace_gigs so only admins (or admin RPCs) can create/publish public gigs
DROP POLICY IF EXISTS "Admins and verified business owners create gigs" ON public.marketplace_gigs;
DROP POLICY IF EXISTS "Admins and verified business owners update gigs" ON public.marketplace_gigs;

CREATE POLICY "Survey admins create marketplace gigs"
  ON public.marketplace_gigs FOR INSERT TO authenticated
  WITH CHECK (public.is_survey_admin());

CREATE POLICY "Survey admins update marketplace gigs"
  ON public.marketplace_gigs FOR UPDATE TO authenticated
  USING (public.is_survey_admin())
  WITH CHECK (public.is_survey_admin());

-- Helper: Check if solver satisfies required SkillGate certification for a gig
CREATE OR REPLACE FUNCTION public.solver_meets_gig_certification(
  p_solver_id UUID,
  p_required_category TEXT,
  p_required_level TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_required_category IS NULL OR TRIM(p_required_category) = '' THEN TRUE
    ELSE EXISTS (
      SELECT 1
      FROM public.solver_certifications sc
      WHERE sc.solver_id = p_solver_id
        AND LOWER(sc.category_name) = LOWER(TRIM(p_required_category))
        AND sc.status = 'Active'
        AND sc.expires_at > NOW()
        AND (
          p_required_level IS NULL
          OR p_required_level = 'LEM Verified'
          OR (p_required_level = 'LEM Advanced' AND sc.level IN ('LEM Advanced', 'LEM Expert'))
          OR (p_required_level = 'LEM Expert' AND sc.level = 'LEM Expert')
        )
    )
  END;
$$;

-- Tighten gig_applications RLS to enforce role, SkillGate eligibility, and prevent self-acceptance
DROP POLICY IF EXISTS "Engineers submit own applications" ON public.gig_applications;
DROP POLICY IF EXISTS "Engineers update own or business updates status" ON public.gig_applications;

CREATE POLICY "Qualified engineers submit own applications"
  ON public.gig_applications FOR INSERT TO authenticated
  WITH CHECK (
    engineer_id = public.current_profile_id()
    AND public.current_user_role() = 'engineer'
    AND status IN ('Draft', 'Submitted')
    AND EXISTS (
      SELECT 1
      FROM public.marketplace_gigs g
      WHERE g.id = gig_id
        AND g.publication_status IN ('Published', 'Application Received')
        AND public.solver_meets_gig_certification(
          public.current_profile_id(),
          g.required_certification_category,
          g.required_certification_level
        )
    )
  );

CREATE POLICY "Engineers edit/withdraw own or business/admin reviews applications"
  ON public.gig_applications FOR UPDATE TO authenticated
  USING (
    engineer_id = public.current_profile_id()
    OR public.is_survey_admin()
    OR EXISTS (
      SELECT 1 FROM public.marketplace_gigs g
      WHERE g.id = gig_id AND public.is_verified_business_member(g.business_id)
    )
  )
  WITH CHECK (
    public.is_survey_admin()
    OR (
      engineer_id = public.current_profile_id()
      AND status IN ('Draft', 'Submitted', 'Withdrawn')
    )
    OR (
      EXISTS (
        SELECT 1 FROM public.marketplace_gigs g
        WHERE g.id = gig_id AND public.is_verified_business_member(g.business_id)
      )
      AND status IN ('Under Review', 'Shortlisted', 'Accepted', 'Rejected')
    )
  );

-- Tighten reviews INSERT so only legitimate completed-project participants can review
DROP POLICY IF EXISTS "Project participants write reviews" ON public.reviews;
CREATE POLICY "Completed project participants write reviews"
  ON public.reviews FOR INSERT TO authenticated
  WITH CHECK (
    reviewer_id = public.current_profile_id()
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_id
        AND p.project_status = 'Completed'
        AND (
          (p.engineer_id = public.current_profile_id() AND reviewed_user_id <> p.engineer_id)
          OR (public.is_verified_business_member(p.business_id) AND reviewed_user_id = p.engineer_id)
        )
    )
  );

-- ============================================================
-- 2. ENABLE RLS ON ALL NEW TABLES
-- ============================================================
ALTER TABLE public.pitcher_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.solver_portfolios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.problem_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.problem_clarifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gig_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skillgate_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skillgate_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skillgate_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skillgate_question_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skillgate_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.solver_certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payout_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlement_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refund_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reputation_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_inquiries ENABLE ROW LEVEL SECURITY;

-- pitcher_profiles
CREATE POLICY "Pitchers read own or admins read all pitcher profiles"
  ON public.pitcher_profiles FOR SELECT TO authenticated
  USING (user_id = public.current_profile_id() OR public.is_survey_admin());
CREATE POLICY "Pitchers upsert own profile without self-verifying"
  ON public.pitcher_profiles FOR INSERT TO authenticated
  WITH CHECK (
    public.is_survey_admin()
    OR (user_id = public.current_profile_id() AND verification_status IN ('Unverified', 'Pending Verification'))
  );
CREATE POLICY "Pitchers update own profile or admins verify"
  ON public.pitcher_profiles FOR UPDATE TO authenticated
  USING (user_id = public.current_profile_id() OR public.is_survey_admin())
  WITH CHECK (
    public.is_survey_admin()
    OR (user_id = public.current_profile_id() AND verification_status IN ('Unverified', 'Pending Verification'))
  );

-- solver_portfolios
CREATE POLICY "Public reads solver portfolios"
  ON public.solver_portfolios FOR SELECT USING (true);
CREATE POLICY "Solvers manage own portfolios"
  ON public.solver_portfolios FOR ALL TO authenticated
  USING (solver_id = public.current_profile_id() OR public.is_survey_admin())
  WITH CHECK (solver_id = public.current_profile_id() OR public.is_survey_admin());

-- problem_submissions
CREATE POLICY "Pitchers read own submissions; admins read all"
  ON public.problem_submissions FOR SELECT TO authenticated
  USING (pitcher_id = public.current_profile_id() OR public.is_survey_admin());
CREATE POLICY "Pitchers create own submissions; admins create sanitized"
  ON public.problem_submissions FOR INSERT TO authenticated
  WITH CHECK (
    public.is_survey_admin()
    OR (
      pitcher_id = public.current_profile_id()
      AND origin_type = 'direct_pitcher'
      AND source_btna_problem_id IS NULL
      AND status IN ('Draft', 'Submitted')
    )
  );
CREATE POLICY "Pitchers edit own draft/clarification; admins manage all"
  ON public.problem_submissions FOR UPDATE TO authenticated
  USING (pitcher_id = public.current_profile_id() OR public.is_survey_admin())
  WITH CHECK (
    public.is_survey_admin()
    OR (
      pitcher_id = public.current_profile_id()
      AND status IN ('Draft', 'Submitted', 'Clarification Required')
    )
  );

-- problem_clarifications
CREATE POLICY "Pitchers and admins view clarifications"
  ON public.problem_clarifications FOR SELECT TO authenticated
  USING (
    public.is_survey_admin()
    OR EXISTS (
      SELECT 1 FROM public.problem_submissions ps
      WHERE ps.id = submission_id AND ps.pitcher_id = public.current_profile_id()
    )
  );
CREATE POLICY "Admins create clarifications"
  ON public.problem_clarifications FOR INSERT TO authenticated
  WITH CHECK (public.is_survey_admin());
CREATE POLICY "Pitchers answer clarifications on own problems; admins manage all"
  ON public.problem_clarifications FOR UPDATE TO authenticated
  USING (
    public.is_survey_admin()
    OR EXISTS (
      SELECT 1 FROM public.problem_submissions ps
      WHERE ps.id = submission_id AND ps.pitcher_id = public.current_profile_id()
    )
  );

-- gig_drafts
CREATE POLICY "Pitchers read drafts for own submissions; admins read all"
  ON public.gig_drafts FOR SELECT TO authenticated
  USING (
    public.is_survey_admin()
    OR EXISTS (
      SELECT 1 FROM public.problem_submissions ps
      WHERE ps.id = submission_id AND ps.pitcher_id = public.current_profile_id()
    )
  );
CREATE POLICY "Admins create and update gig drafts"
  ON public.gig_drafts FOR INSERT TO authenticated
  WITH CHECK (public.is_survey_admin());
CREATE POLICY "Admins update gig drafts"
  ON public.gig_drafts FOR UPDATE TO authenticated
  USING (public.is_survey_admin())
  WITH CHECK (public.is_survey_admin());

-- skillgate tables
CREATE POLICY "Public reads skillgate categories and assessments"
  ON public.skillgate_categories FOR SELECT USING (true);
CREATE POLICY "Admins manage skillgate categories"
  ON public.skillgate_categories FOR ALL TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

CREATE POLICY "Public reads active skillgate assessments"
  ON public.skillgate_assessments FOR SELECT USING (is_active = TRUE OR public.is_survey_admin());
CREATE POLICY "Admins manage skillgate assessments"
  ON public.skillgate_assessments FOR ALL TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

CREATE POLICY "Authenticated users read skillgate questions"
  ON public.skillgate_questions FOR SELECT TO authenticated
  USING (is_active = TRUE OR public.is_survey_admin());
CREATE POLICY "Admins manage skillgate questions"
  ON public.skillgate_questions FOR ALL TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

-- Answer keys strictly admin-only
CREATE POLICY "Admins only access skillgate question keys"
  ON public.skillgate_question_keys FOR ALL TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

CREATE POLICY "Solvers read own attempts; admins read all"
  ON public.skillgate_attempts FOR SELECT TO authenticated
  USING (solver_id = public.current_profile_id() OR public.is_survey_admin());
CREATE POLICY "Admins manage attempts directly"
  ON public.skillgate_attempts FOR ALL TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

CREATE POLICY "Public reads active solver certifications"
  ON public.solver_certifications FOR SELECT USING (true);
CREATE POLICY "Admins only issue or revoke certifications"
  ON public.solver_certifications FOR ALL TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

-- contracts, deliverables, project_tasks, disputes
CREATE POLICY "Contract parties and admins view contracts"
  ON public.contracts FOR SELECT TO authenticated
  USING (
    solver_id = public.current_profile_id()
    OR pitcher_id = public.current_profile_id()
    OR public.is_verified_business_member(business_id)
    OR public.is_survey_admin()
  );
CREATE POLICY "Parties and admins update contract approvals"
  ON public.contracts FOR UPDATE TO authenticated
  USING (
    solver_id = public.current_profile_id()
    OR pitcher_id = public.current_profile_id()
    OR public.is_verified_business_member(business_id)
    OR public.is_survey_admin()
  );
CREATE POLICY "Admins or project creator insert contracts"
  ON public.contracts FOR INSERT TO authenticated
  WITH CHECK (
    public.is_survey_admin()
    OR pitcher_id = public.current_profile_id()
    OR public.is_verified_business_member(business_id)
  );

CREATE POLICY "Project participants and admins manage deliverables"
  ON public.deliverables FOR ALL TO authenticated
  USING (
    public.is_survey_admin()
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_id
        AND (p.engineer_id = public.current_profile_id() OR public.is_verified_business_member(p.business_id))
    )
  )
  WITH CHECK (
    public.is_survey_admin()
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_id
        AND (p.engineer_id = public.current_profile_id() OR public.is_verified_business_member(p.business_id))
    )
  );

CREATE POLICY "Project participants manage tasks"
  ON public.project_tasks FOR ALL TO authenticated
  USING (
    public.is_survey_admin()
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_id
        AND (p.engineer_id = public.current_profile_id() OR public.is_verified_business_member(p.business_id))
    )
  );

CREATE POLICY "Project participants and admins access disputes"
  ON public.disputes FOR SELECT TO authenticated
  USING (
    public.is_survey_admin()
    OR raised_by = public.current_profile_id()
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_id
        AND (p.engineer_id = public.current_profile_id() OR public.is_verified_business_member(p.business_id))
    )
  );
CREATE POLICY "Project participants raise disputes"
  ON public.disputes FOR INSERT TO authenticated
  WITH CHECK (
    raised_by = public.current_profile_id()
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_id
        AND (p.engineer_id = public.current_profile_id() OR public.is_verified_business_member(p.business_id))
    )
  );
CREATE POLICY "Admins resolve disputes"
  ON public.disputes FOR UPDATE TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

-- finance tables
CREATE POLICY "Solvers manage own payout account; admins manage all"
  ON public.payout_accounts FOR ALL TO authenticated
  USING (solver_id = public.current_profile_id() OR public.is_survey_admin())
  WITH CHECK (
    public.is_survey_admin()
    OR (solver_id = public.current_profile_id() AND kyc_status IN ('Not Submitted', 'Pending Review'))
  );

CREATE POLICY "Contract parties read payment orders; admins manage all"
  ON public.payment_orders FOR SELECT TO authenticated
  USING (
    public.is_survey_admin()
    OR pitcher_id = public.current_profile_id()
    OR EXISTS (
      SELECT 1 FROM public.contracts c
      WHERE c.id = contract_id AND c.solver_id = public.current_profile_id()
    )
  );
CREATE POLICY "Admins manage payment orders"
  ON public.payment_orders FOR ALL TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

CREATE POLICY "Contract parties read transactions; admins manage all"
  ON public.financial_transactions FOR SELECT TO authenticated
  USING (
    public.is_survey_admin()
    OR EXISTS (
      SELECT 1 FROM public.contracts c
      WHERE c.id = contract_id
        AND (c.solver_id = public.current_profile_id() OR c.pitcher_id = public.current_profile_id())
    )
  );
CREATE POLICY "Admins manage transactions"
  ON public.financial_transactions FOR ALL TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

CREATE POLICY "Solvers and pitchers read own settlements; admins manage all"
  ON public.settlement_records FOR SELECT TO authenticated
  USING (
    public.is_survey_admin()
    OR solver_id = public.current_profile_id()
    OR EXISTS (
      SELECT 1 FROM public.contracts c
      WHERE c.id = contract_id AND c.pitcher_id = public.current_profile_id()
    )
  );
CREATE POLICY "Admins manage settlements"
  ON public.settlement_records FOR ALL TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

CREATE POLICY "Users read own invoices; admins manage all"
  ON public.invoices_ledger FOR SELECT TO authenticated
  USING (issued_to_user_id = public.current_profile_id() OR public.is_survey_admin());
CREATE POLICY "Admins manage invoices"
  ON public.invoices_ledger FOR ALL TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

CREATE POLICY "Contract parties request refunds; admins manage"
  ON public.refund_requests FOR SELECT TO authenticated
  USING (requested_by = public.current_profile_id() OR public.is_survey_admin());
CREATE POLICY "Pitchers request refunds on own orders"
  ON public.refund_requests FOR INSERT TO authenticated
  WITH CHECK (
    requested_by = public.current_profile_id()
    AND status = 'Pending'
    AND EXISTS (
      SELECT 1 FROM public.payment_orders po
      WHERE po.id = order_id AND po.pitcher_id = public.current_profile_id()
    )
  );
CREATE POLICY "Admins review refunds"
  ON public.refund_requests FOR UPDATE TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

-- reputation_reviews
CREATE POLICY "Public reads reputation reviews"
  ON public.reputation_reviews FOR SELECT USING (true);
CREATE POLICY "Completed project participants write reputation reviews"
  ON public.reputation_reviews FOR INSERT TO authenticated
  WITH CHECK (
    reviewer_id = public.current_profile_id()
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_id
        AND p.project_status = 'Completed'
        AND (
          (p.engineer_id = public.current_profile_id() AND reviewed_role = 'business')
          OR (public.is_verified_business_member(p.business_id) AND reviewed_role = 'engineer' AND reviewed_user_id = p.engineer_id)
        )
    )
  );

-- admin_audit_logs
CREATE POLICY "Survey admins only access admin audit logs"
  ON public.admin_audit_logs FOR ALL TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

-- contact_inquiries
CREATE POLICY "Anyone can submit contact inquiry"
  ON public.contact_inquiries FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins manage contact inquiries"
  ON public.contact_inquiries FOR SELECT TO authenticated
  USING (public.is_survey_admin());
CREATE POLICY "Admins update contact inquiries"
  ON public.contact_inquiries FOR UPDATE TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

-- ============================================================
-- 3. PRIVILEGED BACKEND RPCs (Sanitization, SkillGate, PIE, ContractFlow)
-- ============================================================

-- A. Sanitized BTNA Problem -> Problem Submission Bridge (Admin only)
CREATE OR REPLACE FUNCTION public.promote_btna_problem_to_submission(
  p_problem_id UUID,
  p_sanitized_title TEXT,
  p_sanitized_context TEXT,
  p_sanitized_difficulty TEXT,
  p_disclosure_confirmed BOOLEAN,
  p_confidentiality_level TEXT DEFAULT 'Anonymized',
  p_notes TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private_research
AS $$
DECLARE
  v_admin_profile_id UUID;
  v_prob RECORD;
  v_fin RECORD;
  v_sub_id UUID;
  v_sub_code TEXT;
BEGIN
  IF NOT public.is_survey_admin() THEN
    RAISE EXCEPTION 'Only LEM administrators can promote private BTNA problems.';
  END IF;

  IF NOT p_disclosure_confirmed THEN
    RAISE EXCEPTION 'Disclosure permission confirmation is mandatory before sanitizing BTNA data.';
  END IF;

  v_admin_profile_id := public.current_profile_id();

  SELECT p.* INTO v_prob FROM public.problems p WHERE p.id = p_problem_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'BTNA problem not found.';
  END IF;

  SELECT pf.* INTO v_fin FROM public.problem_financials pf WHERE pf.problem_id = p_problem_id;

  v_sub_code := 'SUB-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', '') FROM 1 FOR 6));

  INSERT INTO public.problem_submissions (
    submission_code, pitcher_id, business_id, source_btna_problem_id, origin_type,
    title, business_context, current_workflow, existing_tools, main_difficulty,
    desired_outcome, operational_impact, budget_min, budget_max,
    confidentiality_level, status, validated_by, validated_at
  ) VALUES (
    v_sub_code,
    v_admin_profile_id,
    v_prob.business_id,
    v_prob.id,
    'sanitized_btna',
    TRIM(p_sanitized_title),
    TRIM(p_sanitized_context),
    v_prob.current_workflow,
    v_prob.existing_tools,
    TRIM(p_sanitized_difficulty),
    v_prob.desired_outcome,
    v_prob.impact,
    v_fin.proposed_budget,
    v_fin.proposed_budget,
    p_confidentiality_level,
    'Validated',
    v_admin_profile_id,
    NOW()
  )
  RETURNING id INTO v_sub_id;

  INSERT INTO private_research.sanitization_records (
    source_btna_problem_id, source_business_id, target_submission_id,
    disclosure_consent_verified, redacted_fields, sanitized_by, sanitization_notes
  ) VALUES (
    v_prob.id, v_prob.business_id, v_sub_id,
    TRUE, ARRAY['contact_number', 'surveyor_notes', 'internal_financials'],
    auth.uid(), p_notes
  );

  INSERT INTO public.admin_audit_logs (
    actor_id, action, entity_type, entity_id, notes
  ) VALUES (
    v_admin_profile_id, 'SANITIZE_BTNA_TO_SUBMISSION', 'problem_submission', v_sub_id::TEXT,
    'Promoted sanitized BTNA problem ' || v_prob.problem_code
  );

  RETURN v_sub_id;
END;
$$;

-- B. Approve & Publish Gig Draft (requires Admin + Pitcher approval for direct submissions)
CREATE OR REPLACE FUNCTION public.approve_and_publish_gig_draft(
  p_draft_id UUID,
  p_allow_btna_verified_override BOOLEAN DEFAULT FALSE
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID;
  v_draft RECORD;
  v_sub RECORD;
  v_biz RECORD;
  v_gig_id UUID;
  v_display_name TEXT;
BEGIN
  IF NOT public.is_survey_admin() THEN
    RAISE EXCEPTION 'Only LEM administrators can publish gigs.';
  END IF;

  v_admin_id := public.current_profile_id();

  SELECT * INTO v_draft FROM public.gig_drafts WHERE id = p_draft_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Gig draft not found.';
  END IF;

  SELECT * INTO v_sub FROM public.problem_submissions WHERE id = v_draft.submission_id;

  IF NOT v_draft.pitcher_approved AND NOT (v_sub.origin_type = 'sanitized_btna' AND p_allow_btna_verified_override) THEN
    RAISE EXCEPTION 'Problem Pitcher scope approval is required before public publication.';
  END IF;

  IF v_sub.business_id IS NOT NULL THEN
    SELECT * INTO v_biz FROM public.businesses WHERE id = v_sub.business_id;
  ELSE
    -- Create a dedicated sanitized pitcher organization record rather than linking an unrelated BTNA business
    INSERT INTO public.businesses (
      business_code, business_name, industry, business_size,
      address, locality, city, contact_number, verification_status, created_by
    )
    SELECT
      'PTR-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', '') FROM 1 FOR 6)),
      COALESCE(pp.organization_name, up.display_name || ' (Pitcher)'),
      COALESCE(pp.industry, 'Professional Services'),
      'Small',
      'On-record with LEM',
      COALESCE(pp.locality, 'Knowledge Park 2 (KP2)'),
      COALESCE(pp.city, 'Greater Noida'),
      'Managed via LEM',
      COALESCE(pp.verification_status, 'Pending Verification'),
      up.auth_user_id
    FROM public.user_profiles up
    LEFT JOIN public.pitcher_profiles pp ON pp.user_id = up.id
    WHERE up.id = v_sub.pitcher_id
    RETURNING * INTO v_biz;

    UPDATE public.problem_submissions SET business_id = v_biz.id WHERE id = v_sub.id;

    INSERT INTO public.business_memberships (
      user_id, business_id, membership_role, verification_status, verification_notes
    ) VALUES (
      v_sub.pitcher_id, v_biz.id, 'Owner', 'Verified', 'Auto-created pitcher organization for submission'
    ) ON CONFLICT (user_id, business_id) DO NOTHING;
  END IF;

  v_display_name := CASE
    WHEN v_draft.confidentiality_level = 'Anonymized' THEN
      COALESCE(v_biz.industry, 'Local Enterprise') || ' Partner (' || COALESCE(v_biz.locality, 'NCR') || ')'
    WHEN v_draft.confidentiality_level = 'Restricted' THEN
      'Verified LEM Client (Confidential)'
    ELSE
      COALESCE(v_biz.business_name, 'LEM Verified Client')
  END;

  UPDATE public.gig_drafts
  SET admin_approved = TRUE, admin_approved_at = NOW()
  WHERE id = p_draft_id;

  INSERT INTO public.marketplace_gigs (
    source_problem_id, source_submission_id, source_draft_id, business_id,
    published_title, published_description, overview, problem_statement,
    current_workflow_summary, desired_outcome,
    approved_requirements, objectives, functional_requirements, non_functional_requirements,
    acceptance_criteria, dependencies,
    technical_domain, engineering_disciplines, required_skills,
    required_certification_category, required_certification_level,
    complexity, budget_min, budget_max, budget_type, estimated_duration,
    work_mode, city, locality, business_display_name, business_industry,
    business_verification_status, confidentiality_level, application_deadline,
    publication_status, published_at, created_by
  ) VALUES (
    v_sub.source_btna_problem_id,
    v_sub.id,
    v_draft.id,
    v_biz.id,
    v_draft.title,
    v_draft.problem_statement,
    v_draft.overview,
    v_draft.problem_statement,
    v_sub.current_workflow,
    v_sub.desired_outcome,
    jsonb_build_object(
      'deliverables', v_draft.deliverables::TEXT,
      'known_constraints', v_draft.constraints::TEXT
    ),
    v_draft.objectives,
    v_draft.functional_requirements,
    v_draft.non_functional_requirements,
    v_draft.acceptance_criteria,
    v_draft.dependencies,
    COALESCE(v_draft.engineering_disciplines[1], 'Software Engineering'),
    v_draft.engineering_disciplines,
    v_draft.required_skills,
    v_draft.required_certification_category,
    v_draft.required_certification_level,
    v_draft.complexity,
    v_draft.budget_min,
    v_draft.budget_max,
    CASE WHEN v_draft.budget_min IS NOT NULL OR v_draft.budget_max IS NOT NULL THEN 'Approved Range' ELSE 'To be discussed' END,
    v_draft.timeline,
    'Hybrid',
    COALESCE(v_biz.city, 'Greater Noida'),
    COALESCE(v_biz.locality, 'Knowledge Park 2 (KP2)'),
    v_display_name,
    COALESCE(v_biz.industry, 'Professional Services'),
    COALESCE(v_biz.verification_status, 'Pending Verification'),
    v_draft.confidentiality_level,
    v_draft.application_deadline,
    'Published',
    NOW(),
    v_admin_id
  )
  RETURNING id INTO v_gig_id;

  UPDATE public.gig_drafts SET published_gig_id = v_gig_id WHERE id = p_draft_id;
  UPDATE public.problem_submissions SET status = 'Published' WHERE id = v_sub.id;

  INSERT INTO public.publication_audit_logs (
    gig_id, problem_id, actor_id, action, new_status, notes
  ) VALUES (
    v_gig_id, v_sub.source_btna_problem_id, v_admin_id, 'PUBLISHED_FROM_PIE_DRAFT', 'Published',
    'Published gig draft ' || v_draft.title
  );

  INSERT INTO public.admin_audit_logs (
    actor_id, action, entity_type, entity_id, notes
  ) VALUES (
    v_admin_id, 'PUBLISH_GIG_DRAFT', 'marketplace_gig', v_gig_id::TEXT,
    'Published "' || v_draft.title || '" from PIE draft'
  );

  RETURN v_gig_id;
END;
$$;

-- C. SkillGate Start Attempt RPC (draws randomized questions without exposing keys)
CREATE OR REPLACE FUNCTION public.start_skillgate_attempt(p_assessment_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_solver_id UUID;
  v_assess RECORD;
  v_last_attempt RECORD;
  v_q_ids UUID[];
  v_attempt RECORD;
  v_questions JSONB;
BEGIN
  v_solver_id := public.current_profile_id();
  IF v_solver_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_assess FROM public.skillgate_assessments WHERE id = p_assessment_id AND is_active = TRUE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'SkillGate assessment not found or inactive.';
  END IF;

  -- Resume active attempt if still within timer
  SELECT * INTO v_attempt
  FROM public.skillgate_attempts
  WHERE assessment_id = p_assessment_id AND solver_id = v_solver_id AND status = 'In Progress'
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    IF NOW() > v_attempt.expires_at THEN
      UPDATE public.skillgate_attempts SET status = 'Expired' WHERE id = v_attempt.id;
    ELSE
      SELECT jsonb_agg(jsonb_build_object(
        'id', q.id, 'section', q.section, 'prompt', q.prompt,
        'question_type', q.question_type, 'options', q.options, 'difficulty', q.difficulty
      )) INTO v_questions
      FROM public.skillgate_questions q
      WHERE q.id = ANY(v_attempt.question_ids);

      RETURN jsonb_build_object('attempt', to_jsonb(v_attempt), 'questions', COALESCE(v_questions, '[]'::jsonb));
    END IF;
  END IF;

  -- Check retake cooldown after failed attempt
  SELECT * INTO v_last_attempt
  FROM public.skillgate_attempts
  WHERE assessment_id = p_assessment_id AND solver_id = v_solver_id AND status = 'Failed'
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND AND NOW() < v_last_attempt.created_at + (v_assess.retake_cooldown_hours || ' hours')::INTERVAL THEN
    RAISE EXCEPTION 'Retake cooldown active. Please try again after % hours from your previous attempt.', v_assess.retake_cooldown_hours;
  END IF;

  SELECT ARRAY(
    SELECT id FROM public.skillgate_questions
    WHERE assessment_id = p_assessment_id AND is_active = TRUE
    ORDER BY random()
    LIMIT v_assess.question_count
  ) INTO v_q_ids;

  INSERT INTO public.skillgate_attempts (
    assessment_id, solver_id, expires_at, question_ids, status
  ) VALUES (
    p_assessment_id,
    v_solver_id,
    NOW() + (v_assess.duration_minutes || ' minutes')::INTERVAL,
    COALESCE(v_q_ids, '{}'),
    'In Progress'
  )
  RETURNING * INTO v_attempt;

  SELECT jsonb_agg(jsonb_build_object(
    'id', q.id, 'section', q.section, 'prompt', q.prompt,
    'question_type', q.question_type, 'options', q.options, 'difficulty', q.difficulty
  )) INTO v_questions
  FROM public.skillgate_questions q
  WHERE q.id = ANY(v_attempt.question_ids);

  RETURN jsonb_build_object('attempt', to_jsonb(v_attempt), 'questions', COALESCE(v_questions, '[]'::jsonb));
END;
$$;

-- D. SkillGate Submit Attempt RPC (server-side grading using hidden keys)
CREATE OR REPLACE FUNCTION public.submit_skillgate_attempt(
  p_attempt_id UUID,
  p_answers JSONB,
  p_practical_repo_url TEXT DEFAULT NULL,
  p_practical_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_solver_id UUID;
  v_attempt RECORD;
  v_assess RECORD;
  v_total_q INTEGER := 0;
  v_correct_q INTEGER := 0;
  v_fund_total INTEGER := 0;
  v_fund_correct INTEGER := 0;
  v_prob_total INTEGER := 0;
  v_prob_correct INTEGER := 0;
  v_q RECORD;
  v_chosen INTEGER;
  v_knowledge_pct NUMERIC;
  v_fund_pct NUMERIC;
  v_prob_pct NUMERIC;
  v_next_status TEXT;
BEGIN
  v_solver_id := public.current_profile_id();
  SELECT * INTO v_attempt FROM public.skillgate_attempts WHERE id = p_attempt_id;
  IF NOT FOUND OR v_attempt.solver_id <> v_solver_id THEN
    RAISE EXCEPTION 'Attempt not found or unauthorized.';
  END IF;
  IF v_attempt.status <> 'In Progress' THEN
    RAISE EXCEPTION 'Attempt already submitted or closed.';
  END IF;

  IF NOW() > v_attempt.expires_at + INTERVAL '2 minutes' THEN
    UPDATE public.skillgate_attempts SET status = 'Expired' WHERE id = p_attempt_id;
    RAISE EXCEPTION 'Assessment time window expired.';
  END IF;

  SELECT * INTO v_assess FROM public.skillgate_assessments WHERE id = v_attempt.assessment_id;

  FOR v_q IN
    SELECT q.id, q.section, k.correct_option_index
    FROM public.skillgate_questions q
    JOIN public.skillgate_question_keys k ON k.question_id = q.id
    WHERE q.id = ANY(v_attempt.question_ids)
  LOOP
    v_total_q := v_total_q + 1;
    v_chosen := NULLIF(p_answers ->> v_q.id::TEXT, '')::INTEGER;

    IF v_q.section = 'fundamentals' THEN
      v_fund_total := v_fund_total + 1;
      IF v_chosen IS NOT NULL AND v_chosen = v_q.correct_option_index THEN
        v_fund_correct := v_fund_correct + 1;
        v_correct_q := v_correct_q + 1;
      END IF;
    ELSE
      v_prob_total := v_prob_total + 1;
      IF v_chosen IS NOT NULL AND v_chosen = v_q.correct_option_index THEN
        v_prob_correct := v_prob_correct + 1;
        v_correct_q := v_correct_q + 1;
      END IF;
    END IF;
  END LOOP;

  v_knowledge_pct := CASE WHEN v_total_q > 0 THEN ROUND((v_correct_q::NUMERIC / v_total_q) * 100, 1) ELSE 0 END;
  v_fund_pct := CASE WHEN v_fund_total > 0 THEN ROUND((v_fund_correct::NUMERIC / v_fund_total) * 100, 1) ELSE v_knowledge_pct END;
  v_prob_pct := CASE WHEN v_prob_total > 0 THEN ROUND((v_prob_correct::NUMERIC / v_prob_total) * 100, 1) ELSE v_knowledge_pct END;

  -- Always enter Needs Review when practical engineering task is part of SkillGate
  v_next_status := 'Needs Review';

  UPDATE public.skillgate_attempts
  SET
    answers = COALESCE(p_answers, '{}'::jsonb),
    submitted_at = NOW(),
    knowledge_score = v_knowledge_pct,
    fundamentals_score = v_fund_pct,
    problem_solving_score = v_prob_pct,
    practical_repo_url = NULLIF(TRIM(p_practical_repo_url), ''),
    practical_notes = NULLIF(TRIM(p_practical_notes), ''),
    status = v_next_status
  WHERE id = p_attempt_id;

  RETURN jsonb_build_object(
    'attempt_id', p_attempt_id,
    'knowledge_score', v_knowledge_pct,
    'status', v_next_status
  );
END;
$$;

-- E. SkillGate Admin Review & Certification Issuance RPC
CREATE OR REPLACE FUNCTION public.review_skillgate_attempt(
  p_attempt_id UUID,
  p_practical_score NUMERIC,
  p_code_quality_score NUMERIC,
  p_documentation_score NUMERIC,
  p_decision TEXT,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID;
  v_attempt RECORD;
  v_assess RECORD;
  v_cat RECORD;
  v_weighted NUMERIC;
  v_cert_id UUID;
  v_cert_code TEXT;
BEGIN
  IF NOT public.is_survey_admin() THEN
    RAISE EXCEPTION 'Only LEM administrators can review SkillGate submissions.';
  END IF;

  IF p_decision NOT IN ('Passed', 'Failed', 'Needs Review') THEN
    RAISE EXCEPTION 'Invalid SkillGate decision.';
  END IF;

  v_admin_id := public.current_profile_id();

  SELECT * INTO v_attempt FROM public.skillgate_attempts WHERE id = p_attempt_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Attempt not found.';
  END IF;

  SELECT * INTO v_assess FROM public.skillgate_assessments WHERE id = v_attempt.assessment_id;
  SELECT * INTO v_cat FROM public.skillgate_categories WHERE id = v_assess.category_id;

  -- Weighted score: 15% fundamentals + 25% problem_solving + 35% practical + 15% code_quality + 10% documentation
  v_weighted := ROUND(
    COALESCE(v_attempt.fundamentals_score, 0) * 0.15 +
    COALESCE(v_attempt.problem_solving_score, 0) * 0.25 +
    COALESCE(p_practical_score, 0) * 0.35 +
    COALESCE(p_code_quality_score, 0) * 0.15 +
    COALESCE(p_documentation_score, 0) * 0.10,
    1
  );

  UPDATE public.skillgate_attempts
  SET
    practical_score = p_practical_score,
    code_quality_score = p_code_quality_score,
    documentation_score = p_documentation_score,
    total_score = v_weighted,
    status = p_decision,
    reviewer_id = v_admin_id,
    reviewer_notes = p_notes,
    reviewed_at = NOW()
  WHERE id = p_attempt_id;

  IF p_decision = 'Passed' THEN
    v_cert_code := 'LEM-SG-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', '') FROM 1 FOR 8));
    INSERT INTO public.solver_certifications (
      solver_id, category_id, category_name, level, attempt_id,
      certificate_code, issued_by, expires_at, status
    ) VALUES (
      v_attempt.solver_id, v_cat.id, v_cat.name, v_assess.level,
      v_attempt.id, v_cert_code, v_admin_id,
      NOW() + (v_assess.validity_months || ' months')::INTERVAL, 'Active'
    )
    RETURNING id INTO v_cert_id;

    INSERT INTO public.notifications (user_id, type, title, body, link_url)
    VALUES (
      v_attempt.solver_id, 'skillgate_passed',
      'SkillGate Certification Issued: ' || v_cat.name,
      'You earned ' || v_assess.level || ' in ' || v_cat.name || ' (Score: ' || v_weighted || '%).',
      '/engineer/skillgate'
    );
  ELSE
    INSERT INTO public.notifications (user_id, type, title, body, link_url)
    VALUES (
      v_attempt.solver_id, 'skillgate_reviewed',
      'SkillGate Attempt Reviewed: ' || v_cat.name,
      'Status: ' || p_decision || '. ' || COALESCE(p_notes, ''),
      '/engineer/skillgate'
    );
  END IF;

  INSERT INTO public.admin_audit_logs (
    actor_id, action, entity_type, entity_id, notes
  ) VALUES (
    v_admin_id, 'REVIEW_SKILLGATE_ATTEMPT', 'skillgate_attempt', p_attempt_id::TEXT,
    'Decision: ' || p_decision || ' | Score: ' || v_weighted
  );

  RETURN jsonb_build_object('total_score', v_weighted, 'decision', p_decision, 'certification_id', v_cert_id);
END;
$$;

-- F. Deliverable QA Review & Settlement Eligibility Unlock RPC
CREATE OR REPLACE FUNCTION public.review_deliverable(
  p_deliverable_id UUID,
  p_decision TEXT,
  p_feedback TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile_id UUID;
  v_is_admin BOOLEAN;
  v_del RECORD;
  v_proj RECORD;
  v_next_status TEXT;
BEGIN
  v_profile_id := public.current_profile_id();
  v_is_admin := public.is_survey_admin();
  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_del FROM public.deliverables WHERE id = p_deliverable_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Deliverable not found.';
  END IF;

  SELECT * INTO v_proj FROM public.projects WHERE id = v_del.project_id;

  IF NOT v_is_admin AND NOT public.is_verified_business_member(v_proj.business_id) THEN
    RAISE EXCEPTION 'Only the Problem Pitcher or LEM Admin may review deliverables.';
  END IF;

  IF v_is_admin THEN
    UPDATE public.deliverables
    SET lem_qa_decision = p_decision, lem_qa_feedback = p_feedback, reviewed_by = v_profile_id, reviewed_at = NOW()
    WHERE id = p_deliverable_id;
  ELSE
    UPDATE public.deliverables
    SET pitcher_decision = p_decision, pitcher_feedback = p_feedback, reviewed_by = v_profile_id, reviewed_at = NOW()
    WHERE id = p_deliverable_id;
  END IF;

  SELECT * INTO v_del FROM public.deliverables WHERE id = p_deliverable_id;

  IF v_del.pitcher_decision = 'Rejected' OR v_del.lem_qa_decision = 'Rejected' THEN
    v_next_status := 'Rejected';
  ELSIF v_del.pitcher_decision = 'Revision Requested' OR v_del.lem_qa_decision = 'Revision Requested' THEN
    v_next_status := 'Revision Requested';
  ELSIF v_del.pitcher_decision = 'Approved' AND v_del.lem_qa_decision = 'Verified' THEN
    v_next_status := 'Final Acceptance';
  ELSIF v_del.pitcher_decision = 'Approved' OR v_del.lem_qa_decision = 'Verified' THEN
    v_next_status := 'Accepted';
  ELSE
    v_next_status := 'Under Review';
  END IF;

  UPDATE public.deliverables SET status = v_next_status WHERE id = p_deliverable_id;

  UPDATE public.project_milestones
  SET
    qa_status = CASE
      WHEN v_next_status = 'Final Acceptance' THEN 'Accepted'
      WHEN v_next_status = 'Accepted' THEN 'Under Review'
      WHEN v_next_status = 'Revision Requested' THEN 'Revision Requested'
      WHEN v_next_status = 'Rejected' THEN 'Rejected'
      ELSE 'Under Review'
    END,
    status = CASE
      WHEN v_next_status = 'Final Acceptance' THEN 'Approved'
      WHEN v_next_status = 'Revision Requested' THEN 'Revision Requested'
      ELSE status
    END
  WHERE id = v_del.milestone_id;

  -- Unlock settlement eligibility ONLY upon Final Acceptance
  IF v_next_status = 'Final Acceptance' THEN
    UPDATE public.settlement_records
    SET eligibility_status = 'Eligible'
    WHERE milestone_id = v_del.milestone_id AND eligibility_status = 'Locked';
  END IF;

  RETURN jsonb_build_object('deliverable_status', v_next_status);
END;
$$;

-- G. Pitcher Scope Approval RPC for PIE Gig Drafts
CREATE OR REPLACE FUNCTION public.submit_pitcher_draft_decision(
  p_draft_id UUID,
  p_approved BOOLEAN,
  p_feedback TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile_id UUID;
  v_draft RECORD;
  v_sub RECORD;
BEGIN
  v_profile_id := public.current_profile_id();
  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_draft FROM public.gig_drafts WHERE id = p_draft_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Gig draft not found.';
  END IF;

  SELECT * INTO v_sub FROM public.problem_submissions WHERE id = v_draft.submission_id;
  IF v_sub.pitcher_id <> v_profile_id AND NOT public.is_survey_admin() THEN
    RAISE EXCEPTION 'Only the submitting Problem Pitcher may approve this scope.';
  END IF;

  UPDATE public.gig_drafts
  SET
    pitcher_approved = p_approved,
    pitcher_approved_at = CASE WHEN p_approved THEN NOW() ELSE NULL END,
    pitcher_feedback = NULLIF(TRIM(p_feedback), '')
  WHERE id = p_draft_id;

  UPDATE public.problem_submissions
  SET status = CASE WHEN p_approved THEN 'Awaiting Approval' ELSE 'Clarification Required' END
  WHERE id = v_sub.id;

  RETURN jsonb_build_object('draft_id', p_draft_id, 'pitcher_approved', p_approved);
END;
$$;

-- H. ContractFlow Atomic Project + Contract + Milestone Schedule Initialization RPC
CREATE OR REPLACE FUNCTION public.create_project_with_contract(
  p_application_id UUID,
  p_total_amount NUMERIC DEFAULT NULL,
  p_platform_fee_percent NUMERIC DEFAULT 10,
  p_target_end_date DATE DEFAULT NULL,
  p_revision_limit INTEGER DEFAULT 2,
  p_scope_summary TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile_id UUID;
  v_app RECORD;
  v_gig RECORD;
  v_proj_id UUID;
  v_contract_id UUID;
  v_contract_code TEXT;
  v_amount NUMERIC;
  v_fee NUMERIC;
  v_net NUMERIC;
  v_m1 UUID;
  v_m2 UUID;
  v_m3 UUID;
  v_m4 UUID;
BEGIN
  v_profile_id := public.current_profile_id();
  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_app FROM public.gig_applications WHERE id = p_application_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found.';
  END IF;

  SELECT * INTO v_gig FROM public.marketplace_gigs WHERE id = v_app.gig_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Gig not found.';
  END IF;

  IF NOT public.is_survey_admin() AND NOT public.is_verified_business_member(v_gig.business_id) THEN
    RAISE EXCEPTION 'Only verified Problem Pitchers or LEM Admins can select a solver.';
  END IF;

  v_amount := COALESCE(p_total_amount, v_app.proposed_budget, v_gig.budget_max, v_gig.budget_min, 0);
  v_fee := ROUND(v_amount * (p_platform_fee_percent / 100.0), 2);
  v_net := ROUND(v_amount - v_fee, 2);

  UPDATE public.gig_applications SET status = 'Accepted' WHERE id = p_application_id;
  UPDATE public.marketplace_gigs SET publication_status = 'Assigned' WHERE id = v_gig.id;

  INSERT INTO public.projects (
    gig_id, business_id, engineer_id, accepted_application_id,
    project_status, start_date, target_completion
  ) VALUES (
    v_gig.id, v_gig.business_id, v_app.engineer_id, v_app.id,
    'Awaiting Confirmation', CURRENT_DATE, p_target_end_date
  )
  RETURNING id INTO v_proj_id;

  v_contract_code := 'LEM-CTR-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', '') FROM 1 FOR 6));

  INSERT INTO public.contracts (
    contract_code, project_id, gig_id, pitcher_id, business_id, solver_id,
    scope_summary, deliverables_summary, timeline_summary,
    start_date, target_end_date, total_amount, platform_fee_percent,
    platform_fee_amount, solver_net_amount, revision_limit,
    pitcher_approved, pitcher_approved_at,
    admin_approved, admin_approved_at, status
  ) VALUES (
    v_contract_code, v_proj_id, v_gig.id, v_profile_id, v_gig.business_id, v_app.engineer_id,
    COALESCE(NULLIF(TRIM(p_scope_summary), ''), v_app.proposed_solution),
    COALESCE(v_gig.approved_requirements ->> 'deliverables', 'Working system, source code, test report, and handover documentation'),
    COALESCE(v_app.proposed_duration, v_gig.estimated_duration, 'As agreed in milestone schedule'),
    CURRENT_DATE, p_target_end_date, v_amount, p_platform_fee_percent, v_fee, v_net, p_revision_limit,
    TRUE, NOW(),
    public.is_survey_admin(), CASE WHEN public.is_survey_admin() THEN NOW() ELSE NULL END,
    'Pending Approvals'
  )
  RETURNING id INTO v_contract_id;

  -- Milestone-based contract schedule (20% / 40% / 25% / 15%)
  INSERT INTO public.project_milestones (project_id, sequence_order, title, description, payment_percentage, amount, acceptance_criteria, status)
  VALUES
    (v_proj_id, 1, 'Requirements & Architecture Plan', 'Confirm scope, schema, and implementation roadmap.', 20, ROUND(v_amount * 0.20, 2), 'Architecture & milestone plan approved by Pitcher & LEM.', 'Pending')
    RETURNING id INTO v_m1;
  INSERT INTO public.project_milestones (project_id, sequence_order, title, description, payment_percentage, amount, acceptance_criteria, status)
  VALUES
    (v_proj_id, 2, 'Core Engineering Implementation', 'Deliver primary functional components and workflows.', 40, ROUND(v_amount * 0.40, 2), 'Core features pass functional verification against requirements.', 'Pending')
    RETURNING id INTO v_m2;
  INSERT INTO public.project_milestones (project_id, sequence_order, title, description, payment_percentage, amount, acceptance_criteria, status)
  VALUES
    (v_proj_id, 3, 'Testing & Integration', 'Execute test plan, edge-case validation, and integration.', 25, ROUND(v_amount * 0.25, 2), 'Documented test report and verified QA checklist.', 'Pending')
    RETURNING id INTO v_m3;
  INSERT INTO public.project_milestones (project_id, sequence_order, title, description, payment_percentage, amount, acceptance_criteria, status)
  VALUES
    (v_proj_id, 4, 'Final Delivery & Handover', 'Production deployment/setup guide and final walkthrough.', 15, v_amount - ROUND(v_amount * 0.20, 2) - ROUND(v_amount * 0.40, 2) - ROUND(v_amount * 0.25, 2), 'Final acceptance signed off by Problem Pitcher & LEM.', 'Pending')
    RETURNING id INTO v_m4;

  -- Initialize locked settlement obligations per milestone
  INSERT INTO public.settlement_records (milestone_id, contract_id, solver_id, gross_amount, commission_amount, net_payable, eligibility_status, payout_status)
  SELECT
    pm.id, v_contract_id, v_app.engineer_id,
    pm.amount,
    ROUND(pm.amount * (p_platform_fee_percent / 100.0), 2),
    pm.amount - ROUND(pm.amount * (p_platform_fee_percent / 100.0), 2),
    'Locked', 'Pending'
  FROM public.project_milestones pm
  WHERE pm.id IN (v_m1, v_m2, v_m3, v_m4);

  INSERT INTO public.conversations (gig_id, application_id, project_id, business_id, engineer_id)
  VALUES (v_gig.id, v_app.id, v_proj_id, v_gig.business_id, v_app.engineer_id);

  INSERT INTO public.notifications (user_id, type, title, body, link_url)
  VALUES (
    v_app.engineer_id, 'contract_created',
    'Proposal Selected — Contract Ready',
    'Your proposal for "' || v_gig.published_title || '" was selected. Review and approve contract ' || v_contract_code || '.',
    '/projects/' || v_proj_id::TEXT
  );

  RETURN jsonb_build_object('project_id', v_proj_id, 'contract_id', v_contract_id, 'contract_code', v_contract_code);
END;
$$;

-- I. Contract Approval / Activation RPC
CREATE OR REPLACE FUNCTION public.approve_contract(p_contract_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile_id UUID;
  v_is_admin BOOLEAN;
  v_ctr RECORD;
  v_next_status TEXT;
BEGIN
  v_profile_id := public.current_profile_id();
  v_is_admin := public.is_survey_admin();
  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_ctr FROM public.contracts WHERE id = p_contract_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Contract not found.';
  END IF;

  IF v_ctr.solver_id = v_profile_id THEN
    UPDATE public.contracts SET solver_approved = TRUE, solver_approved_at = NOW() WHERE id = p_contract_id;
  ELSIF v_ctr.pitcher_id = v_profile_id OR public.is_verified_business_member(v_ctr.business_id) THEN
    UPDATE public.contracts SET pitcher_approved = TRUE, pitcher_approved_at = NOW() WHERE id = p_contract_id;
  ELSIF v_is_admin THEN
    UPDATE public.contracts SET admin_approved = TRUE, admin_approved_at = NOW() WHERE id = p_contract_id;
  ELSE
    RAISE EXCEPTION 'Unauthorized to approve this contract.';
  END IF;

  SELECT * INTO v_ctr FROM public.contracts WHERE id = p_contract_id;

  IF v_ctr.pitcher_approved AND v_ctr.solver_approved THEN
    v_next_status := 'Active';
    UPDATE public.contracts SET status = 'Active' WHERE id = p_contract_id;
    UPDATE public.projects SET project_status = 'Active' WHERE id = v_ctr.project_id AND project_status = 'Awaiting Confirmation';
  ELSE
    v_next_status := v_ctr.status;
  END IF;

  RETURN jsonb_build_object(
    'contract_id', p_contract_id,
    'status', v_next_status,
    'pitcher_approved', v_ctr.pitcher_approved,
    'solver_approved', v_ctr.solver_approved,
    'admin_approved', v_ctr.admin_approved
  );
END;
$$;
