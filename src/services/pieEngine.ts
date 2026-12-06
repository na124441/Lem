import type {
  GigDraft,
  ProblemSubmission,
  ProposedApproach,
  RequirementItem,
} from '@/types/marketplace';

/**
 * Provider abstraction for LEM Problem Intelligence Engine (PIE).
 * Allows plugging in a server-side AI LLM Edge Function when configured,
 * while providing a transparent, deterministic rule-based engineering analyzer
 * when no LLM provider is connected. Never fabricates confirmed facts.
 */
export interface PieAnalysisInput {
  submission: Pick<
    ProblemSubmission,
    | 'id'
    | 'title'
    | 'business_context'
    | 'current_workflow'
    | 'existing_tools'
    | 'main_difficulty'
    | 'desired_outcome'
    | 'operational_impact'
    | 'budget_min'
    | 'budget_max'
    | 'timeline_expectation'
    | 'constraints_text'
    | 'confidentiality_level'
  >;
  clarificationsAnswered?: { question: string; answer: string }[];
}

export interface PieProvider {
  readonly id: 'deterministic_pie' | 'ai_provider';
  readonly displayName: string;
  analyze(input: PieAnalysisInput): Promise<Omit<GigDraft, 'id' | 'submission_id' | 'created_by' | 'pitcher_approved' | 'pitcher_approved_at' | 'pitcher_feedback' | 'admin_approved' | 'admin_approved_at' | 'published_gig_id' | 'created_at' | 'updated_at'>>;
}

interface DomainRule {
  keywords: string[];
  discipline: string;
  skills: string[];
  certCategory: string;
  approach: ProposedApproach;
}

