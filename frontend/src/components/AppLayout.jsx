import { KeyRound, LogOut, Store, ShieldCheck, Star } from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import {
  ROLES,
  ROLE_BADGE_CLASS,
  ROLE_HOME_ROUTES,
  ROLE_LABELS,
} from '../utils/validators.js';

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const homeRoute = user ? ROLE_HOME_ROUTES[user.role] || '/' : '/';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <NavLink to={homeRoute} className="brand">
            <span className="brand-icon">
              <Star size={18} fill="currentColor" />
            </span>
            <span>StoreRate</span>
          </NavLink>

          <nav className="nav-links" aria-label="Primary navigation">
            {user?.role === ROLES.SYSTEM_ADMIN && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
              >
                <ShieldCheck size={16} />
                Admin Console
              </NavLink>
            )}

            {user?.role === ROLES.NORMAL_USER && (
              <NavLink
                to="/stores"
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
              >
                <Store size={16} />
                Browse Stores
              </NavLink>
            )}

            {user?.role === ROLES.STORE_OWNER && (
              <NavLink
                to="/owner"
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
              >
                <Store size={16} />
                Store Dashboard
              </NavLink>
            )}

            <NavLink
              to="/settings/password"
              className={({ isActive }) =>
                `nav-link ${isActive ? 'active' : ''}`
              }
            >
              <KeyRound size={16} />
              Update Password
            </NavLink>
          </nav>

          <div className="topbar-user">
            {user && (
              <div className="user-pill" title={user.email}>
                <span className="user-pill-name">{user.name}</span>
                <span className={ROLE_BADGE_CLASS[user.role]}>
                  {ROLE_LABELS[user.role]}
                </span>
              </div>
            )}

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleLogout}
            >
              <LogOut size={15} />
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="main-container">
        <Outlet />
      </main>
    </div>
  );
}
