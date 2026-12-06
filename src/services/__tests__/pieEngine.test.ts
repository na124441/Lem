import { describe, expect, it } from 'vitest';
import {
  deterministicPieProvider,
  generateClarificationQuestions,
} from '@/services/pieEngine';

describe('LEM Problem Intelligence Engine (PIE)', () => {
  it('converts plain-language problem into standardized draft without inventing budget or timeline', async () => {
    const draft = await deterministicPieProvider.analyze({
      submission: {
        id: 'sub-1',
        title: 'Manual production and stock records in Excel',
        business_context: 'Small manufacturing unit in Greater Noida',
        current_workflow: null,
        existing_tools: ['Microsoft Excel'],
        main_difficulty:
          'We manually track inventory in Excel and stock counts do not match actual stock; daily reports take 3 hours.',
        desired_outcome: 'Automated daily stock report and discrepancy alerts',
        operational_impact: '3 hours/day lost across 2 staff',
        budget_min: null,
        budget_max: null,
        timeline_expectation: null,
        constraints_text: null,
        confidentiality_level: 'Anonymized',
      },
    });

    expect(draft.pie_provider).toBe('deterministic_pie');
    expect(draft.title).toContain('Manual production and stock records in Excel');
    expect(draft.engineering_disciplines).toContain('Data Engineering');

    // Never fabricates budgets or timelines
    expect(draft.budget_min).toBeNull();
    expect(draft.budget_max).toBeNull();
    expect(draft.timeline).toBeNull();

    // Explicitly separates confirmed vs inferred requirements
    const confirmed = draft.functional_requirements.filter((r) => r.origin === 'confirmed');
    const inferred = draft.functional_requirements.filter((r) => r.origin === 'inferred');
    expect(confirmed.length).toBeGreaterThanOrEqual(2);
    expect(inferred.length).toBeGreaterThanOrEqual(1);

    // Flags missing info and generates targeted clarification questions
    expect(draft.missing_information.some((m) => m.toLowerCase().includes('budget'))).toBe(true);
    expect(draft.missing_information.some((m) => m.toLowerCase().includes('barcode'))).toBe(true);
    expect(draft.confidentiality_level).toBe('Anonymized');
  });

  it('generates targeted clarification questions when workflow, budget, and constraints are missing', () => {
    const questions = generateClarificationQuestions({
      id: 'sub-2',
      title: 'Need automation',
      business_context: 'Pharmacy counter',
      current_workflow: null,
      existing_tools: [],
      main_difficulty: 'Too many manual bills',
      desired_outcome: null,
      operational_impact: null,
      budget_min: null,
      budget_max: null,
      timeline_expectation: null,
      constraints_text: null,
      confidentiality_level: 'Public',
    });

    const categories = questions.map((q) => q.category);
    expect(categories).toContain('Scope');
    expect(categories).toContain('Budget');
    expect(categories).toContain('Timeline');
    expect(categories).toContain('Constraints');
    expect(categories).toContain('Technical');
  });
});
