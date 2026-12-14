import { Routes, Route, Navigate } from 'react-router-dom';
import LoadingScreen from './pages/auth/LoadingScreen.jsx';
import AuthPage from './pages/auth/AuthPage.jsx';
import UserLayout from './layouts/UserLayout.jsx';
import NewsPage from './pages/user/NewsPage.jsx';
import ReportsPage from './pages/user/ReportsPage.jsx';
import JobsPage from './pages/user/JobsPage.jsx';
import ProfilePage from './pages/user/ProfilePage.jsx';
import MunicipalLayout from './layouts/MunicipalLayout.jsx';
import MunicipalHome from './pages/municipal/MunicipalHome.jsx';
import MunicipalNews from './pages/municipal/MunicipalNews.jsx';
import MunicipalReports from './pages/municipal/MunicipalReports.jsx';
import MunicipalJobs from './pages/municipal/MunicipalJobs.jsx';
import MunicipalEnrollments from './pages/municipal/MunicipalEnrollments.jsx';
import { useAuth } from './hooks/useAuth.jsx';

function RequireUser({ children }) {
  const { session, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!session) return <Navigate to="/auth" replace />;
  return children;
}


function RequireCitizen({ children }) {
  const { session, loading, isMunicipal, role } = useAuth();
  if (loading) return <LoadingScreen />;
  if (session && role === null) return <LoadingScreen />;
  if (session && isMunicipal) return <Navigate to="/municipal" replace />;
  return children;
}
function RequireMunicipal({ children }) {
  const { session, loading, isMunicipal, role } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!session) return <Navigate to="/auth" replace />;
  // Wait until role is resolved — before the role effect runs, role is `null`
  if (role === null || role === undefined) return <LoadingScreen />;
  if (!isMunicipal) return <Navigate to="/app/news" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LoadingScreen redirect />} />
      <Route path="/auth" element={<AuthPage />} />

      <Route path="/app" element={<RequireCitizen><UserLayout /></RequireCitizen>}>
        <Route index element={<Navigate to="news" replace />} />
        <Route path="news" element={<NewsPage />} />
        <Route path="jobs" element={<JobsPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route
          path="profile"
          element={
            <RequireUser>
              <ProfilePage />
            </RequireUser>
          }
        />
      </Route>

      <Route
        path="/municipal"
        element={
          <RequireMunicipal>
            <MunicipalLayout />
          </RequireMunicipal>
        }
      >
        <Route index element={<MunicipalHome />} />
        <Route path="news" element={<MunicipalNews />} />
        <Route path="reports" element={<MunicipalReports />} />
        <Route path="jobs" element={<MunicipalJobs />} />
        <Route path="enrollments" element={<MunicipalEnrollments />} />
        <Route path="*" element={<MunicipalHome />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}