-- LEM Phase 1-5: Shared Local Engineering Marketplace Schema
-- Non-destructive additive migration extending 001_initial_schema.sql & 002_enable_realtime.sql

-- 1. Extend existing BTNA tables safely without breaking existing Studio workflows
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS city TEXT NOT NULL DEFAULT 'Greater Noida',
  ADD COLUMN IF NOT EXISTS public_description TEXT,
  ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'Unverified'
    CHECK (verification_status IN ('Unverified', 'Pending Verification', 'Verified', 'Rejected'));

ALTER TABLE public.problems
  ADD COLUMN IF NOT EXISTS lifecycle_status TEXT NOT NULL DEFAULT 'Discovered'
    CHECK (lifecycle_status IN (
      'Discovered', 'Assessed', 'Validated', 'Publication Pending',
      'Published', 'Application Received', 'Assigned', 'In Progress',
      'Completed', 'Rejected', 'Archived', 'On Hold', 'Cancelled'
    ));

-- 2. User Profiles (bridges Supabase Auth to Marketplace Roles)
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('engineer', 'business', 'survey_admin')),
  display_name TEXT NOT NULL,
  bio TEXT,
  location TEXT DEFAULT 'Greater Noida, UP',
  profile_image TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_profiles_auth_uid ON public.user_profiles (auth_user_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_role ON public.user_profiles (role);

CREATE TRIGGER trg_user_profiles_updated_at
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Helper functions for RLS (SECURITY DEFINER avoids recursive RLS evaluation)
CREATE OR REPLACE FUNCTION public.current_profile_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.user_profiles WHERE auth_user_id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_profiles WHERE auth_user_id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_survey_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE auth_user_id = auth.uid() AND role = 'survey_admin'
  );
$$;

-- 3. Engineer Profiles & Skills
CREATE TABLE IF NOT EXISTS public.engineer_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  headline TEXT,
  discipline TEXT,
  experience TEXT,
  proficiency_level TEXT DEFAULT 'Intermediate',
  availability TEXT DEFAULT 'Available',
  preferred_engagement TEXT DEFAULT 'One-time project',
  github_url TEXT,
  linkedin_url TEXT,
  website_url TEXT,
  resume_path TEXT,
  portfolio_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_engineer_profiles_updated_at
  BEFORE UPDATE ON public.engineer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.engineer_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  engineer_id UUID NOT NULL REFERENCES public.engineer_profiles(user_id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  proficiency TEXT NOT NULL DEFAULT 'Intermediate' CHECK (proficiency IN ('Beginner', 'Intermediate', 'Advanced', 'Expert')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (engineer_id, skill_name)
);

CREATE INDEX IF NOT EXISTS idx_engineer_skills_engineer ON public.engineer_skills (engineer_id);
CREATE INDEX IF NOT EXISTS idx_engineer_skills_name ON public.engineer_skills (LOWER(skill_name));

-- 4. Business Memberships (Claim & Ownership Verification)
CREATE TABLE IF NOT EXISTS public.business_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  membership_role TEXT NOT NULL DEFAULT 'Owner' CHECK (membership_role IN ('Owner', 'Manager', 'Representative')),
  verification_status TEXT NOT NULL DEFAULT 'Pending Verification'
    CHECK (verification_status IN ('Unverified', 'Pending Verification', 'Verified', 'Rejected')),
  verification_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, business_id)
);

CREATE INDEX IF NOT EXISTS idx_business_memberships_user ON public.business_memberships (user_id);
CREATE INDEX IF NOT EXISTS idx_business_memberships_biz ON public.business_memberships (business_id);

CREATE TRIGGER trg_business_memberships_updated_at
  BEFORE UPDATE ON public.business_memberships
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.is_verified_business_member(target_business_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.business_memberships bm
    JOIN public.user_profiles up ON up.id = bm.user_id
    WHERE up.auth_user_id = auth.uid()
      AND bm.business_id = target_business_id
      AND bm.verification_status = 'Verified'
  );
$$;

