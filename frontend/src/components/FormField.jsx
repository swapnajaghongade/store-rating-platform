import { CheckCircle2, Circle } from 'lucide-react';
import { getPasswordChecklist } from '../utils/validators.js';

export function FormField({
  id,
  label,
  error,
  hint,
  counter,
  counterState = '',
  children,
}) {
  return (
    <div className="form-field">
      <div className="field-header">
        <label className="field-label" htmlFor={id}>
          {label}
        </label>
        {counter && (
          <span className={`field-counter ${counterState}`}>{counter}</span>
        )}
      </div>
      {children}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      {!error && hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

export function PasswordChecklist({ password }) {
  const items = getPasswordChecklist(password);
  return (
    <ul className="checklist" aria-label="Password requirements">
      {items.map((item) => (
        <li key={item.label} className={item.met ? 'met' : ''}>
          {item.met ? <CheckCircle2 size={14} /> : <Circle size={14} />}
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  );
}
