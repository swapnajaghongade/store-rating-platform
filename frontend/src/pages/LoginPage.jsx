import { useState } from 'react';
import { AlertCircle, Star } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { FormField } from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  ROLE_HOME_ROUTES,
  collectFieldErrors,
  validateEmail,
} from '../utils/validators.js';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@storerate.com', password: 'Admin@1234' },
  { label: 'Normal User', email: 'alex.user@storerate.com', password: 'User@1234' },
  { label: 'Store Owner', email: 'elena.owner@storerate.com', password: 'Owner@1234' },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const errors = collectFieldErrors({
      email: validateEmail(email),
      password: !password ? 'Password is required.' : null,
    });
    if (errors) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      navigate(ROLE_HOME_ROUTES[user.role] || '/', { replace: true });
    } catch (err) {
      if (err.details) setFieldErrors(err.details);
      setServerError(err.message || 'Unable to log in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <div style={{ display: 'inline-flex' }}>
            <span className="brand-icon">
              <Star size={18} fill="currentColor" />
            </span>
          </div>
          <h1>Sign in to StoreRate</h1>
          <p>Single login for System Administrators, Store Owners, and Shoppers</p>
        </div>

        <form onSubmit={handleSubmit} className="form-stack" noValidate>
          {serverError && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={17} />
              <span>{serverError}</span>
            </div>
          )}

          <FormField id="login-email" label="Email" error={fieldErrors.email}>
            <input
              id="login-email"
              type="email"
              className={`input ${fieldErrors.email ? 'has-error' : ''}`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </FormField>

          <FormField
            id="login-password"
            label="Password"
            error={fieldErrors.password}
          >
            <input
              id="login-password"
              type="password"
              className={`input ${fieldErrors.password ? 'has-error' : ''}`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
            />
          </FormField>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting}
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p
          style={{
            marginTop: 18,
            marginBottom: 0,
            textAlign: 'center',
            fontSize: '0.88rem',
            color: 'var(--ink-secondary)',
          }}
        >
          New user? <Link to="/signup">Create a Normal User account</Link>
        </p>

        <div className="demo-box">
          <p className="demo-box-title">Quick Fill Seeded Demo Accounts</p>
          <div className="demo-buttons">
            {DEMO_ACCOUNTS.map((acct) => (
              <button
                key={acct.label}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setEmail(acct.email);
                  setPassword(acct.password);
                  setFieldErrors({});
                  setServerError('');
                }}
              >
                {acct.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
