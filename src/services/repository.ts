import { getDb } from '@/db/indexedDb';
import { getSupabaseClient } from '@/db/supabaseClient';
import { enqueueSync, flushSyncQueue } from '@/services/syncService';
import {
  generateBusinessCode,
  generateProblemCode,
  generateUuid,
  isSameLocalDay,
  normalizePhone,
} from '@/lib/utils';
import type {
  Business,
  Contact,
  Followup,
  FollowupStatus,
  Opportunity,
  Problem,
  ProblemFinancial,
  Survey,
  SurveyDraft,
  SurveyProblemDraft,
} from '@/types/lem';

export function createEmptyProblemDraft(index = 0): SurveyProblemDraft {
  return {
    id: generateUuid(),
    problem_code: generateProblemCode(index),
    title: '',
    description: '',
    current_workflow: '',
    existing_tools: [],
    frequency: 'Daily',
    employees_affected: null,
    time_consumed: '',
    error_frequency: '',
    impact: '',
    desired_outcome: '',
    existing_workaround: '',
    priority: 'Medium',
    surveyor_notes: '',
    financial: {
      time_per_occurrence_mins: null,
      occurrences_count: null,
      occurrences_unit: 'day',
      employees_affected: null,
      estimated_labor_cost: null,
      reported_loss: null,
      reported_loss_basis: 'unknown',
      estimated_loss: null,
      estimated_loss_basis: 'unknown',
      previous_attempts: null,
      previous_spending: null,
      previous_spending_basis: 'unknown',
      proposed_budget: null,
      proposed_budget_basis: 'unknown',
      preferred_engagement: 'Unknown',
    },
    opportunity: {
      proposed_solution: null,
      technical_domain: null,
      required_skills: [],
      complexity: null,
      estimated_duration: null,
      hardware_requirements: null,
      external_dependencies: null,
      data_availability: null,
      integration_requirements: null,
      quality_requirements: null,
      testing_requirements: null,
      documentation_requirements: null,
      feasibility_status: 'Not Evaluated',
      is_promoted_gig: false,
    },
  };
}

export function createEmptySurveyDraft(
  existingBusiness?: Business,
  existingCount = 0
): SurveyDraft {
  return {
    id: generateUuid(),
    currentStep: 0,
    existingBusinessId: existingBusiness?.id ?? null,
    businessCode: existingBusiness?.business_code ?? generateBusinessCode(existingCount),
    businessName: existingBusiness?.business_name ?? '',
    industry: existingBusiness?.industry ?? 'Retail & Kirana',
    address: existingBusiness?.address ?? '',
    locality: existingBusiness?.locality ?? 'Knowledge Park 2 (KP2)',
    businessSize: existingBusiness?.business_size ?? 'Small',
    website: existingBusiness?.website ?? '',
    contactNumber: existingBusiness?.contact_number ?? '',
    contactPerson: '',
    contactRole: 'Owner',
    designation: '',
    surveyDate: new Date().toISOString().slice(0, 16),
    surveyArea: 'Knowledge Park 2 (KP2)',
    surveyStatus: 'In Progress',
    operations: {
      primaryProducts: '',
      employeeCount: null,
      dailyOperations: [],
      repetitiveManualActivities: [],
      mostTimeConsuming: '',
      externalRelationships: '',
      mostDifficultOperations: '',
      additionalNotes: '',
    },
    technology: {
      usesBusinessSoftware: 'Unknown',
      usesBusinessSoftwareTools: '',
      maintainsExcel: 'Unknown',
      maintainsExcelTools: '',
      hasWebsite: 'Unknown',
      hasWebsiteTools: '',
      usesCloud: 'Unknown',
      usesCloudTools: '',
      hasAutomatedWorkflows: 'Unknown',
      hasAutomatedWorkflowsTools: '',
      hasInternalIT: 'Unknown',
      hasInternalITTools: '',
      outsourcedTech: 'Unknown',
      outsourcedTechTools: '',
      selectedTags: [],
    },
    problems: [],
    commercial: {
      interestedInProposal: 'Unknown',
      willingToWorkWithStudents: 'Unknown',
      preferredEngagement: 'Unknown',
      interestedInPaidPilot: 'Unknown',
      decisionMaker: '',
      desiredTimeline: '',
      followupPermission: false,
      followupContactPreference: 'WhatsApp',
      followupStatus: 'Not Required',
      nextFollowupDate: null,
    },
    generalNotes: '',
    updatedAt: new Date().toISOString(),
  };
}

