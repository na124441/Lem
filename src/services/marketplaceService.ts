import { getSupabaseClient } from '@/db/supabaseClient';
import { isMissingMigrationError } from '@/lib/supabaseErrors';
import type {
  ApplicationStatus,
  BusinessMembership,
  EngineerDirectoryEntry,
  EngineerProfile,
  EngineerSkill,
  GigApplication,
  GigSearchFilters,
  MarketplaceGig,
  MarketplaceNotification,
  Message,
  MilestoneStatus,
  Project,
  ProjectMilestone,
  ProjectStatus,
  SolverCertification,
  SolverPortfolioProject,
  UserProfile,
} from '@/types/marketplace';

function requireSupabase() {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase is not configured. Check your environment variables.');
  }
  return client;
}

// ---------- Profile & Role Onboarding ----------

export async function fetchMyProfile(): Promise<{
  profile: UserProfile | null;
  engineer: EngineerProfile | null;
  skills: EngineerSkill[];
  memberships: BusinessMembership[];
}> {
  const supabase = getSupabaseClient();
  if (!supabase) return { profile: null, engineer: null, skills: [], memberships: [] };

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { profile: null, engineer: null, skills: [], memberships: [] };

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('auth_user_id', userData.user.id)
    .maybeSingle();

  if (!profile) return { profile: null, engineer: null, skills: [], memberships: [] };

  const [{ data: engineer }, { data: skills }, { data: memberships }] = await Promise.all([
    supabase.from('engineer_profiles').select('*').eq('user_id', profile.id).maybeSingle(),
    supabase.from('engineer_skills').select('*').eq('engineer_id', profile.id),
    supabase.from('business_memberships').select('*').eq('user_id', profile.id),
  ]);

  return {
    profile: profile as UserProfile,
    engineer: (engineer as EngineerProfile) ?? null,
    skills: (skills as EngineerSkill[]) ?? [],
    memberships: (memberships as BusinessMembership[]) ?? [],
  };
}

export async function createOrUpdateUserProfile(input: {
  role: 'engineer' | 'business';
  display_name: string;
  location?: string;
  bio?: string;
}): Promise<UserProfile> {
  const supabase = requireSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) throw new Error('Authentication required');

  const { data: existing } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('auth_user_id', userData.user.id)
    .maybeSingle();

  if (existing) {
    const { data, error } = await supabase
      .from('user_profiles')
      .update({
        display_name: input.display_name,
        location: input.location ?? existing.location,
        bio: input.bio ?? existing.bio,
      })
      .eq('id', existing.id)
      .select()
      .single();
    if (error) throw error;
    return data as UserProfile;
  }

  const { data, error } = await supabase
    .from('user_profiles')
    .insert({
      auth_user_id: userData.user.id,
      role: input.role,
      display_name: input.display_name,
      location: input.location ?? 'Greater Noida, UP',
      bio: input.bio ?? null,
    })
    .select()
    .single();
  if (error) throw error;

  if (input.role === 'engineer') {
    await supabase.from('engineer_profiles').upsert({ user_id: data.id });
  }
  return data as UserProfile;
}

export async function saveEngineerProfile(
  profileId: string,
  profilePatch: Partial<UserProfile>,
  engineerPatch: Partial<EngineerProfile>,
  skills: string[]
) {
  const supabase = requireSupabase();

  if (Object.keys(profilePatch).length > 0) {
    const { error: pErr } = await supabase
      .from('user_profiles')
      .update(profilePatch)
      .eq('id', profileId);
    if (pErr) throw pErr;
  }

  const { error: eErr } = await supabase
    .from('engineer_profiles')
    .upsert({ user_id: profileId, ...engineerPatch });
  if (eErr) throw eErr;

  // Replace skill tags cleanly
  await supabase.from('engineer_skills').delete().eq('engineer_id', profileId);
  if (skills.length > 0) {
    const { error: sErr } = await supabase.from('engineer_skills').insert(
      skills.map((skill_name) => ({
        engineer_id: profileId,
        skill_name,
        proficiency: 'Intermediate',
      }))
    );
    if (sErr) throw sErr;
  }
}