const DOMAIN_RULES: DomainRule[] = [
  {
    keywords: ['inventory', 'stock', 'tally', 'excel', 'invoice', 'reconcil', 'billing', 'ledger', 'sheet', 'csv'],
    discipline: 'Data Engineering',
    skills: ['PostgreSQL', 'SQL', 'React', 'TypeScript'],
    certCategory: 'Data Engineering',
    approach: {
      name: 'Normalized Web Ledger + CSV/Excel Sync',
      summary: 'Replace manual spreadsheet reconciliation with a relational stock/transaction ledger and automated discrepancy flagging.',
      stack: ['React', 'TypeScript', 'PostgreSQL', 'Supabase'],
      tradeoffs: 'Fastest operational rollout and auditability; requires initial CSV/schema mapping.',
    },
  },
  {
    keywords: ['ocr', 'scan', 'pdf', 'document', 'receipt', 'image', 'extract', 'predict', 'forecast', 'ai', 'ml'],
    discipline: 'AI / ML',
    skills: ['Python', 'OCR', 'FastAPI', 'PostgreSQL'],
    certCategory: 'AI / ML',
    approach: {
      name: 'OCR / Extraction Pipeline with Human Review Queue',
      summary: 'Extract structured fields from incoming PDFs/images and route low-confidence items to a quick staff confirmation step.',
      stack: ['Python', 'FastAPI', 'OCR', 'PostgreSQL'],
      tradeoffs: 'Reduces manual entry significantly while avoiding silent extraction errors.',
    },
  },
  {
    keywords: ['sensor', 'iot', 'arduino', 'esp32', 'microcontroller', 'firmware', 'meter', 'hardware', 'embedded', 'telemetry'],
    discipline: 'Embedded Systems',
    skills: ['C++', 'Embedded C', 'RTOS', 'Linux'],
    certCategory: 'Embedded Systems',
    approach: {
      name: 'Offline-Buffered Telemetry Node + Local Dashboard',
      summary: 'Capture sensor readings with ring-buffer persistence and sync cleanly when connectivity is available.',
      stack: ['Embedded C', 'C++', 'PostgreSQL'],
      tradeoffs: 'Resilient to local power/network drops; requires bench testing on target hardware.',
    },
  },
  {
    keywords: ['pcb', 'circuit', 'power', 'voltage', 'battery', 'solar', 'relay', 'amplifier'],
    discipline: 'Electronics',
    skills: ['PCB Design', 'C++'],
    certCategory: 'Electronics',
    approach: {
      name: 'Protected Hardware Interface & Bench-Verified Schematic',
      summary: 'Design isolated sensing/actuation circuitry with surge/overcurrent protection and documented test report.',
      stack: ['PCB Design', 'Bench Test Suite'],
      tradeoffs: 'Lead time depends on component sourcing and prototype board fabrication.',
    },
  },
  {
    keywords: ['cad', 'mechanical', 'machine', 'jig', 'fixture', 'fabrication', 'enclosure', 'thermal', 'conveyor', 'manufacturing'],
    discipline: 'Mechanical Engineering',
    skills: ['CAD / SolidWorks'],
    certCategory: 'Mechanical Engineering',
    approach: {
      name: 'DFM-Ready CAD Assembly + Tolerance & BOM Package',
      summary: 'Produce fabrication-ready 3D CAD drawings, material BOM, and assembly instructions tailored to local workshops.',
      stack: ['CAD / SolidWorks'],
      tradeoffs: 'Requires physical dimensional measurements on-site before final tooling.',
    },
  },
  {
    keywords: ['robot', 'arm', 'agv', 'drone', 'lidar', 'kinematic', 'ros'],
    discipline: 'Robotics',
    skills: ['ROS2', 'Python', 'C++'],
    certCategory: 'Robotics',
    approach: {
      name: 'ROS2 Control Node + Safety Interlock Architecture',
      summary: 'Modular perception and actuation loop with hardware emergency-stop verification.',
      stack: ['ROS2', 'C++', 'Python'],
      tradeoffs: 'Requires physical test envelope and documented safety sign-off.',
    },
  },
  {
    keywords: ['deploy', 'server', 'docker', 'backup', 'cloud', 'ci/cd', 'aws', 'hosting', 'downtime'],
    discipline: 'Cloud and DevOps',
    skills: ['Docker', 'Linux', 'AWS', 'PostgreSQL'],
    certCategory: 'Cloud and DevOps',
    approach: {
      name: 'Containerized Deployment + Verified Backup Pipeline',
      summary: 'Automate reproducible deployment, TLS, monitoring alerts, and tested database backup restores.',
      stack: ['Docker', 'Linux', 'PostgreSQL'],
      tradeoffs: 'Low operational overhead once automated restore checks are established.',
    },
  },
  {
    keywords: ['security', 'auth', 'leak', 'audit', 'compliance', 'rbac', 'vulnerability', 'access'],
    discipline: 'Cybersecurity',
    skills: ['PostgreSQL', 'Linux', 'Supabase'],
    certCategory: 'Cybersecurity',
    approach: {
      name: 'Least-Privilege Access Audit & RLS Hardening',
      summary: 'Audit auth boundaries, lock down table/API permissions, and verify with automated security tests.',
      stack: ['PostgreSQL', 'Supabase'],
      tradeoffs: 'Requires staging verification to avoid breaking legitimate workflows.',
    },
  },
  {
    keywords: ['whatsapp', 'portal', 'web', 'dashboard', 'booking', 'queue', 'app', 'report', 'order', 'customer', 'ui', 'ux'],
    discipline: 'Software Engineering',
    skills: ['React', 'TypeScript', 'PostgreSQL', 'Supabase'],
    certCategory: 'Software Engineering',
    approach: {
      name: 'Role-Based Web Portal with Exportable Reports',
      summary: 'Replace manual chat/paper tracking with a mobile-friendly web portal, validation rules, and structured exports.',
      stack: ['React', 'TypeScript', 'PostgreSQL', 'Supabase'],
      tradeoffs: 'Accessible across existing phones and desktops without custom hardware.',
    },
  },
];

