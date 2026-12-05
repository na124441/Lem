export const BUSINESS_SIZES = ['Micro', 'Small', 'Medium', 'Large', 'Unknown'] as const;
export type BusinessSize = (typeof BUSINESS_SIZES)[number];

export const CONTACT_ROLES = ['Owner', 'Manager', 'Employee', 'Other'] as const;
export type ContactRole = (typeof CONTACT_ROLES)[number];

export const SURVEY_STATUSES = ['In Progress', 'Completed', 'Follow-up Required'] as const;
export type SurveyStatus = (typeof SURVEY_STATUSES)[number];

export const YES_NO_UNKNOWN = ['Yes', 'No', 'Unknown'] as const;
export type YesNoUnknown = (typeof YES_NO_UNKNOWN)[number];

export const TECHNOLOGY_TAGS = [
  'Microsoft Excel',
  'Google Sheets',
  'Tally',
  'ERP',
  'CRM',
  'WhatsApp Business',
  'Custom Software',
  'Cloud Services',
  'Website / E-commerce',
  'Accounting Software',
  'Other',
] as const;
export type TechnologyTag = (typeof TECHNOLOGY_TAGS)[number];

export const PROBLEM_FREQUENCIES = ['Daily', 'Weekly', 'Monthly', 'Occasionally'] as const;
export type ProblemFrequency = (typeof PROBLEM_FREQUENCIES)[number];

export const PROBLEM_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'] as const;
export type ProblemPriority = (typeof PROBLEM_PRIORITIES)[number];

export const VALUE_BASES = ['actual', 'estimate', 'unknown'] as const;
export type ValueBasis = (typeof VALUE_BASES)[number];

export const ENGAGEMENT_MODELS = [
  'One-time project',
  'Hourly technical assistance',
  'Monthly maintenance',
  'Ongoing development',
  'Unknown',
] as const;
export type EngagementModel = (typeof ENGAGEMENT_MODELS)[number];

export const TECHNICAL_DOMAINS = [
  'Web Development',
  'Backend Engineering',
  'AI / ML',
  'Data Engineering',
  'Automation',
  'Cloud / DevOps',
  'Networking',
  'Database Engineering',
  'Mobile Applications',
  'Hardware / IoT',
  'Cybersecurity',
  'Other',
] as const;
export type TechnicalDomain = (typeof TECHNICAL_DOMAINS)[number];

export const COMPLEXITY_LEVELS = ['Low', 'Medium', 'High'] as const;
export type ComplexityLevel = (typeof COMPLEXITY_LEVELS)[number];

export const FEASIBILITY_STATUSES = [
  'Not Evaluated',
  'Needs Research',
  'Feasible',
  'Infeasible',
] as const;
export type FeasibilityStatus = (typeof FEASIBILITY_STATUSES)[number];

export const FOLLOWUP_STATUSES = [
  'Not Required',
  'Pending',
  'Contacted',
  'Interested',
  'Proposal Sent',
  'Closed',
] as const;
export type FollowupStatus = (typeof FOLLOWUP_STATUSES)[number];

export const KP2_LOCALITIES = [
  'Knowledge Park 2 (KP2)',
  'Knowledge Park 1 (KP1)',
  'Knowledge Park 3 (KP3)',
  'Alpha 1 / Alpha 2',
  'Beta 1 / Beta 2',
  'Pari Chowk',
  'Gamma / Delta',
  'Other Greater Noida',
] as const;

export const INDUSTRIES = [
  'Retail & Kirana',
  'Food & Beverage / Cafe',
  'Healthcare & Pharmacy',
  'Printing & Stationery',
  'Hospitality & Student Housing',
  'Coaching & Education',
  'IT & Electronics Repair',
  'Logistics & Courier',
  'Manufacturing & Fabrication',
  'Real Estate & Property',
  'Professional Services',
  'Other',
] as const;

