import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';

// Core Layouts & Home (eager for fastest first paint)
import Layout from './components/layout/Layout';
import HomePage from './pages/HomePage';
import ProtectedRoute from './components/common/ProtectedRoute';

// Lazy-loaded Public & Admin Routes (cuts mobile initial JS payload significantly)
const AdminLayout = lazy(() => import('./components/layout/AdminLayout'));
const MatchDetailPage = lazy(() => import('./pages/MatchDetailPage'));
const SportsCategoryPage = lazy(() => import('./pages/SportsCategoryPage'));
const CompetitionsPage = lazy(() => import('./pages/CompetitionsPage'));
const TeamsPage = lazy(() => import('./pages/TeamsPage'));
const PlayersPage = lazy(() => import('./pages/PlayersPage'));
const RankingsPage = lazy(() => import('./pages/RankingsPage'));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'));
const PoliciesPage = lazy(() => import('./pages/PoliciesPage'));
const PolicyDetailPage = lazy(() => import('./pages/PolicyDetailPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminBannersPage = lazy(() => import('./pages/admin/AdminBannersPage'));
const AdminTournamentsPage = lazy(() => import('./pages/admin/AdminTournamentsPage'));
const AdminOtherSportsPage = lazy(() => import('./pages/admin/AdminOtherSportsPage'));
const AdminBlogsPage = lazy(() => import('./pages/admin/AdminBlogsPage'));
const AdminVideosPage = lazy(() => import('./pages/admin/AdminVideosPage'));
const AdminSocialLinksPage = lazy(() => import('./pages/admin/AdminSocialLinksPage'));
const AdminEmailPage = lazy(() => import('./pages/admin/AdminEmailPage'));
const AdminHistoryPage = lazy(() => import('./pages/admin/AdminHistoryPage'));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'));

function PageFallback() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <div className="w-7 h-7 rounded-full border-2 border-red-200 border-t-red-600 animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              {/* Public Routes */}
              <Route element={<Layout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/match/:matchId" element={<MatchDetailPage />} />
                <Route path="/sports/:slug" element={<SportsCategoryPage />} />
                <Route path="/series" element={<CompetitionsPage />} />
                <Route path="/teams" element={<TeamsPage />} />
                <Route path="/players" element={<PlayersPage />} />
                <Route path="/rankings" element={<RankingsPage />} />
                <Route path="/policies" element={<PoliciesPage />} />
                <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                <Route path="/terms-of-use" element={<PolicyDetailPage slugOverride="terms-of-use" />} />
                <Route path="/cookie-policy" element={<PolicyDetailPage slugOverride="cookie-policy" />} />
                <Route path="/disclaimer" element={<PolicyDetailPage slugOverride="disclaimer" />} />
                <Route path="/copyright-policy" element={<PolicyDetailPage slugOverride="copyright-policy" />} />
                <Route path="/grievance-redressal" element={<PolicyDetailPage slugOverride="grievance-redressal" />} />
                <Route path="/about-us" element={<PolicyDetailPage slugOverride="about-us" />} />
                <Route path="/contact-us" element={<PolicyDetailPage slugOverride="contact-us" />} />
                <Route path="/editorial-policy" element={<PolicyDetailPage slugOverride="editorial-policy" />} />
                <Route path="/corrections-policy" element={<PolicyDetailPage slugOverride="corrections-policy" />} />
                <Route path="/advertising-policy" element={<PolicyDetailPage slugOverride="advertising-policy" />} />
                <Route path="/policies/:slug" element={<PolicyDetailPage />} />
                <Route path="/about" element={<PolicyDetailPage slugOverride="about-us" />} />
                <Route path="/contact" element={<PolicyDetailPage slugOverride="contact-us" />} />
              </Route>

              {/* Admin Login (no layout) */}
              <Route path="/admin/login" element={<AdminLoginPage />} />

              {/* Protected Admin Routes */}
              <Route element={<ProtectedRoute />}>
                <Route element={<AdminLayout />}>
                  <Route path="/admin" element={<AdminDashboardPage />} />
                  <Route path="/admin/banners" element={<AdminBannersPage />} />
                  <Route path="/admin/tournaments" element={<AdminTournamentsPage />} />
                  <Route path="/admin/other-sports" element={<AdminOtherSportsPage />} />
                  <Route path="/admin/blogs" element={<AdminBlogsPage />} />
                  <Route path="/admin/videos" element={<AdminVideosPage />} />
                  <Route path="/admin/social-links" element={<AdminSocialLinksPage />} />
                  <Route path="/admin/email" element={<AdminEmailPage />} />
                  <Route path="/admin/history" element={<AdminHistoryPage />} />
                  <Route path="/admin/settings" element={<AdminSettingsPage />} />
                </Route>
              </Route>

              {/* 404 */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
