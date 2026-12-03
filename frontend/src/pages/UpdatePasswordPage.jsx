import { useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { FormField, PasswordChecklist } from '../components/FormField.jsx';
import { collectFieldErrors, validatePassword } from '../utils/validators.js';

export function UpdatePasswordPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setSuccessMessage('');

    const errors = collectFieldErrors({
      currentPassword: !currentPassword ? 'Current password is required.' : null,
      newPassword: validatePassword(newPassword),
      confirmPassword:
        confirmPassword !== newPassword
          ? 'Confirmation password does not match.'
          : null,
    });

    if (errors) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await apiRequest('/auth/password', {
        method: 'PATCH',
        body: { currentPassword, newPassword },
      });
      setSuccessMessage(res.message || 'Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      if (err.details) setFieldErrors(err.details);
      setServerError(err.message || 'Could not update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 520 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Update Password</h1>
          <p className="page-subtitle">
            Keep your account secure with a strong password.
          </p>
        </div>
      </div>

      <div className="card card-body">
        <form onSubmit={handleSubmit} className="form-stack" noValidate>
          {serverError && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={17} />
              <span>{serverError}</span>
            </div>
          )}

          {successMessage && (
            <div className="alert alert-success" role="status">
              <CheckCircle2 size={17} />
              <span>{successMessage}</span>
            </div>
          )}

          <FormField
            id="current-password"
            label="Current Password"
            error={fieldErrors.currentPassword}
          >
            <input
              id="current-password"
              type="password"
              className={`input ${fieldErrors.currentPassword ? 'has-error' : ''}`}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
            />
          </FormField>

          <FormField
            id="new-password"
            label="New Password"
            error={fieldErrors.newPassword}
          >
            <input
              id="new-password"
              type="password"
              className={`input ${fieldErrors.newPassword ? 'has-error' : ''}`}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
            />
            <PasswordChecklist password={newPassword} />
          </FormField>

          <FormField
            id="confirm-password"
            label="Confirm New Password"
            error={fieldErrors.confirmPassword}
          >
            <input
              id="confirm-password"
              type="password"
              className={`input ${fieldErrors.confirmPassword ? 'has-error' : ''}`}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
            />
          </FormField>

          <div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              <KeyRound size={16} />
              {submitting ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