export async function getAllData() {
  const db = await getDb();
  const [
    businesses,
    contacts,
    surveys,
    problems,
    financials,
    opportunities,
    followups,
    drafts,
  ] = await Promise.all([
    db.getAll('businesses'),
    db.getAll('contacts'),
    db.getAll('surveys'),
    db.getAll('problems'),
    db.getAll('problem_financials'),
    db.getAll('opportunities'),
    db.getAll('followups'),
    db.getAll('drafts'),
  ]);

  return {
    businesses,
    contacts,
    surveys,
    problems,
    financials,
    opportunities,
    followups,
    drafts,
  };
}

export async function saveDraft(draft: SurveyDraft): Promise<void> {
  const db = await getDb();
  await db.put('drafts', {
    ...draft,
    updatedAt: new Date().toISOString(),
  });
}

export async function getDraft(id: string): Promise<SurveyDraft | undefined> {
  const db = await getDb();
  return db.get('drafts', id);
}

export async function deleteDraft(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('drafts', id);
}

export async function submitSurveyDraft(
  draft: SurveyDraft,
  finalStatus: Survey['status'] = draft.surveyStatus
): Promise<{ businessId: string; surveyId: string }> {
  const db = await getDb();
  const now = new Date().toISOString();

  const supabase = getSupabaseClient();
  let surveyorId: string | null = null;
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    surveyorId = data.user?.id ?? null;
  }

  const businessId = draft.existingBusinessId ?? generateUuid();
  const existingBusiness = draft.existingBusinessId
    ? await db.get('businesses', draft.existingBusinessId)
    : undefined;

  const business: Business = {
    id: businessId,
    business_code: draft.businessCode,
    business_name: draft.businessName.trim(),
    industry: draft.industry,
    business_size: draft.businessSize,
    address: draft.address.trim(),
    locality: draft.locality,
    website: draft.website.trim() || null,
    contact_number: normalizePhone(draft.contactNumber),
    created_by: existingBusiness?.created_by ?? surveyorId,
    created_at: existingBusiness?.created_at ?? now,
    updated_at: now,
  };

  const contactId = generateUuid();
  const contact: Contact = {
    id: contactId,
    business_id: businessId,
    contact_name: draft.contactPerson.trim(),
    role: draft.contactRole,
    designation: draft.designation.trim() || null,
    contact_number: normalizePhone(draft.contactNumber),
    created_at: now,
    updated_at: now,
  };

  const surveyId = generateUuid();
  const survey: Survey = {
    id: surveyId,
    business_id: businessId,
    contact_id: contactId,
    survey_date: draft.surveyDate
      ? new Date(draft.surveyDate).toISOString()
      : now,
    survey_area: draft.surveyArea.trim() || draft.locality,
    surveyor_id: surveyorId,
    status: finalStatus,
    operations_data: draft.operations,
    technology_data: draft.technology,
    commercial_data: draft.commercial,
    notes: draft.generalNotes.trim() || null,
    created_at: now,
    updated_at: now,
  };

  const problemsToSave: Problem[] = [];
  const financialsToSave: ProblemFinancial[] = [];
  const opportunitiesToSave: Opportunity[] = [];

  for (const p of draft.problems) {
    if (!p.title.trim() && !p.description.trim()) continue;
    const problemId = p.id || generateUuid();

    problemsToSave.push({
      id: problemId,
      problem_code: p.problem_code,
      business_id: businessId,
      survey_id: surveyId,
      title: p.title.trim() || 'Untitled Operational Problem',
      description: p.description.trim() || 'No description recorded',
      current_workflow: p.current_workflow.trim() || null,
      existing_tools: p.existing_tools,
      frequency: p.frequency,
      employees_affected: p.employees_affected,
      time_consumed: p.time_consumed.trim() || null,
      error_frequency: p.error_frequency.trim() || null,
      impact: p.impact.trim() || null,
      desired_outcome: p.desired_outcome.trim() || null,
      existing_workaround: p.existing_workaround.trim() || null,
      priority: p.priority,
      surveyor_notes: p.surveyor_notes.trim() || null,
      created_at: now,
      updated_at: now,
    });

    financialsToSave.push({
      id: generateUuid(),
      problem_id: problemId,
      ...p.financial,
      created_at: now,
      updated_at: now,
    });

    opportunitiesToSave.push({
      id: generateUuid(),
      problem_id: problemId,
      ...p.opportunity,
      created_at: now,
      updated_at: now,
    });
  }

  const followup: Followup = {
    id: generateUuid(),
    business_id: businessId,
    survey_id: surveyId,
    contact_person: draft.contactPerson.trim() || null,
    followup_permission: draft.commercial.followupPermission,
    contact_preference: draft.commercial.followupContactPreference || null,
    followup_status: draft.commercial.followupPermission
      ? draft.commercial.followupStatus
      : 'Not Required',
    next_followup_date: draft.commercial.nextFollowupDate ?? null,
    notes: draft.generalNotes.trim() || null,
    created_at: now,
    updated_at: now,
  };

  // Persist atomically in IndexedDB
  const tx = db.transaction(
    [
      'businesses',
      'contacts',
      'surveys',
      'problems',
      'problem_financials',
      'opportunities',
      'followups',
      'drafts',
    ],
    'readwrite'
  );

  await tx.objectStore('businesses').put(business);
  await tx.objectStore('contacts').put(contact);
  await tx.objectStore('surveys').put(survey);

  for (const prob of problemsToSave) await tx.objectStore('problems').put(prob);
  for (const fin of financialsToSave) await tx.objectStore('problem_financials').put(fin);
  for (const opp of opportunitiesToSave) await tx.objectStore('opportunities').put(opp);

  await tx.objectStore('followups').put(followup);
  await tx.objectStore('drafts').delete(draft.id);
  await tx.done;

  // Enqueue for background Supabase sync
  await enqueueSync('business', business.id, 'upsert', business);
  await enqueueSync('contact', contact.id, 'upsert', contact);
  await enqueueSync('survey', survey.id, 'upsert', survey);
  for (const prob of problemsToSave) {
    await enqueueSync('problem', prob.id, 'upsert', prob);
  }
  for (const fin of financialsToSave) {
    await enqueueSync('problem_financial', fin.id, 'upsert', fin);
  }
  for (const opp of opportunitiesToSave) {
    await enqueueSync('opportunity', opp.id, 'upsert', opp);
  }
  await enqueueSync('followup', followup.id, 'upsert', followup);

  // Attempt immediate background flush if online & authenticated
  void flushSyncQueue();

  return { businessId, surveyId };
}