export async function fetchEngineeringTalent(
  search = ''
): Promise<EngineerDirectoryEntry[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const { data: profiles } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('role', 'engineer')
    .order('updated_at', { ascending: false });

  if (!profiles || profiles.length === 0) return [];

  const ids = profiles.map((p) => p.id);
  const [{ data: engs }, { data: skills }, certsRes, portRes] = await Promise.all([
    supabase.from('engineer_profiles').select('*').in('user_id', ids),
    supabase.from('engineer_skills').select('*').in('engineer_id', ids),
    supabase
      .from('solver_certifications')
      .select('*')
      .in('solver_id', ids)
      .eq('status', 'Active'),
    supabase.from('solver_portfolios').select('*').in('solver_id', ids),
  ]);

  const certs = isMissingMigrationError(certsRes.error)
    ? []
    : ((certsRes.data as SolverCertification[]) ?? []);
  const portfolios = isMissingMigrationError(portRes.error)
    ? []
    : ((portRes.data as SolverPortfolioProject[]) ?? []);

  const entries: EngineerDirectoryEntry[] = profiles.map((p) => ({
    profile: p as UserProfile,
    engineer:
      ((engs ?? []).find((e) => e.user_id === p.id) as EngineerProfile) ?? {
        user_id: p.id,
        headline: null,
        discipline: null,
        experience: null,
        proficiency_level: 'Intermediate',
        availability: 'Available',
        preferred_engagement: 'One-time project',
        github_url: null,
        linkedin_url: null,
        website_url: null,
        resume_path: null,
        portfolio_links: [],
        created_at: p.created_at,
        updated_at: p.updated_at,
      },
    skills: ((skills ?? []).filter((s) => s.engineer_id === p.id) as EngineerSkill[]) ?? [],
    certifications: certs.filter((c) => c.solver_id === p.id),
    portfolios: portfolios.filter((pt) => pt.solver_id === p.id),
  }));

  const q = search.trim().toLowerCase();
  if (!q) return entries;
  return entries.filter(
    (item) =>
      item.profile.display_name.toLowerCase().includes(q) ||
      (item.engineer.headline?.toLowerCase().includes(q) ?? false) ||
      (item.engineer.discipline?.toLowerCase().includes(q) ?? false) ||
      item.skills.some((s) => s.skill_name.toLowerCase().includes(q))
  );
}

// ---------- Business Onboarding & Claim Workflow ----------

export async function searchClaimableBusinesses(term: string) {
  const supabase = getSupabaseClient();
  if (!supabase || term.trim().length < 2) return [];
  const { data, error } = await supabase.rpc('search_claimable_businesses', {
    search_term: term.trim(),
  });
  if (error) return [];
  return (data ?? []) as {
    id: string;
    business_name: string;
    industry: string;
    locality: string;
    city: string;
    verification_status: string;
  }[];
}

export async function requestBusinessClaim(
  userId: string,
  businessId: string,
  notes: string
) {
  const supabase = requireSupabase();
  const { error } = await supabase.from('business_memberships').upsert({
    user_id: userId,
    business_id: businessId,
    membership_role: 'Owner',
    verification_status: 'Pending Verification',
    verification_notes: notes,
  });
  if (error) throw error;
}