export const deterministicPieProvider: PieProvider = {
  id: 'deterministic_pie',
  displayName: 'LEM Rule-Based Requirement Analyzer (Non-LLM)',

  async analyze({ submission, clarificationsAnswered = [] }) {
    const combinedText = [
      submission.title,
      submission.business_context,
      submission.current_workflow ?? '',
      submission.main_difficulty,
      submission.desired_outcome ?? '',
      submission.operational_impact ?? '',
      submission.existing_tools.join(' '),
      ...clarificationsAnswered.map((c) => `${c.question} ${c.answer}`),
    ]
      .join(' ')
      .toLowerCase();

    const matchedRules = DOMAIN_RULES.filter((r) =>
      r.keywords.some((kw) => combinedText.includes(kw))
    );

    const disciplines =
      matchedRules.length > 0
        ? Array.from(new Set(matchedRules.map((r) => r.discipline)))
        : ['Software Engineering'];

    const requiredSkills = Array.from(
      new Set(
        matchedRules.length > 0
          ? matchedRules.flatMap((r) => r.skills)
          : ['TypeScript', 'React', 'SQL']
      )
    );

    const functionalRequirements: RequirementItem[] = [];
    let reqCounter = 1;

    // Strictly confirmed requirements come only from what the Pitcher actually wrote
    if (submission.main_difficulty.trim()) {
      functionalRequirements.push({
        id: `FR-${reqCounter++}`,
        text: `Address core operational difficulty: ${submission.main_difficulty.trim()}`,
        origin: 'confirmed',
        priority: 'Must',
      });
    }
    if (submission.desired_outcome?.trim()) {
      functionalRequirements.push({
        id: `FR-${reqCounter++}`,
        text: `Deliver desired operational outcome: ${submission.desired_outcome.trim()}`,
        origin: 'confirmed',
        priority: 'Must',
      });
    }
    if (submission.existing_tools.length > 0) {
      functionalRequirements.push({
        id: `FR-${reqCounter++}`,
        text: `Interoperate with or migrate from existing tools: ${submission.existing_tools.join(', ')}`,
        origin: 'confirmed',
        priority: 'Should',
      });
    }
    for (const c of clarificationsAnswered) {
      if (c.answer.trim()) {
        functionalRequirements.push({
          id: `FR-${reqCounter++}`,
          text: `Clarified requirement (${c.question}): ${c.answer.trim()}`,
          origin: 'confirmed',
          priority: 'Must',
        });
      }
    }

    // Inferred requirements clearly labeled as inferred
    functionalRequirements.push({
      id: `FR-${reqCounter++}`,
      text: 'Provide structured data export (CSV/report) and audit history for operational records (inferred — confirm with Pitcher).',
      origin: 'inferred',
      priority: 'Should',
    });
    if (combinedText.includes('staff') || combinedText.includes('employee') || combinedText.includes('multiple')) {
      functionalRequirements.push({
        id: `FR-${reqCounter++}`,
        text: 'Support multi-user access with basic role/action tracking (inferred — confirm concurrency count with Pitcher).',
        origin: 'inferred',
        priority: 'Should',
      });
    }

    const nonFunctionalRequirements: RequirementItem[] = [
      {
        id: 'NFR-1',
        text: 'Operator usability suitable for non-technical staff with clear validation messages.',
        origin: 'inferred',
        priority: 'Must',
      },
      {
        id: 'NFR-2',
        text: 'Automated or documented test verification before milestone handover.',
        origin: 'inferred',
        priority: 'Must',
      },
      {
        id: 'NFR-3',
        text: `Confidentiality handling: ${submission.confidentiality_level} mode enforced in project workspace.`,
        origin: 'confirmed',
        priority: 'Must',
      },
    ];

    // Missing information detection: never invent budgets, deadlines, or hardware details!
    const missingInfo: string[] = [];
    if (!submission.current_workflow?.trim()) {
      missingInfo.push('Step-by-step description of current daily/weekly workflow.');
    }
    if (!submission.desired_outcome?.trim()) {
      missingInfo.push('Specific measurable success outcome expected by the business.');
    }
    if (submission.budget_min === null && submission.budget_max === null) {
      missingInfo.push('Approved compensation / budget range (currently unspecified — do not invent).');
    }
    if (!submission.timeline_expectation?.trim()) {
      missingInfo.push('Target completion date or deployment window.');
    }
    if (!submission.constraints_text?.trim()) {
      missingInfo.push('Operational constraints (offline needs, concurrent users, existing hardware/OS).');
    }
    if (combinedText.includes('inventory') || combinedText.includes('stock')) {
      missingInfo.push('Confirm whether multiple employees update stock simultaneously or use barcode scanners.');
    }

    const approaches: ProposedApproach[] =
      matchedRules.length > 0
        ? matchedRules.slice(0, 2).map((r) => r.approach)
        : [DOMAIN_RULES[DOMAIN_RULES.length - 1].approach];

    const complexity: 'Low' | 'Medium' | 'High' =
      disciplines.length > 1 || combinedText.includes('hardware') || combinedText.includes('integration')
        ? 'High'
        : submission.main_difficulty.length > 120
          ? 'Medium'
          : 'Medium';

    const objectives = [
      submission.desired_outcome?.trim() || `Resolve: ${submission.title}`,
      'Eliminate manual errors and reduce recurring operational hours.',
      'Deliver verifiable documentation and acceptance test evidence.',
    ];

    const deliverables = [
      'Working solution aligned to confirmed requirements',
      'Architecture / schema & setup documentation',
      'Verification / test report against acceptance criteria',
      'Operator handover guide for team members',
    ];

    const acceptanceCriteria = [
      'All confirmed functional requirements verified against realistic test cases.',
      submission.desired_outcome?.trim()
        ? `Demonstrated outcome: ${submission.desired_outcome.trim()}`
        : 'Measured improvement over baseline manual workflow confirmed during walkthrough.',
      'Clean repository / artifact handover with zero critical errors.',
    ];

    return {
      pie_provider: 'deterministic_pie',
      title: `Build Solution: ${submission.title.trim()}`,
      overview: `Structured engineering gig derived from verified problem submission (${submission.title.trim()}).`,
      business_context: submission.business_context.trim(),
      problem_statement: [
        submission.main_difficulty.trim(),
        submission.operational_impact?.trim()
          ? `Operational Impact: ${submission.operational_impact.trim()}`
          : '',
      ]
        .filter(Boolean)
        .join('\n\n'),
      objectives,
      functional_requirements: functionalRequirements,
      non_functional_requirements: nonFunctionalRequirements,
      deliverables,
      engineering_disciplines: disciplines,
      required_skills: requiredSkills,
      required_certification_category: matchedRules[0]?.certCategory ?? 'Software Engineering',
      required_certification_level: 'LEM Verified',
      complexity,
      budget_min: submission.budget_min,
      budget_max: submission.budget_max,
      timeline: submission.timeline_expectation?.trim() || null,
      application_deadline: null,
      acceptance_criteria: acceptanceCriteria,
      constraints: submission.constraints_text?.trim()
        ? [submission.constraints_text.trim()]
        : ['No explicit constraints stated yet — verify via clarification before publication.'],
      dependencies:
        submission.existing_tools.length > 0
          ? submission.existing_tools.map((t) => `Compatibility / data export with ${t}`)
          : ['Sample operational records or workflow walkthrough from Problem Pitcher.'],
      missing_information: missingInfo,
      proposed_approaches: approaches,
      feasibility_status: missingInfo.length > 2 ? 'Needs Review' : 'Feasible',
      feasibility_notes:
        missingInfo.length > 0
          ? `${missingInfo.length} missing detail(s) flagged for clarification prior to final scope approval.`
          : 'All baseline parameters present; ready for LEM technical review.',
      confidentiality_level: submission.confidentiality_level,
    };
  },
};

