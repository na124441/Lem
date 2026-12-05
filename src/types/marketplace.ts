export type UserRole = 'engineer' | 'business' | 'survey_admin';

export const BUSINESS_VERIFICATION_STATUSES = [
  'Unverified',
  'Pending Verification',
  'Verified',
  'Rejected',
] as const;
export type BusinessVerificationStatus = (typeof BUSINESS_VERIFICATION_STATUSES)[number];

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

export const MARKETPLACE_CATEGORIES = [
  'Web Development',
  'Software Engineering',
  'AI / ML',
  'Data Engineering',
  'Business Automation',
  'Cloud / DevOps',
  'Database Systems',
  'Mobile Development',
  'Hardware / IoT',
  'Cybersecurity',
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
  created_at: string;
  updated_at: string;
}

export interface PortfolioLink {
  title: string;
  url: string;
  description?: string;
}

export interface EngineerProfile {
  user_id: string;
  headline: string | null;
  discipline: string | null;
  experience: string | null;
  proficiency_level: string | null;
  availability: string | null;
  preferred_engagement: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  website_url: string | null;
  resume_path: string | null;
  portfolio_links: PortfolioLink[];
  created_at: string;
  updated_at: string;
}

export interface EngineerSkill {
  id: string;
  engineer_id: string;
  skill_name: string;
  proficiency: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
}

export interface EngineerDirectoryEntry {
  profile: UserProfile;
  engineer: EngineerProfile;
  skills: EngineerSkill[];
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

export interface MarketplaceGig {
  id: string;
  source_problem_id: string | null;
  source_survey_id: string | null;
  business_id: string;
  published_title: string;
  published_description: string;
  current_workflow_summary: string | null;
  desired_outcome: string | null;
  approved_requirements: ApprovedRequirements;
  technical_domain: string | null;
  required_skills: string[];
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
  relevant_experience: string | null;
  portfolio_references: string | null;
  clarifications_needed: string | null;
  proposed_budget: number | null;
  proposed_duration: string | null;
  availability: string | null;
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
  gig?: MarketplaceGig;
  engineer_profile?: UserProfile & { engineer?: EngineerProfile; skills?: EngineerSkill[] };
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

export interface ProjectMilestone {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  status: MilestoneStatus;
  deliverable_path: string | null;
  deliverable_notes: string | null;
  created_at: string;
  updated_at: string;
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
