export const ROLES = Object.freeze({
  SYSTEM_ADMIN: 'SYSTEM_ADMIN',
  NORMAL_USER: 'NORMAL_USER',
  STORE_OWNER: 'STORE_OWNER',
});

export const ROLE_LABELS = {
  [ROLES.SYSTEM_ADMIN]: 'System Administrator',
  [ROLES.NORMAL_USER]: 'Normal User',
  [ROLES.STORE_OWNER]: 'Store Owner',
};

export const ROLE_BADGE_CLASS = {
  [ROLES.SYSTEM_ADMIN]: 'badge badge-admin',
  [ROLES.NORMAL_USER]: 'badge badge-user',
  [ROLES.STORE_OWNER]: 'badge badge-owner',
};

export const ROLE_HOME_ROUTES = {
  [ROLES.SYSTEM_ADMIN]: '/admin',
  [ROLES.NORMAL_USER]: '/stores',
  [ROLES.STORE_OWNER]: '/owner',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UPPERCASE_REGEX = /[A-Z]/;
const SPECIAL_CHAR_REGEX = /[^A-Za-z0-9]/;

export function validateName(name) {
  if (typeof name !== 'string' || name.trim().length === 0) {
    return 'Name is required.';
  }
  const len = name.trim().length;
  if (len < 20 || len > 60) {
    return 'Name must be between 20 and 60 characters.';
  }
  return null;
}

export function validateEmail(email) {
  if (typeof email !== 'string' || email.trim().length === 0) {
    return 'Email is required.';
  }
  const trimmed = email.trim();
  if (trimmed.length > 255 || !EMAIL_REGEX.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validateAddress(address) {
  if (typeof address !== 'string' || address.trim().length === 0) {
    return 'Address is required.';
  }
  if (address.trim().length > 400) {
    return 'Address must not exceed 400 characters.';
  }
  return null;
}

export function validatePassword(password) {
  if (typeof password !== 'string' || password.length === 0) {
    return 'Password is required.';
  }
  if (password.length < 8 || password.length > 16) {
    return 'Password must be between 8 and 16 characters.';
  }
  if (!UPPERCASE_REGEX.test(password)) {
    return 'Password must include at least one uppercase letter.';
  }
  if (!SPECIAL_CHAR_REGEX.test(password)) {
    return 'Password must include at least one special character.';
  }
  return null;
}

export function getPasswordChecklist(password = '') {
  return [
    {
      label: '8 to 16 characters',
      met: password.length >= 8 && password.length <= 16,
    },
    {
      label: 'At least one uppercase letter (A-Z)',
      met: UPPERCASE_REGEX.test(password),
    },
    {
      label: 'At least one special character (!@#$%^&*...)',
      met: SPECIAL_CHAR_REGEX.test(password),
    },
  ];
}

export function collectFieldErrors(checks) {
  const errors = {};
  for (const [key, msg] of Object.entries(checks)) {
    if (msg) errors[key] = msg;
  }
  return Object.keys(errors).length > 0 ? errors : null;
}
