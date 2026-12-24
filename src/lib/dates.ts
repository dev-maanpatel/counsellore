/** Date helpers. Always local time, never UTC. Dates are stored as yyyy-mm-dd and times as HH:MM. */

export function today(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

const pad = (n: number) => String(n).padStart(2, '0');

export const toYmd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function parseYmd(s: string): Date {
  const [y = 0, m = 1, d = 1] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

const SHORT: Intl.DateTimeFormatOptions = {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
};

export const formatDate = (d: Date | string, options: Intl.DateTimeFormatOptions = SHORT) =>
  (d instanceof Date ? d : parseYmd(d)).toLocaleDateString('en-IN', options);

/** 14:30 -> 2:30 PM */
export function formatTime(hhmm: string): string {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}`;
}

export const daysBetween = (a: Date, b: Date) =>
  Math.round((parseYmd(toYmd(b)).getTime() - parseYmd(toYmd(a)).getTime()) / 86_400_000);

/** Today, Tomorrow, a weekday within the week, else the date. */
export function relativeDay(d: Date): string {
  const n = daysBetween(today(), d);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n > 1 && n < 7) return formatDate(d, { weekday: 'long' });
  return formatDate(d, { day: 'numeric', month: 'short' });
}

/** ISO timestamp -> 7 Oct 2026 */
export function formatStamp(iso: string | undefined): string {
  const d = new Date(iso ?? '');
  return isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
}

export const formatClock = (d: Date) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

/** ISO timestamp -> 7 Oct 2026, 2:30 pm */
export function formatStampTime(iso: string | undefined): string {
  const day = formatStamp(iso);
  return day && iso ? `${day}, ${formatClock(new Date(iso))}` : '';
}

/** ISO timestamp -> 5 min ago */
export function timeAgo(iso: string | undefined): string {
  if (!iso) return '';
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86_400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86_400 * 7) return `${Math.floor(s / 86_400)} d ago`;
  return formatStamp(iso);
}

export function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}
