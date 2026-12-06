import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HomePage } from '@/pages/marketplace/HomePage';
import { CategoriesPage } from '@/pages/marketplace/PublicEcosystemPages';
import { PitcherSubmitProblemPage } from '@/pages/marketplace/PitcherProblemPortalPage';
import { GigDetailPage } from '@/pages/marketplace/GigDetailPage';
import { ENGINEERING_DISCIPLINES, type MarketplaceGig } from '@/types/marketplace';

const mockCreateProblemSubmission = vi.fn();
const mockSubmitGigApplication = vi.fn();

const mockUseAuth = vi.fn();
vi.mock('@/context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

const sampleGatedGig: MarketplaceGig = {
  id: 'gig-emb-1',
  source_problem_id: null,
  source_survey_id: null,
  business_id: 'biz-1',
  published_title: 'Build Offline Sensor Logger Firmware',
  published_description: 'Firmware for factory temperature telemetry',
  current_workflow_summary: 'Manual thermometer log',
  desired_outcome: 'Automated daily CSV log',
  approved_requirements: { deliverables: 'Firmware + test report' },
  technical_domain: 'Embedded Systems',
  engineering_disciplines: ['Embedded Systems'],
  required_skills: ['Embedded C'],
  required_certification_category: 'Embedded Systems',
  required_certification_level: 'LEM Verified',
  complexity: 'Medium',
  budget_min: 25000,
  budget_max: 35000,
  budget_type: 'Approved Range',
  estimated_duration: '3 weeks',
  work_mode: 'Hybrid',
  city: 'Greater Noida',
  locality: 'Knowledge Park 2 (KP2)',
  business_display_name: 'KP2 Precision Unit',
  business_industry: 'Manufacturing & Fabrication',
  business_verification_status: 'Verified',
  publication_status: 'Published',
  published_at: '2026-12-01T00:00:00Z',
  created_by: null,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
};

vi.mock('@/services/marketplaceService', () => ({
  fetchPublishedGigs: vi.fn().mockResolvedValue([]),
  fetchMyBookmarks: vi.fn().mockResolvedValue([]),
  toggleGigBookmark: vi.fn(),
  fetchGigById: vi.fn().mockImplementation(async () => sampleGatedGig),
  fetchEngineerApplications: vi.fn().mockResolvedValue([]),
  submitGigApplication: (...args: unknown[]) => mockSubmitGigApplication(...args),
}));

vi.mock('@/services/ecosystemService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/ecosystemService')>();
  return {
    ...actual,
    createProblemSubmission: (...args: unknown[]) => mockCreateProblemSubmission(...args),
  };
});

describe('End-to-End Public, Pitcher & Solver User Journeys', () => {
  it('renders HomePage with honest empty state when no public gigs exist', async () => {
    mockUseAuth.mockReturnValue({
      authLoading: false,
      authUser: null,
      profile: null,
      engineer: null,
      skills: [],
      certifications: [],
      memberships: [],
    });

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );
    expect(
      await screen.findByText(/No gigs have been published to the public marketplace yet/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Submit a Problem/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Become a Solver/i })).toBeInTheDocument();
  });

  it('renders all 10 Engineering Categories on CategoriesPage', () => {
    mockUseAuth.mockReturnValue({ authLoading: false, authUser: null, profile: null });
    render(
      <MemoryRouter>
        <CategoriesPage />
      </MemoryRouter>
    );
    for (const disc of ENGINEERING_DISCIPLINES) {
      expect(screen.getByText(disc)).toBeInTheDocument();
    }
  });

  it('allows Problem Pitcher to submit plain-language operational problem without technical specs', async () => {
    mockUseAuth.mockReturnValue({
      authLoading: false,
      authUser: { id: 'u1' },
      profile: { id: 'p1', role: 'business', display_name: 'Unit Owner' },
      memberships: [{ id: 'm1', business_id: 'biz-1', verification_status: 'Verified' }],
    });
    mockCreateProblemSubmission.mockResolvedValue({ id: 'sub-123' });

    render(
      <MemoryRouter>
        <PitcherSubmitProblemPage />
      </MemoryRouter>
    );

    fireEvent.change(
      screen.getByPlaceholderText(/Daily production & stock reconciliation/i),
      { target: { value: 'Manual production tracking in Excel' } }
    );
    fireEvent.change(
      screen.getByPlaceholderText(/What does your business\/unit do/i),
      { target: { value: 'Small manufacturing workshop with 12 staff' } }
    );
    fireEvent.change(
      screen.getByPlaceholderText(/Describe what breaks/i),
      { target: { value: 'Generating daily production reports takes 3 hours' } }
    );

    fireEvent.click(screen.getByRole('button', { name: /Submit for LEM Validation/i }));

    await waitFor(() => {
      expect(mockCreateProblemSubmission).toHaveBeenCalledWith(
        expect.objectContaining({
          pitcher_id: 'p1',
          business_id: 'biz-1',
          title: 'Manual production tracking in Excel',
          status: 'Submitted',
        })
      );
    });
  });

  it('enforces SkillGate category certification on GigDetailPage for an uncertified Solver', async () => {
    mockUseAuth.mockReturnValue({
      authLoading: false,
      authUser: { id: 'u-eng' },
      profile: { id: 'p-eng', role: 'engineer', display_name: 'Solver A' },
      engineer: {
        user_id: 'p-eng',
        discipline: 'Software Engineering',
        disciplines: ['Software Engineering'],
        availability: 'Available',
      },
      skills: [{ id: 's1', engineer_id: 'p-eng', skill_name: 'Python', proficiency: 'Expert' }],
      certifications: [
        {
          id: 'c1',
          solver_id: 'p-eng',
          category_id: 'cat-sw',
          category_name: 'Software Engineering',
          level: 'LEM Verified',
          attempt_id: null,
          certificate_code: 'LEM-SG-SW1',
          issued_by: null,
          issued_at: '2026-12-01T00:00:00Z',
          expires_at: '2027-12-01T00:00:00Z',
          status: 'Active',
          created_at: '2026-12-01T00:00:00Z',
        },
      ],
      memberships: [],
    });

    render(
      <MemoryRouter initialEntries={['/gigs/gig-emb-1']}>
        <Routes>
          <Route path="/gigs/:id" element={<GigDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(
      await screen.findByText(/Build Offline Sensor Logger Firmware/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/SkillGate Certification Required/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Start Structured Proposal/i })).not.toBeInTheDocument();
  });
});
