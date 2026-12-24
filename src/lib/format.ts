export const formatMoney = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export function initials(name: string): string {
  const words = name
    .replace(/^(CA|CS|Adv\.?)\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const first = words[0];
  if (!first) return '?';
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? '') : '';
  return ((first[0] ?? '') + last).toUpperCase();
}

export const firstName = (name: string) => name.trim().split(' ')[0] ?? '';

/** Short reference such as BK4F2K9ABC. */
export const uid = (prefix = '') =>
  prefix + Date.now().toString(36).toUpperCase().slice(-5) + Math.random().toString(36).slice(2, 5).toUpperCase();

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const slugify = (text: string, max = 60) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, max);

/** Digits of an Indian mobile number, without +91 or a leading 0. */
const mobileDigits = (v: string) =>
  v
    .replace(/\D/g, '')
    .replace(/^91(?=\d{10}$)/, '')
    .replace(/^0(?=\d{10}$)/, '');

export const isIndianMobile = (v: string) => /^[6-9]\d{9}$/.test(mobileDigits(v));

/** +91 98765 43210, or the text unchanged when it is not a 10-digit number. */
export function normalisePhone(v: string): string {
  const d = mobileDigits(v);
  return d.length === 10 ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : v.trim();
}

export const telHref = (phone: string) => `tel:${phone.replace(/\s/g, '')}`;

/** Case-insensitive "contains" over several fields. An empty query matches everything. */
export const matches = (query: string, ...fields: (string | undefined)[]) =>
  !query || fields.join(' ').toLowerCase().includes(query.toLowerCase());

/** Fees include 18% GST. */
export function splitGst(total: number) {
  const taxable = Math.round((total / 1.18) * 100) / 100;
  return { taxable, gst: Math.round((total - taxable) * 100) / 100 };
}
