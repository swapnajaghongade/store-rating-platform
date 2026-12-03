import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout.jsx';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { OwnerDashboardPage } from './pages/OwnerDashboardPage.jsx';
import { SignupPage } from './pages/SignupPage.jsx';
import { UpdatePasswordPage } from './pages/UpdatePasswordPage.jsx';
import { UserStoresPage } from './pages/UserStoresPage.jsx';
import { ROLES, ROLE_HOME_ROUTES } from './utils/validators.js';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="auth-wrapper">
        <div className="card card-body">Loading...</div>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={ROLE_HOME_ROUTES[user.role] || '/login'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<RootRedirect />} />

        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />

        <Route
          path="/signup"
          element={
            <PublicOnlyRoute>
              <SignupPage />
            </PublicOnlyRoute>
          }
        />

        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={[ROLES.SYSTEM_ADMIN]}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/stores"
            element={
              <ProtectedRoute allowedRoles={[ROLES.NORMAL_USER]}>
                <UserStoresPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/owner"
            element={
              <ProtectedRoute allowedRoles={[ROLES.STORE_OWNER]}>
                <OwnerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route path="/settings/password" element={<UpdatePasswordPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