export interface Business {
  id: string;
  business_code: string;
  business_name: string;
  industry: string;
  business_size: BusinessSize;
  address: string;
  locality: string;
  website: string | null;
  contact_number: string;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Contact {
  id: string;
  business_id: string;
  contact_name: string;
  role: ContactRole;
  designation: string | null;
  contact_number: string | null;
  created_at: string;
  updated_at?: string;
}

export interface OperationsData {
  primaryProducts: string;
  employeeCount: number | null;
  dailyOperations: string[];
  repetitiveManualActivities: string[];
  mostTimeConsuming: string;
  externalRelationships: string;
  mostDifficultOperations: string;
  additionalNotes: string;
}

export interface TechnologyData {
  usesBusinessSoftware: YesNoUnknown;
  usesBusinessSoftwareTools?: string;
  maintainsExcel: YesNoUnknown;
  maintainsExcelTools?: string;
  hasWebsite: YesNoUnknown;
  hasWebsiteTools?: string;
  usesCloud: YesNoUnknown;
  usesCloudTools?: string;
  hasAutomatedWorkflows: YesNoUnknown;
  hasAutomatedWorkflowsTools?: string;
  hasInternalIT: YesNoUnknown;
  hasInternalITTools?: string;
  outsourcedTech: YesNoUnknown;
  outsourcedTechTools?: string;
  selectedTags: TechnologyTag[];
}

export interface CommercialData {
  interestedInProposal: YesNoUnknown;
  willingToWorkWithStudents: YesNoUnknown;
  preferredEngagement: EngagementModel;
  interestedInPaidPilot: 'Yes' | 'No' | 'Maybe' | 'Unknown';
  decisionMaker: string;
  desiredTimeline: string;
  followupPermission: boolean;
  followupContactPreference: string;
  followupStatus: FollowupStatus;
  nextFollowupDate?: string | null;
}

export interface Survey {
  id: string;
  business_id: string;
  contact_id: string | null;
  survey_date: string;
  survey_area: string | null;
  surveyor_id: string | null;
  status: SurveyStatus;
  operations_data: OperationsData;
  technology_data: TechnologyData;
  commercial_data: CommercialData;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Problem {
  id: string;
  problem_code: string;
  business_id: string;
  survey_id: string;
  title: string;
  description: string;
  current_workflow: string | null;
  existing_tools: string[];
  frequency: ProblemFrequency;
  employees_affected: number | null;
  time_consumed: string | null;
  error_frequency: string | null;
  impact: string | null;
  desired_outcome: string | null;
  existing_workaround: string | null;
  priority: ProblemPriority;
  surveyor_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProblemFinancial {
  id: string;
  problem_id: string;
  time_per_occurrence_mins: number | null;
  occurrences_count: number | null;
  occurrences_unit: 'day' | 'week' | 'month' | null;
  employees_affected: number | null;
  estimated_labor_cost: number | null;
  reported_loss: number | null;
  reported_loss_basis: ValueBasis;
  estimated_loss: number | null;
  estimated_loss_basis: ValueBasis;
  previous_attempts: string | null;
  previous_spending: number | null;
  previous_spending_basis: ValueBasis;
  proposed_budget: number | null;
  proposed_budget_basis: ValueBasis;
  preferred_engagement: EngagementModel | null;
  created_at: string;
  updated_at: string;
}

export interface Opportunity {
  id: string;
  problem_id: string;
  proposed_solution: string | null;
  technical_domain: TechnicalDomain | null;
  required_skills: string[];
  complexity: ComplexityLevel | null;
  estimated_duration: string | null;
  hardware_requirements: string | null;
  external_dependencies: string | null;
  data_availability: string | null;
  integration_requirements: string | null;
  quality_requirements: string | null;
  testing_requirements: string | null;
  documentation_requirements: string | null;
  feasibility_status: FeasibilityStatus;
  is_promoted_gig: boolean;
  created_at: string;
  updated_at: string;
}

export interface Followup {
  id: string;
  business_id: string;
  survey_id: string;
  contact_person: string | null;
  followup_permission: boolean;
  contact_preference: string | null;
  followup_status: FollowupStatus;
  next_followup_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// Composite draft used by the 8-step BTNA survey wizard
export interface SurveyProblemDraft {
  id: string;
  problem_code: string;
  title: string;
  description: string;
  current_workflow: string;
  existing_tools: string[];
  frequency: ProblemFrequency;
  employees_affected: number | null;
  time_consumed: string;
  error_frequency: string;
  impact: string;
  desired_outcome: string;
  existing_workaround: string;
  priority: ProblemPriority;
  surveyor_notes: string;
  financial: Omit<ProblemFinancial, 'id' | 'problem_id' | 'created_at' | 'updated_at'>;
  opportunity: Omit<Opportunity, 'id' | 'problem_id' | 'created_at' | 'updated_at'>;
}

export interface SurveyDraft {
  id: string;
  currentStep: number;
  existingBusinessId: string | null;
  businessCode: string;
  businessName: string;
  industry: string;
  address: string;
  locality: string;
  businessSize: BusinessSize;
  website: string;
  contactNumber: string;
  contactPerson: string;
  contactRole: ContactRole;
  designation: string;
  surveyDate: string;
  surveyArea: string;
  surveyStatus: SurveyStatus;
  operations: OperationsData;
  technology: TechnologyData;
  problems: SurveyProblemDraft[];
  commercial: CommercialData;
  generalNotes: string;
  updatedAt: string;
}

export type SyncEntityType =
  | 'business'
  | 'contact'
  | 'survey'
  | 'problem'
  | 'problem_financial'
  | 'opportunity'
  | 'followup';

export interface SyncQueueItem {
  id: string;
  entityType: SyncEntityType;
  entityId: string;
  action: 'upsert' | 'delete';
  payload: unknown;
  attempts: number;
  lastError: string | null;
  createdAt: string;
}

export type SyncState = 'synced' | 'syncing' | 'pending' | 'offline' | 'error' | 'local-only';
