import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { LemProvider } from '@/context/LemContext';
import { AppShell } from '@/components/layout/AppShell';
import { MarketplaceShell } from '@/components/layout/MarketplaceShell';

// Marketplace Pages
import { HomePage } from '@/pages/marketplace/HomePage';
import { GigsPage } from '@/pages/marketplace/GigsPage';
import { GigDetailPage } from '@/pages/marketplace/GigDetailPage';
import { TalentPage } from '@/pages/marketplace/TalentPage';
import { HowItWorksPage } from '@/pages/marketplace/HowItWorksPage';
import { AuthPage } from '@/pages/marketplace/AuthPage';
import { EngineerDashboardPage } from '@/pages/marketplace/EngineerDashboardPage';
import { EngineerProfilePage } from '@/pages/marketplace/EngineerProfilePage';
import {
  EngineerApplicationsPage,
  EngineerSavedPage,
} from '@/pages/marketplace/EngineerApplicationsPage';
import { BusinessDashboardPage } from '@/pages/marketplace/BusinessDashboardPage';
import { BusinessGigsPage } from '@/pages/marketplace/BusinessGigsPage';
import {
  ProjectsListPage,
  ProjectWorkspacePage,
} from '@/pages/marketplace/ProjectsPage';
import { MessagesPage } from '@/pages/marketplace/MessagesPage';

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
            {/* Full-screen Business Location Map (lazy-loaded client chunk) */}
            <Route
              path="/studio/map"
              element={
                <Suspense
                  fallback={
                    <div className="flex h-screen items-center justify-center bg-[#09090B] text-xs text-zinc-400">
                      Loading live map...
                    </div>
                  }
                >
                  <BusinessLocationMapPage />
                </Suspense>
              }
            />

            {/* Internal BTNA Surveying Studio */}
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

            {/* Public & Authenticated Marketplace */}
            <Route
              path="/*"
              element={
                <MarketplaceShell>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/gigs" element={<GigsPage />} />
                    <Route path="/gigs/:id" element={<GigDetailPage />} />
                    <Route path="/talent" element={<TalentPage />} />
                    <Route path="/how-it-works" element={<HowItWorksPage mode="how" />} />
                    <Route path="/about" element={<HowItWorksPage mode="about" />} />
                    <Route path="/login" element={<AuthPage defaultMode="login" />} />
                    <Route path="/join" element={<AuthPage defaultMode="join" />} />

                    <Route path="/engineer/dashboard" element={<EngineerDashboardPage />} />
                    <Route path="/engineer/profile" element={<EngineerProfilePage />} />
                    <Route path="/engineer/saved" element={<EngineerSavedPage />} />
                    <Route
                      path="/engineer/applications"
                      element={<EngineerApplicationsPage />}
                    />

                    <Route path="/business/dashboard" element={<BusinessDashboardPage />} />
                    <Route path="/business/profile" element={<BusinessDashboardPage />} />
                    <Route path="/business/gigs" element={<BusinessGigsPage />} />

                    <Route path="/projects" element={<ProjectsListPage />} />
                    <Route path="/projects/:id" element={<ProjectWorkspacePage />} />
                    <Route path="/messages" element={<MessagesPage />} />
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
