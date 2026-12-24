import { isIndianMobile } from '@/lib/format';

/** Returns an error message, or '' when the value is fine. */
export type Rule<V> = (value: V, all: Record<string, unknown>) => string;

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const GSTIN_PATTERN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z][0-9A-Z]{2}$/i;

/* Every rule except `required` and `checked` accepts an empty value, so optional fields stay optional. */
export const required =
  (message: string): Rule<string> =>
  (v) =>
    v.trim() ? '' : message;

export const email =
  (message = 'Enter an email address like name@example.com'): Rule<string> =>
  (v) =>
    !v || EMAIL_PATTERN.test(v.trim()) ? '' : message;

export const phone =
  (message = 'Enter a 10-digit Indian mobile number'): Rule<string> =>
  (v) =>
    !v || isIndianMobile(v) ? '' : message;

export const minLength =
  (n: number, message = `Enter at least ${n} characters`): Rule<string> =>
  (v) =>
    !v || v.trim().length >= n ? '' : message;

export const gstin =
  (message = 'Enter a 15-character GSTIN, like 24AAAAA0000A1Z5'): Rule<string> =>
  (v) =>
    !v || GSTIN_PATTERN.test(v.trim()) ? '' : message;

export const checked =
  (message: string): Rule<boolean> =>
  (v) =>
    v ? '' : message;

export function passwordProblem(password: string, confirm: string): string {
  if (password.length < 8) return 'Choose a password of at least 8 characters';
  return password === confirm ? '' : 'The two passwords do not match';
}
