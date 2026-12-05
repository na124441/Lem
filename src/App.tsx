import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LemProvider } from '@/context/LemContext';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/pages/DashboardPage';
import { BusinessesPage } from '@/pages/BusinessesPage';
import { BusinessDetailPage } from '@/pages/BusinessDetailPage';
import { SurveyWizardPage } from '@/pages/SurveyWizardPage';
import { ProblemsOpportunitiesPage } from '@/pages/ProblemsOpportunitiesPage';
import { SurveyHistoryPage } from '@/pages/SurveyHistoryPage';
import { SettingsPage } from '@/pages/SettingsPage';

export function App() {
  return (
    <LemProvider>
      <BrowserRouter>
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
            <Route path="/history" element={<SurveyHistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </LemProvider>
  );
}

export default App;
