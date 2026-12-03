import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLE_HOME_ROUTES } from '../utils/validators.js';

export function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="auth-wrapper">
        <div className="card card-body">Loading your session...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const target = ROLE_HOME_ROUTES[user.role] || '/login';
    return <Navigate to={target} replace />;
  }

  return children;
}

export function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="auth-wrapper">
        <div className="card card-body">Loading...</div>
      </div>
    );
  }

  if (user) {
    const target = ROLE_HOME_ROUTES[user.role] || '/';
    return <Navigate to={target} replace />;
  }

  return children;
}