-- 5. Marketplace Gigs (Sanitized, Approved Publications linked to BTNA Problems)
CREATE TABLE IF NOT EXISTS public.marketplace_gigs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_problem_id UUID UNIQUE REFERENCES public.problems(id) ON DELETE SET NULL,
  source_survey_id UUID REFERENCES public.surveys(id) ON DELETE SET NULL,
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  published_title TEXT NOT NULL,
  published_description TEXT NOT NULL,
  current_workflow_summary TEXT,
  desired_outcome TEXT,
  approved_requirements JSONB NOT NULL DEFAULT '{}'::jsonb,
  technical_domain TEXT,
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  complexity TEXT CHECK (complexity IN ('Low', 'Medium', 'High')),
  budget_min NUMERIC,
  budget_max NUMERIC,
  budget_type TEXT DEFAULT 'To be discussed',
  estimated_duration TEXT,
  work_mode TEXT NOT NULL DEFAULT 'Hybrid' CHECK (work_mode IN ('Remote', 'On-site', 'Hybrid')),
  city TEXT NOT NULL DEFAULT 'Greater Noida',
  locality TEXT NOT NULL DEFAULT 'Knowledge Park 2 (KP2)',
  business_display_name TEXT NOT NULL,
  business_industry TEXT NOT NULL,
  business_verification_status TEXT NOT NULL DEFAULT 'Unverified',
  publication_status TEXT NOT NULL DEFAULT 'Draft'
    CHECK (publication_status IN (
      'Draft', 'Publication Pending', 'Published', 'Application Received',
      'Assigned', 'In Progress', 'Completed', 'Archived', 'Cancelled'
    )),
  published_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_marketplace_gigs_status ON public.marketplace_gigs (publication_status);
CREATE INDEX IF NOT EXISTS idx_marketplace_gigs_domain ON public.marketplace_gigs (technical_domain);
CREATE INDEX IF NOT EXISTS idx_marketplace_gigs_city ON public.marketplace_gigs (city);
CREATE INDEX IF NOT EXISTS idx_marketplace_gigs_business ON public.marketplace_gigs (business_id);

CREATE TRIGGER trg_marketplace_gigs_updated_at
  BEFORE UPDATE ON public.marketplace_gigs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. Publication Audit Trail
CREATE TABLE IF NOT EXISTS public.publication_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gig_id UUID NOT NULL REFERENCES public.marketplace_gigs(id) ON DELETE CASCADE,
  problem_id UUID REFERENCES public.problems(id) ON DELETE SET NULL,
  actor_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  previous_status TEXT,
  new_status TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Gig Bookmarks
CREATE TABLE IF NOT EXISTS public.gig_bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gig_id UUID NOT NULL REFERENCES public.marketplace_gigs(id) ON DELETE CASCADE,
  engineer_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (gig_id, engineer_id)
);

-- 8. Gig Applications
CREATE TABLE IF NOT EXISTS public.gig_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gig_id UUID NOT NULL REFERENCES public.marketplace_gigs(id) ON DELETE CASCADE,
  engineer_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  cover_message TEXT NOT NULL,
  problem_understanding TEXT,
  proposed_solution TEXT NOT NULL,
  technical_approach TEXT NOT NULL,
  relevant_experience TEXT,
  portfolio_references TEXT,
  clarifications_needed TEXT,
  proposed_budget NUMERIC,
  proposed_duration TEXT,
  availability TEXT,
  status TEXT NOT NULL DEFAULT 'Submitted'
    CHECK (status IN ('Draft', 'Submitted', 'Under Review', 'Shortlisted', 'Accepted', 'Rejected', 'Withdrawn')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_gig_applications_gig ON public.gig_applications (gig_id);
CREATE INDEX IF NOT EXISTS idx_gig_applications_engineer ON public.gig_applications (engineer_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_application
  ON public.gig_applications (gig_id, engineer_id)
  WHERE status NOT IN ('Withdrawn', 'Rejected');

CREATE TRIGGER trg_gig_applications_updated_at
  BEFORE UPDATE ON public.gig_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 9. Projects & Milestones
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gig_id UUID NOT NULL REFERENCES public.marketplace_gigs(id) ON DELETE CASCADE,
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  engineer_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  accepted_application_id UUID NOT NULL REFERENCES public.gig_applications(id) ON DELETE RESTRICT,
  project_status TEXT NOT NULL DEFAULT 'Active'
    CHECK (project_status IN (
      'Awaiting Confirmation', 'Active', 'Requirements Clarification',
      'In Progress', 'Submitted for Review', 'Revision Requested',
      'Completed', 'Cancelled', 'Disputed'
    )),
  start_date DATE DEFAULT CURRENT_DATE,
  target_completion DATE,
  completion_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projects_engineer ON public.projects (engineer_id);
CREATE INDEX IF NOT EXISTS idx_projects_business ON public.projects (business_id);

CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.project_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'In Progress', 'Submitted', 'Approved', 'Revision Requested')),
  deliverable_path TEXT,
  deliverable_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_project_milestones_project ON public.project_milestones (project_id);