export async function togglePromoteGig(opportunityId: string): Promise<Opportunity | null> {
  const db = await getDb();
  const opp = await db.get('opportunities', opportunityId);
  if (!opp) return null;
  const updated: Opportunity = {
    ...opp,
    is_promoted_gig: !opp.is_promoted_gig,
    updated_at: new Date().toISOString(),
  };
  await db.put('opportunities', updated);
  await enqueueSync('opportunity', updated.id, 'upsert', updated);
  void flushSyncQueue();
  return updated;
}

export async function updateFollowupStatus(
  followupId: string,
  status: FollowupStatus
): Promise<Followup | null> {
  const db = await getDb();
  const f = await db.get('followups', followupId);
  if (!f) return null;
  const updated: Followup = {
    ...f,
    followup_status: status,
    updated_at: new Date().toISOString(),
  };
  await db.put('followups', updated);
  await enqueueSync('followup', updated.id, 'upsert', updated);
  void flushSyncQueue();
  return updated;
}

export async function computeDashboardMetrics() {
  const { businesses, surveys, problems, opportunities, followups } = await getAllData();

  const today = new Date();
  const totalBusinesses = businesses.length;
  const surveyedToday = surveys.filter((s) => isSameLocalDay(s.survey_date, today)).length;
  const totalProblems = problems.length;
  const highPriorityProblems = problems.filter(
    (p) => p.priority === 'High' || p.priority === 'Critical'
  ).length;
  const potentialOpportunities = opportunities.filter(
    (o) => o.feasibility_status !== 'Infeasible' && (o.proposed_solution || o.technical_domain)
  ).length;
  const interestedInProposals = surveys.filter(
    (s) => s.commercial_data?.interestedInProposal === 'Yes'
  ).length;
  const pendingFollowups = followups.filter(
    (f) => f.followup_permission && f.followup_status !== 'Closed' && f.followup_status !== 'Not Required'
  ).length;
  const completedSurveys = surveys.filter((s) => s.status === 'Completed').length;
  const completionRate =
    surveys.length > 0 ? Math.round((completedSurveys / surveys.length) * 100) : 0;

  return {
    totalBusinesses,
    surveyedToday,
    totalProblems,
    highPriorityProblems,
    potentialOpportunities,
    interestedInProposals,
    pendingFollowups,
    completedSurveys,
    totalSurveys: surveys.length,
    completionRate,
  };
}

