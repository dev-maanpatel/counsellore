import { downloadFile } from '@/lib/files';
import { PROFESSIONS } from '@/data/professions';
import type { Booking, Expert } from '@/types';

const pad = (n: number) => String(n).padStart(2, '0');
const stamp = (d: Date) =>
  `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
const clean = (s: string) => s.replace(/[,;\\]/g, (m) => `\\${m}`).replace(/\n/g, '\\n');

/** iCalendar text for a booking. Times are written in IST. */
function toIcs(booking: Booking, expert: Expert): string {
  const start = new Date(`${booking.date}T${booking.time}`);
  const end = new Date(start.getTime() + (booking.minutes || 30) * 60_000);
  const title = clean(`Counsellore call with ${expert.name}`);
  const details = clean(
    `${PROFESSIONS[expert.role].label} ${expert.name} will call you on ${booking.client.phone}. Booking ${booking.id}.`,
  );
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Counsellore//Booking//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${booking.id}@counsellore.com`,
    `DTSTAMP:${now}`,
    `DTSTART;TZID=Asia/Kolkata:${stamp(start)}`,
    `DTEND;TZID=Asia/Kolkata:${stamp(end)}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:${details}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT60M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${title}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export const downloadCalendarEvent = (booking: Booking, expert: Expert) =>
  downloadFile(`counsellore-${booking.id}.ics`, toIcs(booking, expert), 'text/calendar');