export async function createMarketplaceBusiness(
  userId: string,
  input: {
    business_name: string;
    industry: string;
    business_size: 'Micro' | 'Small' | 'Medium' | 'Large' | 'Unknown';
    address: string;
    locality: string;
    city: string;
    website?: string;
    contact_number: string;
    public_description?: string;
  }
) {
  const supabase = requireSupabase();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) throw new Error('Authentication required');

  const code = `LEM-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  const { data: biz, error } = await supabase
    .from('businesses')
    .insert({
      business_code: code,
      business_name: input.business_name.trim(),
      industry: input.industry,
      business_size: input.business_size,
      address: input.address.trim(),
      locality: input.locality,
      city: input.city,
      website: input.website?.trim() || null,
      contact_number: input.contact_number.trim(),
      public_description: input.public_description?.trim() || null,
      verification_status: 'Pending Verification',
      created_by: authData.user.id,
    })
    .select()
    .single();
  if (error) throw error;

  const { error: memErr } = await supabase.from('business_memberships').insert({
    user_id: userId,
    business_id: biz.id,
    membership_role: 'Owner',
    verification_status: 'Verified',
    verification_notes: 'Self-registered business owner',
  });
  if (memErr) throw memErr;

  return biz;
}

// ---------- Gig Discovery & Details ----------

export async function fetchPublishedGigs(
  filters: GigSearchFilters = {}
): Promise<MarketplaceGig[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  let query = supabase
    .from('marketplace_gigs')
    .select('*')
    .in('publication_status', ['Published', 'Application Received', 'Assigned', 'In Progress']);

  if (filters.domain) query = query.eq('technical_domain', filters.domain);
  if (filters.industry) query = query.eq('business_industry', filters.industry);
  if (filters.complexity) query = query.eq('complexity', filters.complexity);
  if (filters.workMode) query = query.eq('work_mode', filters.workMode);
  if (filters.verifiedOnly) query = query.eq('business_verification_status', 'Verified');

  if (filters.sortBy === 'budget_desc') {
    query = query.order('budget_max', { ascending: false, nullsFirst: false });
  } else {
    query = query.order('published_at', { ascending: false, nullsFirst: false });
  }

  const { data, error } = await query;
  if (error || !data) return [];

  let results = data as MarketplaceGig[];

  if (filters.keyword?.trim()) {
    const q = filters.keyword.trim().toLowerCase();
    results = results.filter(
      (g) =>
        g.published_title.toLowerCase().includes(q) ||
        g.published_description.toLowerCase().includes(q) ||
        g.required_skills.some((s) => s.toLowerCase().includes(q)) ||
        (g.technical_domain?.toLowerCase().includes(q) ?? false)
    );
  }

  if (filters.skill?.trim()) {
    const sk = filters.skill.trim().toLowerCase();
    results = results.filter((g) =>
      g.required_skills.some((s) => s.toLowerCase().includes(sk))
    );
  }

  if (filters.location?.trim()) {
    const loc = filters.location.trim().toLowerCase();
    results = results.filter(
      (g) =>
        g.city.toLowerCase().includes(loc) || g.locality.toLowerCase().includes(loc)
    );
  }

  return results;
}

export async function fetchGigById(gigId: string): Promise<MarketplaceGig | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('marketplace_gigs')
    .select('*')
    .eq('id', gigId)
    .maybeSingle();
  if (error || !data) return null;
  return data as MarketplaceGig;
}

// ---------- Bookmarks & Applications ----------

export async function fetchMyBookmarks(engineerId: string): Promise<MarketplaceGig[]> {
  const supabase = requireSupabase();
  const { data: marks } = await supabase
    .from('gig_bookmarks')
    .select('gig_id')
    .eq('engineer_id', engineerId);
  if (!marks || marks.length === 0) return [];
  const { data: gigs } = await supabase
    .from('marketplace_gigs')
    .select('*')
    .in(
      'id',
      marks.map((m) => m.gig_id)
    );
  return (gigs as MarketplaceGig[]) ?? [];
}

export async function toggleGigBookmark(engineerId: string, gigId: string): Promise<boolean> {
  const supabase = requireSupabase();
  const { data: existing } = await supabase
    .from('gig_bookmarks')
    .select('id')
    .eq('engineer_id', engineerId)
    .eq('gig_id', gigId)
    .maybeSingle();

  if (existing) {
    await supabase.from('gig_bookmarks').delete().eq('id', existing.id);
    return false;
  }
  await supabase.from('gig_bookmarks').insert({ engineer_id: engineerId, gig_id: gigId });
  return true;
}

export async function submitGigApplication(input: {
  gig_id: string;
  engineer_id: string;
  business_id: string;
  cover_message: string;
  problem_understanding?: string;
  proposed_solution: string;
  technical_approach: string;
  technology_stack?: string[];
  implementation_plan?: string;
  risks_dependencies?: string;
  relevant_experience?: string;
  portfolio_references?: string;
  clarifications_needed?: string;
  proposed_budget: number | null;
  proposed_duration: string;
  availability: string;
}) {
  const supabase = requireSupabase();
  const payload: Record<string, unknown> = {
    gig_id: input.gig_id,
    engineer_id: input.engineer_id,
    cover_message: input.cover_message,
    problem_understanding: input.problem_understanding || null,
    proposed_solution: input.proposed_solution,
    technical_approach: input.technical_approach,
    relevant_experience: input.relevant_experience || null,
    portfolio_references: input.portfolio_references || null,
    clarifications_needed: input.clarifications_needed || null,
    proposed_budget: input.proposed_budget,
    proposed_duration: input.proposed_duration,
    availability: input.availability,
    status: 'Submitted',
  };
  if (input.technology_stack) payload.technology_stack = input.technology_stack;
  if (input.implementation_plan) payload.implementation_plan = input.implementation_plan;
  if (input.risks_dependencies) payload.risks_dependencies = input.risks_dependencies;

  let { data: app, error } = await supabase
    .from('gig_applications')
    .insert(payload)
    .select()
    .single();

  // Fallback cleanly if migration 005 columns aren't applied yet
  if (error && isMissingMigrationError(error)) {
    delete payload.technology_stack;
    delete payload.implementation_plan;
    delete payload.risks_dependencies;
    const retry = await supabase
      .from('gig_applications')
      .insert(payload)
      .select()
      .single();
    app = retry.data;
    error = retry.error;
  }

  if (error) throw error;

  // Create application-linked conversation
  await supabase.from('conversations').insert({
    gig_id: input.gig_id,
    application_id: app.id,
    business_id: input.business_id,
    engineer_id: input.engineer_id,
  });

  return app as GigApplication;
}

export async function updateGigApplication(
  applicationId: string,
  patch: Partial<
    Pick<
      GigApplication,
      | 'cover_message'
      | 'problem_understanding'
      | 'proposed_solution'
      | 'technical_approach'
      | 'technology_stack'
      | 'implementation_plan'
      | 'risks_dependencies'
      | 'proposed_budget'
      | 'proposed_duration'
      | 'clarifications_needed'
    >
  >
) {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('gig_applications')
    .update(patch)
    .eq('id', applicationId);
  if (error) throw error;
}

export async function fetchEngineerApplications(
  engineerId: string
): Promise<GigApplication[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('gig_applications')
    .select('*, gig:marketplace_gigs(*)')
    .eq('engineer_id', engineerId)
    .order('created_at', { ascending: false });
  if (error) return [];
  return (data as GigApplication[]) ?? [];
}

export async function fetchBusinessApplications(
  businessIds: string[]
): Promise<GigApplication[]> {
  if (businessIds.length === 0) return [];
  const supabase = requireSupabase();
  const { data: gigs } = await supabase
    .from('marketplace_gigs')
    .select('*')
    .in('business_id', businessIds);
  if (!gigs || gigs.length === 0) return [];

  const gigIds = gigs.map((g) => g.id);
  const { data: apps } = await supabase
    .from('gig_applications')
    .select('*')
    .in('gig_id', gigIds)
    .order('created_at', { ascending: false });
  if (!apps || apps.length === 0) return [];

  const engIds = [...new Set(apps.map((a) => a.engineer_id))];
  const [{ data: profiles }, { data: engs }, { data: skills }, certsRes] = await Promise.all([
    supabase.from('user_profiles').select('*').in('id', engIds),
    supabase.from('engineer_profiles').select('*').in('user_id', engIds),
    supabase.from('engineer_skills').select('*').in('engineer_id', engIds),
    supabase
      .from('solver_certifications')
      .select('*')
      .in('solver_id', engIds)
      .eq('status', 'Active'),
  ]);
  const certs = isMissingMigrationError(certsRes.error)
    ? []
    : ((certsRes.data as SolverCertification[]) ?? []);

  return apps.map((a) => {
    const p = (profiles ?? []).find((x) => x.id === a.engineer_id) as UserProfile;
    const e = (engs ?? []).find((x) => x.user_id === a.engineer_id) as EngineerProfile;
    const s = (skills ?? []).filter((x) => x.engineer_id === a.engineer_id) as EngineerSkill[];
    const c = certs.filter((x) => x.solver_id === a.engineer_id);
    const gig = gigs.find((g) => g.id === a.gig_id) as MarketplaceGig;
    return {
      ...(a as GigApplication),
      gig,
      engineer_profile: p ? { ...p, engineer: e, skills: s, certifications: c } : undefined,
    };
  });
}

export async function updateApplicationStatus(
  applicationId: string,
  status: ApplicationStatus
) {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('gig_applications')
    .update({ status })
    .eq('id', applicationId);
  if (error) throw error;
}

export async function acceptApplicationAndCreateProject(app: GigApplication) {
  const supabase = requireSupabase();
  if (!app.gig) throw new Error('Missing gig reference on application');

  // 1. Mark application Accepted
  const { error: aErr } = await supabase
    .from('gig_applications')
    .update({ status: 'Accepted' })
    .eq('id', app.id);
  if (aErr) throw aErr;

  // 2. Create project workspace
  const { data: project, error: pErr } = await supabase
    .from('projects')
    .insert({
      gig_id: app.gig_id,
      business_id: app.gig.business_id,
      engineer_id: app.engineer_id,
      accepted_application_id: app.id,
      project_status: 'Active',
    })
    .select()
    .single();
  if (pErr) throw pErr;

  // 3. Create initial milestone & update gig status
  await Promise.all([
    supabase.from('project_milestones').insert({
      project_id: project.id,
      title: 'Initial Requirements Alignment & Architecture Plan',
      description: 'Confirm scope, inputs, and target deployment steps.',
      status: 'Pending',
    }),
    supabase
      .from('marketplace_gigs')
      .update({ publication_status: 'Assigned' })
      .eq('id', app.gig_id),
    supabase.from('conversations').insert({
      gig_id: app.gig_id,
      application_id: app.id,
      project_id: project.id,
      business_id: app.gig.business_id,
      engineer_id: app.engineer_id,
    }),
    supabase.from('notifications').insert({
      user_id: app.engineer_id,
      type: 'proposal_accepted',
      title: 'Proposal Accepted',
      body: `Your proposal for "${app.gig.published_title}" was accepted.`,
      link_url: `/projects/${project.id}`,
    }),
  ]);

  return project as Project;
}

// ---------- Projects, Milestones, Messaging & Notifications ----------

export async function fetchMyProjects(): Promise<Project[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('projects')
    .select('*, gig:marketplace_gigs(*)')
    .order('updated_at', { ascending: false });
  if (error || !data) return [];
  return data as Project[];
}

export async function fetchProjectDetails(projectId: string) {
  const supabase = requireSupabase();
  const [{ data: project }, { data: milestones }, { data: conv }] = await Promise.all([
    supabase
      .from('projects')
      .select('*, gig:marketplace_gigs(*)')
      .eq('id', projectId)
      .maybeSingle(),
    supabase
      .from('project_milestones')
      .select('*')
      .eq('project_id', projectId)
      .order('created_at', { ascending: true }),
    supabase
      .from('conversations')
      .select('*')
      .eq('project_id', projectId)
      .maybeSingle(),
  ]);

  return {
    project: (project as Project) ?? null,
    milestones: (milestones as ProjectMilestone[]) ?? [],
    conversationId: conv?.id ?? null,
  };
}

export async function updateProjectStatus(projectId: string, status: ProjectStatus) {
  const supabase = requireSupabase();
  const patch: Record<string, unknown> = { project_status: status };
  if (status === 'Completed') {
    patch.completion_date = new Date().toISOString().slice(0, 10);
  }
  const { error } = await supabase.from('projects').update(patch).eq('id', projectId);
  if (error) throw error;
}

export async function addProjectMilestone(
  projectId: string,
  title: string,
  description: string,
  dueDate?: string
) {
  const supabase = requireSupabase();
  const { error } = await supabase.from('project_milestones').insert({
    project_id: projectId,
    title,
    description: description || null,
    due_date: dueDate || null,
    status: 'Pending',
  });
  if (error) throw error;
}

export async function updateMilestoneStatus(
  milestoneId: string,
  status: MilestoneStatus,
  deliverableNotes?: string
) {
  const supabase = requireSupabase();
  const patch: Record<string, unknown> = { status };
  if (deliverableNotes !== undefined) patch.deliverable_notes = deliverableNotes;
  const { error } = await supabase
    .from('project_milestones')
    .update(patch)
    .eq('id', milestoneId);
  if (error) throw error;
}

export async function fetchMessages(conversationId: string): Promise<Message[]> {
  const supabase = requireSupabase();
  const { data } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });
  return (data as Message[]) ?? [];
}

export async function sendMessage(
  conversationId: string,
  senderId: string,
  body: string
) {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: conversationId,
      sender_id: senderId,
      message_body: body.trim(),
    })
    .select()
    .single();
  if (error) throw error;
  return data as Message;
}

export async function submitReview(input: {
  project_id: string;
  reviewer_id: string;
  reviewed_user_id: string;
  rating: number;
  review_text: string;
}) {
  const supabase = requireSupabase();
  const { error } = await supabase.from('reviews').insert(input);
  if (error) throw error;
}

export async function fetchNotifications(
  userId: string
): Promise<MarketplaceNotification[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20);
  return (data as MarketplaceNotification[]) ?? [];
}

export async function markNotificationRead(id: string) {
  const supabase = requireSupabase();
  await supabase.from('notifications').update({ is_read: true }).eq('id', id);
}

// ---------- BTNA Studio Problem Publication Workflow ----------

export async function fetchAllMarketplaceGigsForAdmin(): Promise<MarketplaceGig[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from('marketplace_gigs')
    .select('*')
    .order('updated_at', { ascending: false });
  return (data as MarketplaceGig[]) ?? [];
}

export async function publishOrUpdateMarketplaceGig(input: {
  id?: string;
  source_problem_id: string;
  source_survey_id: string | null;
  business_id: string;
  published_title: string;
  published_description: string;
  current_workflow_summary: string | null;
  desired_outcome: string | null;
  approved_requirements: MarketplaceGig['approved_requirements'];
  technical_domain: string | null;
  required_skills: string[];
  complexity: 'Low' | 'Medium' | 'High' | null;
  budget_min: number | null;
  budget_max: number | null;
  budget_type: string;
  estimated_duration: string | null;
  work_mode: 'Remote' | 'On-site' | 'Hybrid';
  city: string;
  locality: string;
  business_display_name: string;
  business_industry: string;
  business_verification_status: MarketplaceGig['business_verification_status'];
  publication_status: MarketplaceGig['publication_status'];
  actor_profile_id: string | null;
}) {
  const supabase = requireSupabase();
  const isNowPublished = input.publication_status === 'Published';

  const payload = {
    source_problem_id: input.source_problem_id,
    source_survey_id: input.source_survey_id,
    business_id: input.business_id,
    published_title: input.published_title.trim(),
    published_description: input.published_description.trim(),
    current_workflow_summary: input.current_workflow_summary,
    desired_outcome: input.desired_outcome,
    approved_requirements: input.approved_requirements,
    technical_domain: input.technical_domain,
    required_skills: input.required_skills,
    complexity: input.complexity,
    budget_min: input.budget_min,
    budget_max: input.budget_max,
    budget_type: input.budget_type,
    estimated_duration: input.estimated_duration,
    work_mode: input.work_mode,
    city: input.city,
    locality: input.locality,
    business_display_name: input.business_display_name,
    business_industry: input.business_industry,
    business_verification_status: input.business_verification_status,
    publication_status: input.publication_status,
    published_at: isNowPublished ? new Date().toISOString() : null,
    created_by: input.actor_profile_id,
  };

  const { data: gig, error } = await supabase
    .from('marketplace_gigs')
    .upsert(payload, { onConflict: 'source_problem_id' })
    .select()
    .single();
  if (error) throw error;

  // Keep source problem lifecycle in sync
  const nextLifecycle = isNowPublished
    ? 'Published'
    : input.publication_status === 'Publication Pending'
      ? 'Publication Pending'
      : input.publication_status === 'Archived'
        ? 'Archived'
        : 'Validated';

  await supabase
    .from('problems')
    .update({ lifecycle_status: nextLifecycle })
    .eq('id', input.source_problem_id);

  // Record audit log
  await supabase.from('publication_audit_logs').insert({
    gig_id: gig.id,
    problem_id: input.source_problem_id,
    actor_id: input.actor_profile_id,
    action: isNowPublished ? 'PUBLISHED_TO_MARKETPLACE' : `SET_STATUS_${input.publication_status}`,
    new_status: input.publication_status,
    notes: `Sanitized gig "${input.published_title}"`,
  });

  return gig as MarketplaceGig;
}
