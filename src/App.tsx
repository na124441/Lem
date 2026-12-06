import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { LemProvider } from '@/context/LemContext';
import { RequireAuth, RequireRole } from '@/components/auth/RouteGuards';
import { AppShell } from '@/components/layout/AppShell';
import { MarketplaceShell } from '@/components/layout/MarketplaceShell';

// Public & Ecosystem Pages
import { HomePage } from '@/pages/marketplace/HomePage';
import { GigsPage } from '@/pages/marketplace/GigsPage';
import { GigDetailPage } from '@/pages/marketplace/GigDetailPage';
import { TalentPage } from '@/pages/marketplace/TalentPage';
import { HowItWorksPage } from '@/pages/marketplace/HowItWorksPage';
import { AuthPage } from '@/pages/marketplace/AuthPage';
import {
  BecomeSolverPage,
  CategoriesPage,
  ContactPage,
  SkillGateOverviewPage,
  SubmitProblemLandingPage,
} from '@/pages/marketplace/PublicEcosystemPages';

// Solver Portal Pages
import { EngineerDashboardPage } from '@/pages/marketplace/EngineerDashboardPage';
import { EngineerProfilePage } from '@/pages/marketplace/EngineerProfilePage';
import {
  EngineerApplicationsPage,
  EngineerSavedPage,
} from '@/pages/marketplace/EngineerApplicationsPage';
import { SkillGatePortalPage } from '@/pages/marketplace/SkillGatePortalPage';
import { SolverEarningsPage } from '@/pages/marketplace/SolverEarningsPage';

// Problem Pitcher Portal Pages
import { BusinessDashboardPage } from '@/pages/marketplace/BusinessDashboardPage';
import { BusinessGigsPage } from '@/pages/marketplace/BusinessGigsPage';
import {
  PitcherProblemsPage,
  PitcherSubmitProblemPage,
} from '@/pages/marketplace/PitcherProblemPortalPage';

// Shared Authenticated Workspaces
import {
  ProjectsListPage,
  ProjectWorkspacePage,
} from '@/pages/marketplace/ProjectsPage';
import { MessagesPage } from '@/pages/marketplace/MessagesPage';

// LEM Admin Control Center
import { AdminControlCenterPage } from '@/pages/admin/AdminControlCenterPage';

// Internal Layer 1: BTNA Surveying Studio
import { DashboardPage } from '@/pages/DashboardPage';
import { BusinessesPage } from '@/pages/BusinessesPage';
import { BusinessDetailPage } from '@/pages/BusinessDetailPage';
import { SurveyWizardPage } from '@/pages/SurveyWizardPage';
import { ProblemsOpportunitiesPage } from '@/pages/ProblemsOpportunitiesPage';
import { SurveyHistoryPage } from '@/pages/SurveyHistoryPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { PublishQueuePage } from '@/pages/studio/PublishQueuePage';
import { ProspectIntelligencePage } from '@/pages/studio/ProspectIntelligencePage';
const BusinessLocationMapPage = lazy(() =>
  import('@/pages/studio/BusinessLocationMapPage').then((m) => ({
    default: m.BusinessLocationMapPage,
  }))
);

