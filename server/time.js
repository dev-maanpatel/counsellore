// All bookings are in Indian time (IST, UTC+5:30, no daylight saving), wherever the server runs.
const IST = 330 * 60000;
export const istYmd = (t = Date.now()) => new Date(t + IST).toISOString().slice(0, 10);
export const addDays = (ymd, n) => new Date(Date.parse(ymd + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
export const weekday = ymd => new Date(ymd + 'T00:00:00Z').getUTCDay();
export const startOf = b => Date.parse(`${b.date}T${b.time}:00+05:30`);
/** Indian financial year, for invoice numbers: 26-27 */
export function finYear(t = Date.now()) {
  const [y, m] = istYmd(t).split('-').map(Number), a = m >= 4 ? y : y - 1;
  return String(a).slice(2) + '-' + String(a + 1).slice(2);
}
export const SLOT_TIMES = ['10:00', '11:00', '12:00', '15:00', '16:00', '17:00', '18:00'];
