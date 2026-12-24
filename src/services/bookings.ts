import { storage } from '@/lib/storage';
import { today, toYmd } from '@/lib/dates';
import { uid } from '@/lib/format';
import { pay } from '@/services/payments';
import { getSettings } from '@/services/settings';
import { getAccount, isBlocked, saveAccount } from '@/services/accounts';
import { getSession } from '@/services/session';
import type { Booking, ClientDetails, TakenSlot } from '@/types';

export const getBookings = () => storage.get<Booking[]>('bookings', []);
export const getBooking = (id: string) => getBookings().find((b) => b.id === id);

export const byDate = (a: Booking, b: Booking) => (a.date + a.time).localeCompare(b.date + b.time);

export const bookingsForEmail = (email: string) =>
  getBookings()
    .filter((b) => b.client.email === email.toLowerCase())
    .sort(byDate);

export const bookingsForExpert = (expertId: string) =>
  getBookings()
    .filter((b) => b.expertId === expertId)
    .sort(byDate);

function save(list: Booking[]) {
  storage.set('bookings', list);
  /* Anonymous copy of which slots are in use, so availability can be shown without personal details. */
  const taken = { ...storage.get<Record<string, TakenSlot>>('taken', {}) };
  list.forEach(({ id, expertId, date, time, status }) => (taken[id] = { expertId, date, time, status }));
  storage.set('taken', taken);
}

export function updateBooking(id: string, patch: Partial<Booking>): Booking | undefined {
  save(getBookings().map((b) => (b.id === id ? { ...b, ...patch } : b)));
  return getBooking(id);
}

/** Times already in use for an expert on a date (yyyy-mm-dd). */
export const takenTimes = (expertId: string, date: string) =>
  Object.values(storage.get<Record<string, TakenSlot>>('taken', {}))
    .filter((t) => t.expertId === expertId && t.date === date && t.status !== 'cancelled')
    .map((t) => t.time);

export const isPast = (b: Booking) => new Date(`${b.date}T${b.time}`) < new Date();
export const isRefunded = (b: Booking) => b.refund?.status === 'refunded';

export type BookingState = 'upcoming' | 'completed' | 'cancelled';
export function bookingState(b: Booking): BookingState {
  if (b.status === 'cancelled') return 'cancelled';
  return b.status === 'completed' || isPast(b) ? 'completed' : 'upcoming';
}

/** Next number in the CNS/26-27/0001 series. The financial year starts in April. */
function nextInvoice() {
  const t = today();
  const year = t.getMonth() >= 3 ? t.getFullYear() : t.getFullYear() - 1;
  const sequence = Math.max(storage.get('invoiceSeq', 0), getBookings().length) + 1;
  const fy = `${String(year).slice(2)}-${String(year + 1).slice(2)}`;
  return {
    sequence,
    invoiceNo: `CNS/${fy}/${String(sequence).padStart(4, '0')}`,
  };
}

interface NewBooking {
  expertId: string;
  date: string;
  time: string;
  question: string;
  client: ClientDetails;
}

/** Take payment and save the booking. Throws an Error with a message to show the client. */
export async function createBooking(input: NewBooking): Promise<Booking> {
  const settings = getSettings();
  if (isBlocked(input.client.email)) {
    throw new Error(`This account has been suspended. Write to ${settings.supportEmail} for help.`);
  }
  if (takenTimes(input.expertId, input.date).includes(input.time)) {
    throw new Error('That time was just taken. Go back and choose another time.');
  }
  const payment = await pay();
  const { sequence, invoiceNo } = nextInvoice();
  const booking: Booking = {
    ...input,
    id: uid('BK'),
    minutes: settings.callMinutes,
    fee: settings.fee,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
    invoiceNo,
    payment,
  };
  save([...getBookings(), booking]);
  storage.set('invoiceSeq', sequence);

  /* Only the signed-in owner's own details are updated. Booking for another email changes nothing. */
  const session = getSession();
  if (session?.role === 'client' && session.email === booking.client.email && getAccount(session.email)) {
    saveAccount(session.email, { name: booking.client.name });
  }
  return booking;
}

/** Bookings on today's date that are still going ahead. */
export const bookingsToday = () => {
  const date = toYmd(today());
  return getBookings().filter((b) => b.date === date && b.status !== 'cancelled');
};
