import * as XLSX from 'xlsx';
import type {
  Business,
  Followup,
  Opportunity,
  Problem,
  ProblemFinancial,
  Survey,
} from '@/types/lem';

export function exportBusinessesToExcel(
  businesses: Business[],
  surveys: Survey[],
  problems: Problem[],
  format: 'xlsx' | 'csv' = 'xlsx'
): void {
  const rows = businesses.map((b) => {
    const bSurveys = surveys.filter((s) => s.business_id === b.id);
    const latestSurvey = [...bSurveys].sort(
      (a, c) => new Date(c.survey_date).getTime() - new Date(a.survey_date).getTime()
    )[0];
    const bProblems = problems.filter((p) => p.business_id === b.id);

    return {
      'Business ID': b.business_code,
      'Business Name': b.business_name,
      Industry: b.industry,
      Size: b.business_size,
      Locality: b.locality,
      Address: b.address,
      'Contact Number': b.contact_number,
      Website: b.website ?? '',
      'Survey Status': latestSurvey?.status ?? 'Not Surveyed',
      'Last Survey Date': latestSurvey?.survey_date?.slice(0, 10) ?? '',
      'Problems Count': bProblems.length,
    };
  });

  downloadSpreadsheet(rows, `lem-businesses-${todaySlug()}`, 'Businesses', format);
}

export function exportProblemsAndOpportunities(
  businesses: Business[],
  surveys: Survey[],
  problems: Problem[],
  financials: ProblemFinancial[],
  opportunities: Opportunity[],
  followups: Followup[],
  format: 'xlsx' | 'csv' = 'xlsx'
): void {
  const rows = problems.map((p) => {
    const biz = businesses.find((b) => b.id === p.business_id);
    const survey = surveys.find((s) => s.id === p.survey_id);
    const fin = financials.find((f) => f.problem_id === p.id);
    const opp = opportunities.find((o) => o.problem_id === p.id);
    const flw = followups.find((f) => f.survey_id === p.survey_id);

    return {
      'Problem ID': p.problem_code,
      'Business Name': biz?.business_name ?? '',
      Industry: biz?.industry ?? '',
      Locality: biz?.locality ?? '',
      'Problem Title': p.title,
      Description: p.description,
      Frequency: p.frequency,
      Priority: p.priority,
      'Employees Affected': p.employees_affected ?? '',
      'Time Consumed': p.time_consumed ?? '',
      Impact: p.impact ?? '',
      'Proposed Budget (INR)': fin?.proposed_budget ?? 'Unknown',
      'Budget Basis': fin?.proposed_budget_basis ?? 'unknown',
      'Reported Loss (INR)': fin?.reported_loss ?? 'Unknown',
      'Estimated Loss (INR)': fin?.estimated_loss ?? 'Unknown',
      'Preferred Engagement': fin?.preferred_engagement ?? 'Unknown',
      'Technical Domain': opp?.technical_domain ?? 'Unassigned',
      'Proposed Solution': opp?.proposed_solution ?? '',
      Complexity: opp?.complexity ?? '',
      'Feasibility Status': opp?.feasibility_status ?? 'Not Evaluated',
      'Promoted Gig': opp?.is_promoted_gig ? 'Yes' : 'No',
      'Interested in Proposal': survey?.commercial_data?.interestedInProposal ?? 'Unknown',
      'Follow-up Status': flw?.followup_status ?? 'Not Required',
    };
  });

  downloadSpreadsheet(rows, `lem-problems-opportunities-${todaySlug()}`, 'Problems', format);
}

function downloadSpreadsheet(
  rows: Record<string, unknown>[],
  filename: string,
  sheetName: string,
  format: 'xlsx' | 'csv'
) {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  if (format === 'csv') {
    XLSX.writeFile(workbook, `${filename}.csv`, { bookType: 'csv' });
  } else {
    XLSX.writeFile(workbook, `${filename}.xlsx`, { bookType: 'xlsx' });
  }
}

function todaySlug(): string {
  return new Date().toISOString().slice(0, 10);
}
