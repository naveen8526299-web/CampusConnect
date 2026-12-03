export interface PasswordStrengthResult {
  minLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumberOrSymbol: boolean;
  score: number;
  valid: boolean;
  label: string;
}

export function evaluatePasswordStrength(pw: string): PasswordStrengthResult {
  const minLength = pw.length >= 8;
  const hasUpper = /[A-Z]/.test(pw);
  const hasLower = /[a-z]/.test(pw);
  const hasNumberOrSymbol = /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pw);
  const score = [minLength, hasUpper, hasLower, hasNumberOrSymbol].filter(Boolean).length;
  const valid = score === 4;
  const label = score <= 1 ? 'Weak' : score === 2 ? 'Fair' : score === 3 ? 'Good' : 'Strong';
  return { minLength, hasUpper, hasLower, hasNumberOrSymbol, score, valid, label };
}

/**
 * Ensures post-login redirects stay inside local application paths cleanly.
 */
export function sanitizeRedirectPath(raw: string | null | undefined, fallback = '/feed'): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return fallback;
  const pathOnly = trimmed.split('?')[0];
  if (['/login', '/signup', '/forgot-password', '/reset-password'].includes(pathOnly)) {
    return fallback;
  }
  return trimmed;
}