CREATE TRIGGER trg_project_milestones_updated_at
  BEFORE UPDATE ON public.project_milestones
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 10. Conversations & Messages
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gig_id UUID REFERENCES public.marketplace_gigs(id) ON DELETE CASCADE,
  application_id UUID REFERENCES public.gig_applications(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  engineer_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversations_engineer ON public.conversations (engineer_id);
CREATE INDEX IF NOT EXISTS idx_conversations_business ON public.conversations (business_id);

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  message_body TEXT NOT NULL,
  attachment_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  read_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation ON public.messages (conversation_id, created_at);

-- 11. Reviews & Notifications
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  reviewed_user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, reviewer_id)
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications (user_id, created_at DESC);

-- 12. Tighten existing BTNA Studio RLS Policies so public/engineer/business users cannot read confidential survey tables
DROP POLICY IF EXISTS "Authenticated users can read businesses" ON public.businesses;
DROP POLICY IF EXISTS "Authenticated users can insert businesses" ON public.businesses;
DROP POLICY IF EXISTS "Authenticated users can update businesses" ON public.businesses;

CREATE POLICY "Survey admins and verified owners read businesses"
  ON public.businesses FOR SELECT TO authenticated
  USING (
    public.is_survey_admin()
    OR created_by = auth.uid()
    OR public.is_verified_business_member(id)
  );
CREATE POLICY "Authenticated users can create own business record"
  ON public.businesses FOR INSERT TO authenticated
  WITH CHECK (public.is_survey_admin() OR created_by = auth.uid() OR created_by IS NULL);
CREATE POLICY "Survey admins and verified owners update businesses"
  ON public.businesses FOR UPDATE TO authenticated
  USING (public.is_survey_admin() OR created_by = auth.uid() OR public.is_verified_business_member(id))
  WITH CHECK (public.is_survey_admin() OR created_by = auth.uid() OR public.is_verified_business_member(id));