function StudioRoutes() {
  return (
    <RequireRole allowedRoles={['survey_admin']} portalLabel="BTNA Surveying Studio">
      <AppShell>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/businesses" element={<BusinessesPage />} />
          <Route path="/businesses/:id" element={<BusinessDetailPage />} />
          <Route path="/survey/new" element={<SurveyWizardPage />} />
          <Route path="/survey/draft/:draftId" element={<SurveyWizardPage />} />
          <Route
            path="/problems"
            element={<ProblemsOpportunitiesPage mode="problems" />}
          />
          <Route
            path="/opportunities"
            element={<ProblemsOpportunitiesPage mode="opportunities" />}
          />
          <Route path="/publish" element={<PublishQueuePage />} />
          <Route path="/intelligence" element={<ProspectIntelligencePage />} />
          <Route path="/history" element={<SurveyHistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/studio" replace />} />
        </Routes>
      </AppShell>
    </RequireRole>
  );
}

function RedirectBusinessDetail() {
  const { id } = useParams();
  return <Navigate to={`/studio/businesses/${id ?? ''}`} replace />;
}

function RedirectSurveyDraft() {
  const { draftId } = useParams();
  return <Navigate to={`/studio/survey/draft/${draftId ?? ''}`} replace />;
}

export function App() {
  return (
    <AuthProvider>
      <LemProvider>
        <BrowserRouter>
          <Routes>
            {/* Full-screen Business Location Map (Admin-only, lazy-loaded) */}
            <Route
              path="/studio/map"
              element={
                <RequireRole allowedRoles={['survey_admin']} portalLabel="Prospect Map">
                  <Suspense
                    fallback={
                      <div className="flex h-screen items-center justify-center bg-[#09090B] text-xs text-zinc-400">
                        Loading live map...
                      </div>
                    }
                  >
                    <BusinessLocationMapPage />
                  </Suspense>
                </RequireRole>
              }
            />

            {/* Internal BTNA Surveying Studio (Admin-only) */}
            <Route path="/studio/*" element={<StudioRoutes />} />

            {/* Legacy Studio route aliases so internal buttons never break */}
            <Route path="/businesses" element={<Navigate to="/studio/businesses" replace />} />
            <Route path="/businesses/:id" element={<RedirectBusinessDetail />} />
            <Route path="/survey/new" element={<Navigate to="/studio/survey/new" replace />} />
            <Route path="/survey/draft/:draftId" element={<RedirectSurveyDraft />} />
            <Route path="/problems" element={<Navigate to="/studio/problems" replace />} />
            <Route path="/opportunities" element={<Navigate to="/studio/opportunities" replace />} />
            <Route path="/history" element={<Navigate to="/studio/history" replace />} />
            <Route path="/settings" element={<Navigate to="/studio/settings" replace />} />

            {/* Public & Authenticated Marketplace + Portals */}
            <Route
              path="/*"
              element={
                <MarketplaceShell>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/gigs" element={<GigsPage />} />
                    <Route path="/gigs/:id" element={<GigDetailPage />} />
                    <Route path="/talent" element={<TalentPage />} />
                    <Route path="/categories" element={<CategoriesPage />} />
                    <Route path="/skillgate" element={<SkillGateOverviewPage />} />
                    <Route path="/submit-problem" element={<SubmitProblemLandingPage />} />
                    <Route path="/become-solver" element={<BecomeSolverPage />} />
                    <Route path="/how-it-works" element={<HowItWorksPage mode="how" />} />
                    <Route path="/about" element={<HowItWorksPage mode="about" />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/login" element={<AuthPage defaultMode="login" />} />
                    <Route path="/join" element={<AuthPage defaultMode="join" />} />

                    {/* Solver Portal */}
                    <Route
                      path="/engineer/dashboard"
                      element={
                        <RequireRole allowedRoles={['engineer']} portalLabel="Solver Portal">
                          <EngineerDashboardPage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="/engineer/profile"
                      element={
                        <RequireRole allowedRoles={['engineer']} portalLabel="Solver Profile">
                          <EngineerProfilePage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="/engineer/skillgate"
                      element={
                        <RequireRole allowedRoles={['engineer']} portalLabel="LEM SkillGate">
                          <SkillGatePortalPage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="/engineer/saved"
                      element={
                        <RequireRole allowedRoles={['engineer']} portalLabel="Saved Gigs">
                          <EngineerSavedPage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="/engineer/applications"
                      element={
                        <RequireRole allowedRoles={['engineer']} portalLabel="Solver Proposals">
                          <EngineerApplicationsPage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="/engineer/earnings"
                      element={
                        <RequireRole allowedRoles={['engineer']} portalLabel="Solver Earnings">
                          <SolverEarningsPage />
                        </RequireRole>
                      }
                    />

                    {/* Problem Pitcher Portal */}
                    <Route
                      path="/business/dashboard"
                      element={
                        <RequireRole allowedRoles={['business']} portalLabel="Problem Pitcher Portal">
                          <BusinessDashboardPage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="/business/profile"
                      element={
                        <RequireRole allowedRoles={['business']} portalLabel="Pitcher Organization">
                          <BusinessDashboardPage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="/business/submit-problem"
                      element={
                        <RequireRole allowedRoles={['business']} portalLabel="Submit Problem">
                          <PitcherSubmitProblemPage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="/business/problems"
                      element={
                        <RequireRole allowedRoles={['business']} portalLabel="My Problems">
                          <PitcherProblemsPage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="/business/gigs"
                      element={
                        <RequireRole allowedRoles={['business']} portalLabel="Proposals & Hiring">
                          <BusinessGigsPage />
                        </RequireRole>
                      }
                    />

                    {/* LEM Admin Control Center */}
                    <Route
                      path="/admin"
                      element={
                        <RequireRole allowedRoles={['survey_admin']} portalLabel="LEM Admin Control Center">
                          <AdminControlCenterPage />
                        </RequireRole>
                      }
                    />

                    {/* Authenticated Project Workspaces & Messaging */}
                    <Route
                      path="/projects"
                      element={
                        <RequireAuth>
                          <ProjectsListPage />
                        </RequireAuth>
                      }
                    />
                    <Route
                      path="/projects/:id"
                      element={
                        <RequireAuth>
                          <ProjectWorkspacePage />
                        </RequireAuth>
                      }
                    />
                    <Route
                      path="/messages"
                      element={
                        <RequireAuth>
                          <MessagesPage />
                        </RequireAuth>
                      }
                    />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </MarketplaceShell>
              }
            />
          </Routes>
        </BrowserRouter>
      </LemProvider>
    </AuthProvider>
  );
}

export default App;
