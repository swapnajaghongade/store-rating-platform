import { useState } from 'react';
import { AlertCircle, Star } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { FormField, PasswordChecklist } from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  ROLE_HOME_ROUTES,
  collectFieldErrors,
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/validators.js';

export function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    password: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const nameLen = form.name.trim().length;
  const addrLen = form.address.trim().length;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const errors = collectFieldErrors({
      name: validateName(form.name),
      email: validateEmail(form.email),
      address: validateAddress(form.address),
      password: validatePassword(form.password),
    });

    if (errors) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const user = await signup({
        name: form.name.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        password: form.password,
      });
      navigate(ROLE_HOME_ROUTES[user.role] || '/stores', { replace: true });
    } catch (err) {
      if (err.details) setFieldErrors(err.details);
      setServerError(err.message || 'Registration failed.');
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
          <h1>Create your account</h1>
          <p>Sign up as a Normal User to browse and rate registered stores</p>
        </div>

        <form onSubmit={handleSubmit} className="form-stack" noValidate>
          {serverError && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={17} />
              <span>{serverError}</span>
            </div>
          )}

          <FormField
            id="signup-name"
            label="Full Name"
            error={fieldErrors.name}
            counter={`${nameLen} / 20–60 chars`}
            counterState={
              nameLen === 0 ? '' : nameLen >= 20 && nameLen <= 60 ? 'valid' : 'invalid'
            }
          >
            <input
              id="signup-name"
              type="text"
              className={`input ${fieldErrors.name ? 'has-error' : ''}`}
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="Minimum 20 characters, maximum 60 characters"
              maxLength={60}
            />
          </FormField>

          <FormField id="signup-email" label="Email" error={fieldErrors.email}>
            <input
              id="signup-email"
              type="email"
              className={`input ${fieldErrors.email ? 'has-error' : ''}`}
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </FormField>

          <FormField
            id="signup-address"
            label="Address"
            error={fieldErrors.address}
            counter={`${addrLen} / 400 max`}
            counterState={addrLen > 400 ? 'invalid' : ''}
          >
            <textarea
              id="signup-address"
              rows={2}
              className={`textarea ${fieldErrors.address ? 'has-error' : ''}`}
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              placeholder="Enter your street address, city, state"
              maxLength={400}
            />
          </FormField>

          <FormField
            id="signup-password"
            label="Password"
            error={fieldErrors.password}
          >
            <input
              id="signup-password"
              type="password"
              className={`input ${fieldErrors.password ? 'has-error' : ''}`}
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
              placeholder="8–16 characters"
              autoComplete="new-password"
            />
            <PasswordChecklist password={form.password} />
          </FormField>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting}
          >
            {submitting ? 'Creating account...' : 'Create Account'}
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
          Already registered? <Link to="/login">Sign in instead</Link>
        </p>
      </div>
    </div>
  );
}
