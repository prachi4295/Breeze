import * as React from 'react';
import { useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppShell } from '@/components/AppShell';
import { ToastViewport, TooltipProvider } from '@/components/common';
import { AiDesignStudioPage } from '@/pages/AiDesignStudioPage';
import { ComingSoonPage } from '@/pages/ComingSoonPage';
import { CrochetStudio3DPage } from '@/pages/CrochetStudio3DPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { DesignSystemPage } from '@/pages/DesignSystemPage';
import { LandingPage } from '@/pages/LandingPage';
import { LearningCentrePage } from '@/pages/LearningCentrePage';
import { LoginPage } from '@/pages/LoginPage';
import { MarketplacePage } from '@/pages/MarketplacePage';
import { MaterialCalculatorPage } from '@/pages/MaterialCalculatorPage';
import { MyOrdersPage } from '@/pages/MyOrdersPage';
import { MyProjectsPage } from '@/pages/MyProjectsPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { PatternLibraryPage } from '@/pages/PatternLibraryPage';
import { PatternStudioPage } from '@/pages/PatternStudioPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { SellerPortalPage } from '@/pages/SellerPortalPage';
import { SignupPage } from '@/pages/SignupPage';
import { RequireAuth, RequireRole } from '@/routes/guards';
import { useAuthStore } from '@/stores/authStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
    },
  },
});

export function App(): React.JSX.Element {
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={200}>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route
              path="/onboarding"
              element={
                <RequireAuth>
                  <OnboardingPage />
                </RequireAuth>
              }
            />

            {/* Authenticated application shell */}
            <Route
              element={
                <RequireAuth>
                  <AppShell />
                </RequireAuth>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/ai-design-studio" element={<AiDesignStudioPage />} />
              <Route path="/pattern-studio" element={<PatternStudioPage />} />
              <Route path="/pattern-library" element={<PatternLibraryPage />} />
              <Route path="/3d-crochet-studio" element={<CrochetStudio3DPage />} />
              <Route path="/learning-centre" element={<LearningCentrePage />} />
              <Route path="/material-calculator" element={<MaterialCalculatorPage />} />
              <Route path="/marketplace" element={<MarketplacePage />} />
              <Route path="/my-projects" element={<MyProjectsPage />} />
              <Route path="/my-orders" element={<MyOrdersPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route
                path="/seller-portal"
                element={
                  <RequireRole allowed={['seller']}>
                    <SellerPortalPage />
                  </RequireRole>
                }
              />
              {import.meta.env.DEV && (
                <Route path="/dev/design-system" element={<DesignSystemPage />} />
              )}
              <Route
                path="*"
                element={
                  <ComingSoonPage
                    item={{
                      label: 'Page Not Found',
                      to: '/dashboard',
                      phase: 1,
                      summary: 'The requested route does not exist in Crochet Studio AI.',
                    }}
                  />
                }
              />
            </Route>
          </Routes>
          <ToastViewport />
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