/**
 * Generates targeted clarification questions from missing draft fields.
 */
export function generateClarificationQuestions(
  submission: PieAnalysisInput['submission']
): { category: 'Scope' | 'Technical' | 'Constraints' | 'Budget' | 'Timeline'; question: string }[] {
  const questions: {
    category: 'Scope' | 'Technical' | 'Constraints' | 'Budget' | 'Timeline';
    question: string;
  }[] = [];

  if (!submission.current_workflow?.trim()) {
    questions.push({
      category: 'Scope',
      question: 'Can you walk through the exact step-by-step workflow your team currently follows?',
    });
  }
  if (submission.budget_min === null && submission.budget_max === null) {
    questions.push({
      category: 'Budget',
      question: 'What approximate budget range (in INR) is approved for solving this problem?',
    });
  }
  if (!submission.timeline_expectation?.trim()) {
    questions.push({
      category: 'Timeline',
      question: 'By when do you need a working pilot or completed solution deployed?',
    });
  }
  if (!submission.constraints_text?.trim()) {
    questions.push({
      category: 'Constraints',
      question: 'Does the solution need to work offline, integrate with specific hardware/scanners, or be used by multiple staff simultaneously?',
    });
  }
  if (submission.existing_tools.length === 0) {
    questions.push({
      category: 'Technical',
      question: 'Which spreadsheets, software tools, or paper registers are currently used in this process?',
    });
  }

  return questions;
}
