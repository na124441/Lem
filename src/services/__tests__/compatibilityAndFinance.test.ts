import { describe, expect, it } from 'vitest';
import { computeTransparentGigMatch } from '@/services/ecosystemService';
import { calculateCommissionSplit } from '@/services/paymentProvider';
import type {
  EngineerProfile,
  EngineerSkill,
  MarketplaceGig,
  SolverCertification,
} from '@/types/marketplace';

const baseGig: MarketplaceGig = {
  id: 'gig-1',
  source_problem_id: null,
  source_survey_id: null,
  business_id: 'biz-1',
  published_title: 'Embedded Telemetry Logger',
  published_description: 'Firmware for offline sensor storage',
  current_workflow_summary: null,
  desired_outcome: null,
  approved_requirements: {},
  technical_domain: 'Embedded Systems',
  engineering_disciplines: ['Embedded Systems'],
  required_skills: ['Embedded C', 'RTOS'],
  required_certification_category: 'Embedded Systems',
  required_certification_level: 'LEM Verified',
  complexity: 'Medium',
  budget_min: 20000,
  budget_max: 30000,
  budget_type: 'Approved Range',
  estimated_duration: '3 weeks',
  work_mode: 'Hybrid',
  city: 'Greater Noida',
  locality: 'Knowledge Park 2 (KP2)',
  business_display_name: 'Unit A',
  business_industry: 'Manufacturing & Fabrication',
  business_verification_status: 'Verified',
  publication_status: 'Published',
  published_at: new Date().toISOString(),
  created_by: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const baseEngineer: EngineerProfile = {
  user_id: 'eng-1',
  headline: 'Full Stack Developer',
  discipline: 'Software Engineering',
  disciplines: ['Software Engineering'],
  experience: '2 years',
  proficiency_level: 'Intermediate',
  availability: 'Available',
  preferred_engagement: 'One-time project',
  github_url: null,
  linkedin_url: null,
  website_url: null,
  resume_path: null,
  portfolio_links: [],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

describe('SkillGate Category Isolation & Compatibility Engine', () => {
  it('blocks a Python/Software-certified solver from an Embedded Systems gated gig', () => {
    const skills: EngineerSkill[] = [
      { id: 's1', engineer_id: 'eng-1', skill_name: 'Python', proficiency: 'Expert' },
    ];
    const softwareCert: SolverCertification[] = [
      {
        id: 'cert-1',
        solver_id: 'eng-1',
        category_id: 'cat-sw',
        category_name: 'Software Engineering',
        level: 'LEM Expert',
        attempt_id: null,
        certificate_code: 'LEM-SG-SW01',
        issued_by: null,
        issued_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 86_400_000 * 30).toISOString(),
        status: 'Active',
        created_at: new Date().toISOString(),
      },
    ];

    const match = computeTransparentGigMatch(baseGig, baseEngineer, skills, softwareCert);
    expect(match.eligible).toBe(false);
    expect(match.certificationStatus).toBe('Missing Required Certification');
  });

  it('allows solver when matching category certification is active and not expired', () => {
    const skills: EngineerSkill[] = [
      { id: 's1', engineer_id: 'eng-1', skill_name: 'Embedded C', proficiency: 'Advanced' },
      { id: 's2', engineer_id: 'eng-1', skill_name: 'RTOS', proficiency: 'Intermediate' },
    ];
    const embeddedEngineer: EngineerProfile = {
      ...baseEngineer,
      discipline: 'Embedded Systems',
      disciplines: ['Embedded Systems'],
    };
    const embeddedCert: SolverCertification[] = [
      {
        id: 'cert-2',
        solver_id: 'eng-1',
        category_id: 'cat-emb',
        category_name: 'Embedded Systems',
        level: 'LEM Advanced',
        attempt_id: null,
        certificate_code: 'LEM-SG-EMB1',
        issued_by: null,
        issued_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 86_400_000 * 30).toISOString(),
        status: 'Active',
        created_at: new Date().toISOString(),
      },
    ];

    const match = computeTransparentGigMatch(baseGig, embeddedEngineer, skills, embeddedCert);
    expect(match.eligible).toBe(true);
    expect(match.certificationStatus).toBe('Verified');
    expect(match.score).toBe(100);
  });

  it('rejects expired certifications even in the matching category', () => {
    const expiredCert: SolverCertification[] = [
      {
        id: 'cert-3',
        solver_id: 'eng-1',
        category_id: 'cat-emb',
        category_name: 'Embedded Systems',
        level: 'LEM Verified',
        attempt_id: null,
        certificate_code: 'LEM-SG-OLD',
        issued_by: null,
        issued_at: new Date(Date.now() - 86_400_000 * 400).toISOString(),
        expires_at: new Date(Date.now() - 86_400_000).toISOString(),
        status: 'Active',
        created_at: new Date().toISOString(),
      },
    ];

    const match = computeTransparentGigMatch(baseGig, baseEngineer, [], expiredCert);
    expect(match.eligible).toBe(false);
  });
});

describe('Finance Commission Split Calculation', () => {
  it('computes 10% platform commission and solver net share accurately', () => {
    const split = calculateCommissionSplit(10000, 10);
    expect(split.grossAmount).toBe(10000);
    expect(split.platformFeeAmount).toBe(1000);
    expect(split.solverNetAmount).toBe(9000);
  });

  it('clamps invalid negative amounts cleanly', () => {
    const split = calculateCommissionSplit(-500, 10);
    expect(split.grossAmount).toBe(0);
    expect(split.platformFeeAmount).toBe(0);
    expect(split.solverNetAmount).toBe(0);
  });
});