export async function seedDevelopmentData(): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString();
  const fiveDaysAgo = new Date(Date.now() - 5 * 86400000).toISOString();

  const businesses: Business[] = [
    {
      id: '11111111-1111-4111-8111-111111111101',
      business_code: 'KP2-BIZ-001',
      business_name: 'Sharda Medicos & Diagnostics',
      industry: 'Healthcare & Pharmacy',
      business_size: 'Small',
      address: 'Plot 14, Ground Floor, Near IIMT Gate, Knowledge Park 2',
      locality: 'Knowledge Park 2 (KP2)',
      website: 'https://shardamedicos.example.in',
      contact_number: '+919811223344',
      created_at: twoDaysAgo,
      updated_at: twoDaysAgo,
    },
    {
      id: '11111111-1111-4111-8111-111111111102',
      business_code: 'KP2-BIZ-002',
      business_name: 'CampusPrint & Binding Hub',
      industry: 'Printing & Stationery',
      business_size: 'Micro',
      address: 'Shop 7, Institutional Market, Knowledge Park 2',
      locality: 'Knowledge Park 2 (KP2)',
      website: null,
      contact_number: '+919876543210',
      created_at: now,
      updated_at: now,
    },
    {
      id: '11111111-1111-4111-8111-111111111103',
      business_code: 'KP2-BIZ-003',
      business_name: 'Galgotia Residency & PG',
      industry: 'Hospitality & Student Housing',
      business_size: 'Medium',
      address: 'Plot 22, Block B, Knowledge Park 2',
      locality: 'Knowledge Park 2 (KP2)',
      website: 'https://galgotiaresidency.example.in',
      contact_number: '+919910011223',
      created_at: fiveDaysAgo,
      updated_at: fiveDaysAgo,
    },
  ];

  const contacts: Contact[] = [
    {
      id: '22222222-2222-4222-8222-222222222201',
      business_id: businesses[0].id,
      contact_name: 'Rajesh Sharma',
      role: 'Owner',
      designation: 'Managing Proprietor',
      contact_number: '+919811223344',
      created_at: twoDaysAgo,
    },
    {
      id: '22222222-2222-4222-8222-222222222202',
      business_id: businesses[1].id,
      contact_name: 'Amit Verma',
      role: 'Owner',
      designation: 'Founder',
      contact_number: '+919876543210',
      created_at: now,
    },
    {
      id: '22222222-2222-4222-8222-222222222203',
      business_id: businesses[2].id,
      contact_name: 'Sunita Nair',
      role: 'Manager',
      designation: 'Operations Manager',
      contact_number: '+919910011223',
      created_at: fiveDaysAgo,
    },
  ];

  const surveys: Survey[] = [
    {
      id: '33333333-3333-4333-8333-333333333301',
      business_id: businesses[0].id,
      contact_id: contacts[0].id,
      survey_date: twoDaysAgo,
      survey_area: 'KP2 Main Institutional Road',
      surveyor_id: null,
      status: 'Completed',
      operations_data: {
        primaryProducts: 'Prescription medicines, diagnostic sample collection, OTC supplies',
        employeeCount: 6,
        dailyOperations: ['Counter billing', 'Supplier restocking', 'Expiry checks'],
        repetitiveManualActivities: [
          'Manual expiry date checking across shelves',
          'WhatsApp supplier order reconciliation',
        ],
        mostTimeConsuming: 'Reconciling distributor invoices with stock',
        externalRelationships: '4 wholesale pharma distributors in Noida Sector 18',
        mostDifficultOperations: 'Tracking near-expiry batches and credit customers',
        additionalNotes: 'Peak rush between 6 PM and 9 PM',
      },
      technology_data: {
        usesBusinessSoftware: 'Yes',
        usesBusinessSoftwareTools: 'Tally Prime',
        maintainsExcel: 'Yes',
        maintainsExcelTools: 'Microsoft Excel',
        hasWebsite: 'No',
        usesCloud: 'No',
        hasAutomatedWorkflows: 'No',
        hasInternalIT: 'No',
        outsourcedTech: 'Yes',
        outsourcedTechTools: 'Local Tally support vendor',
        selectedTags: ['Tally', 'Microsoft Excel', 'WhatsApp Business', 'Accounting Software'],
      },
      commercial_data: {
        interestedInProposal: 'Yes',
        willingToWorkWithStudents: 'Yes',
        preferredEngagement: 'One-time project',
        interestedInPaidPilot: 'Yes',
        decisionMaker: 'Rajesh Sharma (Owner)',
        desiredTimeline: 'Within 1 month',
        followupPermission: true,
        followupContactPreference: 'WhatsApp',
        followupStatus: 'Interested',
      },
      notes: 'Very receptive to a lightweight expiry-alert & invoice-OCR tool.',
      created_at: twoDaysAgo,
      updated_at: twoDaysAgo,
    },
    {
      id: '33333333-3333-4333-8333-333333333302',
      business_id: businesses[1].id,
      contact_id: contacts[1].id,
      survey_date: now,
      survey_area: 'KP2 Institutional Market',
      surveyor_id: null,
      status: 'Follow-up Required',
      operations_data: {
        primaryProducts: 'Thesis printing, spiral binding, CAD plotting, lamination',
        employeeCount: 3,
        dailyOperations: ['WhatsApp file intake', 'Printing & binding', 'UPI payment tracking'],
        repetitiveManualActivities: [
          'Downloading student PDFs from WhatsApp & renaming',
          'Calculating page counts manually',
        ],
        mostTimeConsuming: 'Sorting print jobs during exam weeks',
        externalRelationships: 'Paper wholesalers in Chawri Bazar',
        mostDifficultOperations: 'Queue management and unpaid pending pickups',
        additionalNotes: 'Overwhelmed during semester submissions',
      },
      technology_data: {
        usesBusinessSoftware: 'No',
        maintainsExcel: 'No',
        hasWebsite: 'No',
        usesCloud: 'Yes',
        usesCloudTools: 'Google Drive & Sheets',
        hasAutomatedWorkflows: 'No',
        hasInternalIT: 'No',
        outsourcedTech: 'No',
        selectedTags: ['WhatsApp Business', 'Google Sheets'],
      },
      commercial_data: {
        interestedInProposal: 'Yes',
        willingToWorkWithStudents: 'Yes',
        preferredEngagement: 'One-time project',
        interestedInPaidPilot: 'Maybe',
        decisionMaker: 'Amit Verma (Owner)',
        desiredTimeline: 'Before next semester exams',
        followupPermission: true,
        followupContactPreference: 'Phone Call',
        followupStatus: 'Pending',
      },
      notes: 'Needs a QR-based print job upload & auto-page-count estimator.',
      created_at: now,
      updated_at: now,
    },
    {
      id: '33333333-3333-4333-8333-333333333303',
      business_id: businesses[2].id,
      contact_id: contacts[2].id,
      survey_date: fiveDaysAgo,
      survey_area: 'KP2 Block B',
      surveyor_id: null,
      status: 'Completed',
      operations_data: {
        primaryProducts: 'Student hostel accommodation & mess catering (180 beds)',
        employeeCount: 14,
        dailyOperations: ['Rent collection', 'Mess attendance', 'Maintenance tickets'],
        repetitiveManualActivities: [
          'Sending monthly rent reminders on WhatsApp',
          'Tracking maintenance complaints in paper register',
        ],
        mostTimeConsuming: 'Monthly fee reconciliation across UPI and cash',
        externalRelationships: 'Grocery vendors, laundry contractor',
        mostDifficultOperations: 'Tracking pending dues and room-wise electricity meter readings',
        additionalNotes: 'Management wants digital receipts',
      },
      technology_data: {
        usesBusinessSoftware: 'No',
        maintainsExcel: 'Yes',
        maintainsExcelTools: 'Microsoft Excel & Google Sheets',
        hasWebsite: 'Yes',
        hasWebsiteTools: 'Static brochure site',
        usesCloud: 'Yes',
        usesCloudTools: 'Google Workspace',
        hasAutomatedWorkflows: 'No',
        hasInternalIT: 'No',
        outsourcedTech: 'Yes',
        outsourcedTechTools: 'Freelance web designer',
        selectedTags: ['Microsoft Excel', 'Google Sheets', 'WhatsApp Business', 'Website / E-commerce'],
      },
      commercial_data: {
        interestedInProposal: 'Yes',
        willingToWorkWithStudents: 'Yes',
        preferredEngagement: 'Monthly maintenance',
        interestedInPaidPilot: 'Yes',
        decisionMaker: 'Director + Operations Manager',
        desiredTimeline: '2-3 months',
        followupPermission: true,
        followupContactPreference: 'Email & WhatsApp',
        followupStatus: 'Proposal Sent',
      },
      notes: 'Strong candidate for a hostel rent + maintenance portal.',
      created_at: fiveDaysAgo,
      updated_at: fiveDaysAgo,
    },
  ];

  const problems: Problem[] = [
    {
      id: '44444444-4444-4444-8444-444444444401',
      problem_code: 'PRB-001',
      business_id: businesses[0].id,
      survey_id: surveys[0].id,
      title: 'Manual Expiry & Stock Invoice Reconciliation',
      description:
        'Staff manually check medicine strips and re-enter distributor PDF/paper invoices into Tally, leading to missed return windows for expired stock.',
      current_workflow:
        'Distributor sends paper/PDF bill -> staff types line items into Tally -> monthly physical shelf check for expiry.',
      existing_tools: ['Tally', 'Microsoft Excel'],
      frequency: 'Daily',
      employees_affected: 3,
      time_consumed: '2.5 hours/day',
      error_frequency: '5-8 billing or expiry misses/month',
      impact: 'Direct inventory write-offs on expired medicines and delayed counter service.',
      desired_outcome: 'Automated invoice scan into stock ledger + 60-day expiry alerts.',
      existing_workaround: 'Highlighting near-expiry boxes with marker pens.',
      priority: 'High',
      surveyor_notes: 'High ROI if OCR + Tally/CSV export works reliably.',
      created_at: twoDaysAgo,
      updated_at: twoDaysAgo,
    },
    {
      id: '44444444-4444-4444-8444-444444444402',
      problem_code: 'PRB-002',
      business_id: businesses[1].id,
      survey_id: surveys[1].id,
      title: 'Chaotic WhatsApp Print Queue & Manual Pricing',
      description:
        'Students send 100+ PDFs daily on WhatsApp with inconsistent instructions; staff manually open each file to count pages and calculate price.',
      current_workflow:
        'Student sends file on WhatsApp -> staff downloads to PC -> opens PDF -> counts pages -> quotes price verbally.',
      existing_tools: ['WhatsApp Business'],
      frequency: 'Daily',
      employees_affected: 2,
      time_consumed: '3 hours/day',
      error_frequency: 'Daily wrong print specs or lost files',
      impact: 'Long customer queues, lost orders during exam rush, and undercharging.',
      desired_outcome: 'Self-service web upload link via QR code with auto page count and token number.',
      existing_workaround: 'Writing token numbers on sticky notes.',
      priority: 'Critical',
      surveyor_notes: 'Immediate pain point; owner asked for a demo.',
      created_at: now,
      updated_at: now,
    },
    {
      id: '44444444-4444-4444-8444-444444444403',
      problem_code: 'PRB-003',
      business_id: businesses[2].id,
      survey_id: surveys[2].id,
      title: 'Manual Hostel Rent & Maintenance Tracking',
      description:
        'Rent, electricity sub-meter readings, and maintenance tickets are tracked across disconnected Excel sheets and paper registers.',
      current_workflow:
        'Warden notes meter reading -> enters in Excel -> sends manual WhatsApp message -> verifies UPI screenshots.',
      existing_tools: ['Microsoft Excel', 'WhatsApp Business'],
      frequency: 'Monthly',
      employees_affected: 4,
      time_consumed: '18 hours/month',
      error_frequency: 'Frequent payment mismatch',
      impact: 'Delayed rent collection and unresolved student complaints.',
      desired_outcome: 'Centralized tenant portal with automated WhatsApp reminders and ticket status.',
      existing_workaround: 'Checking bank statement line-by-line.',
      priority: 'High',
      surveyor_notes: 'Decision maker ready for paid pilot.',
      created_at: fiveDaysAgo,
      updated_at: fiveDaysAgo,
    },
  ];

  const financials: ProblemFinancial[] = [
    {
      id: '55555555-5555-4555-8555-555555555501',
      problem_id: problems[0].id,
      time_per_occurrence_mins: 150,
      occurrences_count: 1,
      occurrences_unit: 'day',
      employees_affected: 3,
      estimated_labor_cost: 18000,
      reported_loss: 12000,
      reported_loss_basis: 'actual',
      estimated_loss: 15000,
      estimated_loss_basis: 'estimate',
      previous_attempts: 'Tried hiring extra part-time helper',
      previous_spending: 8000,
      previous_spending_basis: 'actual',
      proposed_budget: 25000,
      proposed_budget_basis: 'estimate',
      preferred_engagement: 'One-time project',
      created_at: twoDaysAgo,
      updated_at: twoDaysAgo,
    },
    {
      id: '55555555-5555-4555-8555-555555555502',
      problem_id: problems[1].id,
      time_per_occurrence_mins: 180,
      occurrences_count: 1,
      occurrences_unit: 'day',
      employees_affected: 2,
      estimated_labor_cost: 12000,
      reported_loss: null,
      reported_loss_basis: 'unknown',
      estimated_loss: 10000,
      estimated_loss_basis: 'estimate',
      previous_attempts: 'None',
      previous_spending: null,
      previous_spending_basis: 'unknown',
      proposed_budget: 15000,
      proposed_budget_basis: 'actual',
      preferred_engagement: 'One-time project',
      created_at: now,
      updated_at: now,
    },
    {
      id: '55555555-5555-4555-8555-555555555503',
      problem_id: problems[2].id,
      time_per_occurrence_mins: 270,
      occurrences_count: 4,
      occurrences_unit: 'month',
      employees_affected: 4,
      estimated_labor_cost: 22000,
      reported_loss: null,
      reported_loss_basis: 'unknown',
      estimated_loss: 25000,
      estimated_loss_basis: 'estimate',
      previous_attempts: 'Outsourced static website earlier',
      previous_spending: 15000,
      previous_spending_basis: 'actual',
      proposed_budget: 40000,
      proposed_budget_basis: 'estimate',
      preferred_engagement: 'Monthly maintenance',
      created_at: fiveDaysAgo,
      updated_at: fiveDaysAgo,
    },
  ];

  const opportunities: Opportunity[] = [
    {
      id: '66666666-6666-4666-8666-666666666601',
      problem_id: problems[0].id,
      proposed_solution: 'Invoice OCR + Expiry Alert Web App with Tally CSV export',
      technical_domain: 'AI / ML',
      required_skills: ['Python', 'OCR', 'React', 'PostgreSQL'],
      complexity: 'Medium',
      estimated_duration: '3-4 weeks',
      hardware_requirements: 'Existing counter PC / mobile camera',
      external_dependencies: 'Distributor invoice formats vary',
      data_availability: 'Sample paper & PDF invoices available',
      integration_requirements: 'CSV export compatible with Tally',
      quality_requirements: 'High accuracy on batch & expiry dates',
      testing_requirements: 'Test with 20 real distributor invoices',
      documentation_requirements: 'Staff quick-start guide',
      feasibility_status: 'Feasible',
      is_promoted_gig: true,
      created_at: twoDaysAgo,
      updated_at: twoDaysAgo,
    },
    {
      id: '66666666-6666-4666-8666-666666666602',
      problem_id: problems[1].id,
      proposed_solution: 'QR Print-Queue Web App with PDF Page Counter & Token Display',
      technical_domain: 'Web Development',
      required_skills: ['React', 'TypeScript', 'PDF.js', 'Supabase'],
      complexity: 'Low',
      estimated_duration: '2 weeks',
      hardware_requirements: 'Existing shop desktop + counter QR standee',
      external_dependencies: 'Local Wi-Fi / 4G reliability',
      data_availability: 'No prior database needed',
      integration_requirements: 'Optional UPI QR display',
      quality_requirements: 'Fast upload on mobile browsers',
      testing_requirements: 'Load test with 50 concurrent PDFs',
      documentation_requirements: '1-page operator manual',
      feasibility_status: 'Feasible',
      is_promoted_gig: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: '66666666-6666-4666-8666-666666666603',
      problem_id: problems[2].id,
      proposed_solution: 'Hostel Operations, Rent Ledger & Maintenance Ticketing Portal',
      technical_domain: 'Automation',
      required_skills: ['Next.js', 'PostgreSQL', 'WhatsApp API'],
      complexity: 'Medium',
      estimated_duration: '4-6 weeks',
      hardware_requirements: null,
      external_dependencies: 'WhatsApp Business API approval',
      data_availability: 'Existing Excel tenant roster available',
      integration_requirements: 'Excel import/export',
      quality_requirements: 'Role-based access for warden & owner',
      testing_requirements: 'End-to-end billing cycle test',
      documentation_requirements: 'Admin & warden handbook',
      feasibility_status: 'Feasible',
      is_promoted_gig: false,
      created_at: fiveDaysAgo,
      updated_at: fiveDaysAgo,
    },
  ];

  const followups: Followup[] = [
    {
      id: '77777777-7777-4777-8777-777777777701',
      business_id: businesses[0].id,
      survey_id: surveys[0].id,
      contact_person: 'Rajesh Sharma',
      followup_permission: true,
      contact_preference: 'WhatsApp',
      followup_status: 'Interested',
      next_followup_date: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
      notes: 'Send 1-page OCR + expiry alert mockup',
      created_at: twoDaysAgo,
      updated_at: twoDaysAgo,
    },
    {
      id: '77777777-7777-4777-8777-777777777702',
      business_id: businesses[1].id,
      survey_id: surveys[1].id,
      contact_person: 'Amit Verma',
      followup_permission: true,
      contact_preference: 'Phone Call',
      followup_status: 'Pending',
      next_followup_date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      notes: 'Demo QR print queue prototype',
      created_at: now,
      updated_at: now,
    },
    {
      id: '77777777-7777-4777-8777-777777777703',
      business_id: businesses[2].id,
      survey_id: surveys[2].id,
      contact_person: 'Sunita Nair',
      followup_permission: true,
      contact_preference: 'Email & WhatsApp',
      followup_status: 'Proposal Sent',
      next_followup_date: new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10),
      notes: 'Follow up on pilot sign-off',
      created_at: fiveDaysAgo,
      updated_at: fiveDaysAgo,
    },
  ];

  const tx = db.transaction(
    [
      'businesses',
      'contacts',
      'surveys',
      'problems',
      'problem_financials',
      'opportunities',
      'followups',
    ],
    'readwrite'
  );

  for (const b of businesses) await tx.objectStore('businesses').put(b);
  for (const c of contacts) await tx.objectStore('contacts').put(c);
  for (const s of surveys) await tx.objectStore('surveys').put(s);
  for (const p of problems) await tx.objectStore('problems').put(p);
  for (const pf of financials) await tx.objectStore('problem_financials').put(pf);
  for (const o of opportunities) await tx.objectStore('opportunities').put(o);
  for (const f of followups) await tx.objectStore('followups').put(f);
  await tx.done;
}

export async function clearLocalDatabase(): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(
    [
      'businesses',
      'contacts',
      'surveys',
      'problems',
      'problem_financials',
      'opportunities',
      'followups',
      'drafts',
      'sync_queue',
    ],
    'readwrite'
  );
  await Promise.all([
    tx.objectStore('businesses').clear(),
    tx.objectStore('contacts').clear(),
    tx.objectStore('surveys').clear(),
    tx.objectStore('problems').clear(),
    tx.objectStore('problem_financials').clear(),
    tx.objectStore('opportunities').clear(),
    tx.objectStore('followups').clear(),
    tx.objectStore('drafts').clear(),
    tx.objectStore('sync_queue').clear(),
  ]);
  await tx.done;
}
