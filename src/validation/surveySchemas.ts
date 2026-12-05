import { z } from 'zod';
import {
  BUSINESS_SIZES,
  COMPLEXITY_LEVELS,
  CONTACT_ROLES,
  ENGAGEMENT_MODELS,
  FEASIBILITY_STATUSES,
  FOLLOWUP_STATUSES,
  PROBLEM_FREQUENCIES,
  PROBLEM_PRIORITIES,
  SURVEY_STATUSES,
  TECHNICAL_DOMAINS,
  TECHNOLOGY_TAGS,
  VALUE_BASES,
  YES_NO_UNKNOWN,
} from '@/types/lem';
import { isValidPhone } from '@/lib/utils';

export const businessIdentificationSchema = z.object({
  businessCode: z.string().min(3, 'Business ID is required'),
  businessName: z.string().trim().min(2, 'Business name is required (min 2 chars)'),
  industry: z.string().trim().min(2, 'Industry is required'),
  address: z.string().trim().min(3, 'Business address is required'),
  locality: z.string().trim().min(2, 'Locality / sector is required'),
  businessSize: z.enum(BUSINESS_SIZES),
  website: z
    .string()
    .trim()
    .refine(
      (val) => !val || /^https?:\/\/.+/i.test(val) || /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(val),
      'Enter a valid URL (e.g. https://example.com)'
    ),
  contactNumber: z
    .string()
    .trim()
    .refine((val) => isValidPhone(val), 'Enter a valid 10–15 digit phone number'),
  contactPerson: z.string().trim().min(2, 'Contact person name is required'),
  contactRole: z.enum(CONTACT_ROLES),
  designation: z.string().trim(),
  surveyDate: z.string().min(1, 'Survey date is required'),
  surveyArea: z.string().trim(),
  surveyStatus: z.enum(SURVEY_STATUSES),
});

export const operationsSchema = z.object({
  primaryProducts: z.string().trim(),
  employeeCount: z.number().int().min(0).nullable(),
  dailyOperations: z.array(z.string()),
  repetitiveManualActivities: z.array(z.string()),
  mostTimeConsuming: z.string().trim(),
  externalRelationships: z.string().trim(),
  mostDifficultOperations: z.string().trim(),
  additionalNotes: z.string().trim(),
});

export const technologySchema = z.object({
  usesBusinessSoftware: z.enum(YES_NO_UNKNOWN),
  usesBusinessSoftwareTools: z.string().optional(),
  maintainsExcel: z.enum(YES_NO_UNKNOWN),
  maintainsExcelTools: z.string().optional(),
  hasWebsite: z.enum(YES_NO_UNKNOWN),
  hasWebsiteTools: z.string().optional(),
  usesCloud: z.enum(YES_NO_UNKNOWN),
  usesCloudTools: z.string().optional(),
  hasAutomatedWorkflows: z.enum(YES_NO_UNKNOWN),
  hasAutomatedWorkflowsTools: z.string().optional(),
  hasInternalIT: z.enum(YES_NO_UNKNOWN),
  hasInternalITTools: z.string().optional(),
  outsourcedTech: z.enum(YES_NO_UNKNOWN),
  outsourcedTechTools: z.string().optional(),
  selectedTags: z.array(z.enum(TECHNOLOGY_TAGS)),
});

export const financialSchema = z.object({
  time_per_occurrence_mins: z.number().min(0).nullable(),
  occurrences_count: z.number().min(0).nullable(),
  occurrences_unit: z.enum(['day', 'week', 'month']).nullable(),
  employees_affected: z.number().int().min(0).nullable(),
  estimated_labor_cost: z.number().min(0).nullable(),
  reported_loss: z.number().min(0).nullable(),
  reported_loss_basis: z.enum(VALUE_BASES),
  estimated_loss: z.number().min(0).nullable(),
  estimated_loss_basis: z.enum(VALUE_BASES),
  previous_attempts: z.string().nullable(),
  previous_spending: z.number().min(0).nullable(),
  previous_spending_basis: z.enum(VALUE_BASES),
  proposed_budget: z.number().min(0).nullable(),
  proposed_budget_basis: z.enum(VALUE_BASES),
  preferred_engagement: z.enum(ENGAGEMENT_MODELS).nullable(),
});

export const opportunitySchema = z.object({
  proposed_solution: z.string().nullable(),
  technical_domain: z.enum(TECHNICAL_DOMAINS).nullable(),
  required_skills: z.array(z.string()),
  complexity: z.enum(COMPLEXITY_LEVELS).nullable(),
  estimated_duration: z.string().nullable(),
  hardware_requirements: z.string().nullable(),
  external_dependencies: z.string().nullable(),
  data_availability: z.string().nullable(),
  integration_requirements: z.string().nullable(),
  quality_requirements: z.string().nullable(),
  testing_requirements: z.string().nullable(),
  documentation_requirements: z.string().nullable(),
  feasibility_status: z.enum(FEASIBILITY_STATUSES),
  is_promoted_gig: z.boolean(),
});

export const problemDraftSchema = z.object({
  id: z.string(),
  problem_code: z.string().min(2),
  title: z.string().trim().min(3, 'Problem title is required'),
  description: z.string().trim().min(5, 'Problem description is required'),
  current_workflow: z.string(),
  existing_tools: z.array(z.string()),
  frequency: z.enum(PROBLEM_FREQUENCIES),
  employees_affected: z.number().int().min(0).nullable(),
  time_consumed: z.string(),
  error_frequency: z.string(),
  impact: z.string(),
  desired_outcome: z.string(),
  existing_workaround: z.string(),
  priority: z.enum(PROBLEM_PRIORITIES),
  surveyor_notes: z.string(),
  financial: financialSchema,
  opportunity: opportunitySchema,
});

export const commercialSchema = z.object({
  interestedInProposal: z.enum(YES_NO_UNKNOWN),
  willingToWorkWithStudents: z.enum(YES_NO_UNKNOWN),
  preferredEngagement: z.enum(ENGAGEMENT_MODELS),
  interestedInPaidPilot: z.enum(['Yes', 'No', 'Maybe', 'Unknown']),
  decisionMaker: z.string().trim(),
  desiredTimeline: z.string().trim(),
  followupPermission: z.boolean(),
  followupContactPreference: z.string().trim(),
  followupStatus: z.enum(FOLLOWUP_STATUSES),
  nextFollowupDate: z.string().nullable().optional(),
});