-- Safe RPC for business claim lookup (returns only id, business_name, industry, locality, verification_status — never contact_number)
CREATE OR REPLACE FUNCTION public.search_claimable_businesses(search_term TEXT)
RETURNS TABLE (
  id UUID,
  business_name TEXT,
  industry TEXT,
  locality TEXT,
  city TEXT,
  verification_status TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT b.id, b.business_name, b.industry, b.locality, b.city, b.verification_status
  FROM public.businesses b
  WHERE LENGTH(TRIM(search_term)) >= 2
    AND b.business_name ILIKE '%' || TRIM(search_term) || '%'
  ORDER BY b.business_name
  LIMIT 10;
$$;

DROP POLICY IF EXISTS "Authenticated users can read contacts" ON public.contacts;
DROP POLICY IF EXISTS "Authenticated users can insert contacts" ON public.contacts;
DROP POLICY IF EXISTS "Authenticated users can update contacts" ON public.contacts;
CREATE POLICY "Survey admins manage contacts"
  ON public.contacts FOR ALL TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

DROP POLICY IF EXISTS "Authenticated users can read surveys" ON public.surveys;
DROP POLICY IF EXISTS "Authenticated users can insert surveys" ON public.surveys;
DROP POLICY IF EXISTS "Authenticated users can update surveys" ON public.surveys;
CREATE POLICY "Survey admins manage surveys"
  ON public.surveys FOR ALL TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

DROP POLICY IF EXISTS "Authenticated users can read problems" ON public.problems;
DROP POLICY IF EXISTS "Authenticated users can insert problems" ON public.problems;
DROP POLICY IF EXISTS "Authenticated users can update problems" ON public.problems;
DROP POLICY IF EXISTS "Authenticated users can delete problems" ON public.problems;
CREATE POLICY "Survey admins manage problems"
  ON public.problems FOR ALL TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

DROP POLICY IF EXISTS "Authenticated users can read problem_financials" ON public.problem_financials;
DROP POLICY IF EXISTS "Authenticated users can upsert problem_financials" ON public.problem_financials;
CREATE POLICY "Survey admins manage problem_financials"
  ON public.problem_financials FOR ALL TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

DROP POLICY IF EXISTS "Authenticated users can read opportunities" ON public.opportunities;
DROP POLICY IF EXISTS "Authenticated users can upsert opportunities" ON public.opportunities;
CREATE POLICY "Survey admins manage opportunities"
  ON public.opportunities FOR ALL TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

DROP POLICY IF EXISTS "Authenticated users can read followups" ON public.followups;
DROP POLICY IF EXISTS "Authenticated users can upsert followups" ON public.followups;
CREATE POLICY "Survey admins manage followups"
  ON public.followups FOR ALL TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

-- 13. RLS for Marketplace Tables
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.engineer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.engineer_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_gigs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.publication_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gig_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gig_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- user_profiles
CREATE POLICY "Public can read profiles"
  ON public.user_profiles FOR SELECT USING (true);
CREATE POLICY "Users can create non-admin profile"
  ON public.user_profiles FOR INSERT TO authenticated
  WITH CHECK (auth_user_id = auth.uid() AND role IN ('engineer', 'business'));
CREATE POLICY "Users can update own non-role profile"
  ON public.user_profiles FOR UPDATE TO authenticated
  USING (auth_user_id = auth.uid())
  WITH CHECK (auth_user_id = auth.uid());

-- engineer_profiles & skills
CREATE POLICY "Public can read engineer profiles"
  ON public.engineer_profiles FOR SELECT USING (true);
CREATE POLICY "Engineers manage own profile"
  ON public.engineer_profiles FOR ALL TO authenticated
  USING (user_id = public.current_profile_id())
  WITH CHECK (user_id = public.current_profile_id());

CREATE POLICY "Public can read engineer skills"
  ON public.engineer_skills FOR SELECT USING (true);
CREATE POLICY "Engineers manage own skills"
  ON public.engineer_skills FOR ALL TO authenticated
  USING (engineer_id = public.current_profile_id())
  WITH CHECK (engineer_id = public.current_profile_id());

-- business_memberships
CREATE POLICY "Users read own memberships or admins read all"
  ON public.business_memberships FOR SELECT TO authenticated
  USING (user_id = public.current_profile_id() OR public.is_survey_admin());
CREATE POLICY "Business users can request membership"
  ON public.business_memberships FOR INSERT TO authenticated
  WITH CHECK (user_id = public.current_profile_id());
CREATE POLICY "Survey admins verify memberships"
  ON public.business_memberships FOR UPDATE TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

-- marketplace_gigs
CREATE POLICY "Public views published gigs"
  ON public.marketplace_gigs FOR SELECT
  USING (
    publication_status IN ('Published', 'Application Received', 'Assigned', 'In Progress', 'Completed')
    OR public.is_survey_admin()
    OR public.is_verified_business_member(business_id)
  );
CREATE POLICY "Admins and verified business owners create gigs"
  ON public.marketplace_gigs FOR INSERT TO authenticated
  WITH CHECK (
    public.is_survey_admin()
    OR public.is_verified_business_member(business_id)
  );
CREATE POLICY "Admins and verified business owners update gigs"
  ON public.marketplace_gigs FOR UPDATE TO authenticated
  USING (
    public.is_survey_admin()
    OR public.is_verified_business_member(business_id)
  )
  WITH CHECK (
    public.is_survey_admin()
    OR public.is_verified_business_member(business_id)
  );

-- publication_audit_logs
CREATE POLICY "Survey admins view and insert audit logs"
  ON public.publication_audit_logs FOR ALL TO authenticated
  USING (public.is_survey_admin()) WITH CHECK (public.is_survey_admin());

-- gig_bookmarks
CREATE POLICY "Engineers manage own bookmarks"
  ON public.gig_bookmarks FOR ALL TO authenticated
  USING (engineer_id = public.current_profile_id())
  WITH CHECK (engineer_id = public.current_profile_id());

-- gig_applications
CREATE POLICY "Engineers read own apps; businesses read apps to their gigs"
  ON public.gig_applications FOR SELECT TO authenticated
  USING (
    engineer_id = public.current_profile_id()
    OR public.is_survey_admin()
    OR EXISTS (
      SELECT 1 FROM public.marketplace_gigs g
      WHERE g.id = gig_id AND public.is_verified_business_member(g.business_id)
    )
  );
CREATE POLICY "Engineers submit own applications"
  ON public.gig_applications FOR INSERT TO authenticated
  WITH CHECK (engineer_id = public.current_profile_id());
CREATE POLICY "Engineers update own or business updates status"
  ON public.gig_applications FOR UPDATE TO authenticated
  USING (
    engineer_id = public.current_profile_id()
    OR public.is_survey_admin()
    OR EXISTS (
      SELECT 1 FROM public.marketplace_gigs g
      WHERE g.id = gig_id AND public.is_verified_business_member(g.business_id)
    )
  );

-- projects & milestones
CREATE POLICY "Project members and admins access projects"
  ON public.projects FOR SELECT TO authenticated
  USING (
    engineer_id = public.current_profile_id()
    OR public.is_verified_business_member(business_id)
    OR public.is_survey_admin()
  );
CREATE POLICY "Verified business or admin creates project"
  ON public.projects FOR INSERT TO authenticated
  WITH CHECK (public.is_verified_business_member(business_id) OR public.is_survey_admin());
CREATE POLICY "Project members update project"
  ON public.projects FOR UPDATE TO authenticated
  USING (
    engineer_id = public.current_profile_id()
    OR public.is_verified_business_member(business_id)
    OR public.is_survey_admin()
  );

CREATE POLICY "Project members manage milestones"
  ON public.project_milestones FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_id
        AND (
          p.engineer_id = public.current_profile_id()
          OR public.is_verified_business_member(p.business_id)
          OR public.is_survey_admin()
        )
    )
  );

-- conversations & messages
CREATE POLICY "Participants access conversations"
  ON public.conversations FOR ALL TO authenticated
  USING (
    engineer_id = public.current_profile_id()
    OR public.is_verified_business_member(business_id)
    OR public.is_survey_admin()
  );

CREATE POLICY "Participants access messages"
  ON public.messages FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
        AND (
          c.engineer_id = public.current_profile_id()
          OR public.is_verified_business_member(c.business_id)
          OR public.is_survey_admin()
        )
    )
  );

-- reviews
CREATE POLICY "Public reads reviews"
  ON public.reviews FOR SELECT USING (true);
CREATE POLICY "Project participants write reviews"
  ON public.reviews FOR INSERT TO authenticated
  WITH CHECK (reviewer_id = public.current_profile_id());

-- notifications
CREATE POLICY "Users manage own notifications"
  ON public.notifications FOR ALL TO authenticated
  USING (user_id = public.current_profile_id())
  WITH CHECK (user_id = public.current_profile_id());

-- 14. Enable Realtime on new marketplace tables
ALTER PUBLICATION supabase_realtime ADD TABLE
  public.marketplace_gigs,
  public.gig_applications,
  public.projects,
  public.project_milestones,
  public.messages,
  public.notifications;
