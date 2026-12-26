// Every value from a browser goes through one of these. They always return plain strings, numbers,
// booleans or lists of them, so nothing a visitor sends can reach MongoDB as a query operator.
import { Fail } from './http.js';

const bad = m => new Fail(400, 'invalid', m);

export function text(v, name, { min = 1, max = 200, lines = false } = {}) {
  if (v != null && typeof v !== 'string' && typeof v !== 'number') throw bad('Check ' + name + '.');
  let s = String(v ?? '').normalize('NFC').replace(lines ? /[\u0000-\u0009\u000b-\u001f\u007f]/g : /[\u0000-\u001f\u007f]/g, ' ').trim();
  if (s.length < min) throw bad(min <= 1 ? 'Enter ' + name + '.' : `Enter at least ${min} characters for ${name}.`);
  if (s.length > max) throw bad(`Keep ${name} under ${max} characters.`);
  return s;
}
export function email(v) {
  const s = text(v, 'your email', { max: 160 }).toLowerCase();
  if (!/^[^\s@<>"'`\\]+@[^\s@<>"'`\\]+\.[^\s@<>"'`\\]{2,}$/.test(s)) throw bad('Enter an email address like name@example.com.');
  return s;
}
/** Indian mobile, stored as "+91 98765 43210". */
export function phone(v) {
  const d = String(typeof v === 'string' || typeof v === 'number' ? v : '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
  if (!/^[6-9]\d{9}$/.test(d)) throw bad('Enter a 10-digit Indian mobile number.');
  return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
}
export function password(v) {
  if (typeof v !== 'string' || v.length < 8) throw bad('Choose a password of at least 8 characters.');
  if (v.length > 200) throw bad('Choose a password under 200 characters.');
  return v;
}
export function oneOf(v, list, name) { if (!list.includes(v)) throw bad('Choose ' + name + '.'); return v; }
export function ymd(v, name = 'a date') {
  const s = typeof v === 'string' ? v : '';
  const t = /^\d{4}-\d{2}-\d{2}$/.test(s) ? Date.parse(s + "T00:00:00Z") : NaN;
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== s) throw bad("Choose " + name + ".");
  return s;
}
export function gstin(v) {
  const s = String(v ?? '').trim().toUpperCase();
  if (s && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z][0-9A-Z]{2}$/.test(s)) throw bad('Enter a 15-character GSTIN, like 24AAAAA0000A1Z5.');
  return s;
}
export function id(v, name = 'record') { const s = typeof v === 'string' ? v : ''; if (!/^[A-Za-z0-9_-]{1,80}$/.test(s)) throw new Fail(404, 'not_found', `That ${name} could not be found.`); return s; }
/** Specialisations: { majors: [..], subs: { major: [minor] } } */
export function specialisations(majors, subs) {
  if (!Array.isArray(majors) || !majors.length || majors.length > 10) throw bad('Choose at least one specialisation.');
  const m = [...new Set(majors.map(x => text(x, 'a specialisation', { max: 80 })))], out = {};
  for (const k of m) {
    if (/^\$|\.|^__proto__$/.test(k)) throw bad('Check the specialisations.');
    const l = subs && typeof subs === 'object' && Object.hasOwn(subs, k) ? subs[k] : [];
    if (Array.isArray(l) && l.length) out[k] = l.slice(0, 20).map(x => text(x, 'a specialisation', { max: 80 }));
  }
  return { majors: m, subs: out };
}
