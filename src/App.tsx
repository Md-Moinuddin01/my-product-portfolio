import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { WorkspaceProvider } from '@/context/WorkspaceContext';
import { AppShell } from '@/components/layout/AppShell';
import { ToastRegion } from '@/components/ui/Toast';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { SignupPage } from '@/pages/SignupPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { WorkspacePage } from '@/pages/WorkspacePage';
import { ConversationsPage } from '@/pages/ConversationsPage';
import { AnalyzePage } from '@/pages/AnalyzePage';
import { CommitmentsPage } from '@/pages/CommitmentsPage';
import { CommitmentDetailPage } from '@/pages/CommitmentDetailPage';
import { ReviewPage } from '@/pages/ReviewPage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { ExperimentsPage } from '@/pages/ExperimentsPage';
import { SettingsPage } from '@/pages/SettingsPage';

function ProtectedShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080808] flex items-center justify-center text-sm text-[#A1A1AA]">
        Loading PromiseTrace AI...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <AppShell>{children}</AppShell>;
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <WorkspaceProvider>
          <BrowserRouter basename={import.meta.env.BASE_URL}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />

              <Route path="/dashboard" element={<ProtectedShell><DashboardPage /></ProtectedShell>} />
              <Route path="/workspace" element={<ProtectedShell><WorkspacePage /></ProtectedShell>} />
              <Route path="/conversations" element={<ProtectedShell><ConversationsPage /></ProtectedShell>} />
              <Route path="/analyze" element={<ProtectedShell><AnalyzePage /></ProtectedShell>} />
              <Route path="/commitments" element={<ProtectedShell><CommitmentsPage /></ProtectedShell>} />
              <Route path="/commitments/:id" element={<ProtectedShell><CommitmentDetailPage /></ProtectedShell>} />
              <Route path="/review" element={<ProtectedShell><ReviewPage /></ProtectedShell>} />
              <Route path="/analytics" element={<ProtectedShell><AnalyticsPage /></ProtectedShell>} />
              <Route path="/experiments" element={<ProtectedShell><ExperimentsPage /></ProtectedShell>} />
              <Route path="/settings" element={<ProtectedShell><SettingsPage /></ProtectedShell>} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <ToastRegion />
          </BrowserRouter>
        </WorkspaceProvider>
      </AuthProvider>
    </MotionConfig>
  );
}

export default App;
