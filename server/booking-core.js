// Slots, bookings and invoice numbers. Used by the client, professional and admin routes.
import { Fail } from './http.js';
import { istYmd, addDays, weekday, startOf, finYear, SLOT_TIMES } from './time.js';
import { SETTINGS } from './seed.js';
import { paymentMode } from './payments.js';

export const DAYS_AHEAD = 14;
export const HOLD_MS = 15 * 60000;
const slotId = b => `${b.expertId}|${b.date}|${b.time}`;

export async function getSettings(db) {
  const { _id, ...s } = (await db.collection('settings').findOne({ _id: 'main' })) || {};
  return { ...SETTINGS, ...s, company: { ...SETTINGS.company, ...(s.company || {}) } };
}
/** Bookings are open only if the admin allows them and payments work. */
export const bookingsOpen = s => !!s.bookingsOpen && paymentMode() !== 'none';

/** Is this an open time in the professional's own schedule? */
export function inSchedule(schedule, date, time) {
  const today = istYmd();
  if (!schedule || date <= today || date > addDays(today, DAYS_AHEAD)) return false;
  if ((schedule.off || []).includes(date)) return false;
  if (schedule.repeat === false && schedule.until && date > schedule.until) return false;
  return SLOT_TIMES.includes(time) && ((schedule.week || {})[weekday(date)] || []).includes(time);
}

/** Take a slot. The slot is the record's _id, so MongoDB itself makes a double booking impossible. */
export async function lockSlot(db, slot, bookingId, holdMs) {
  const now = new Date(), { expertId, date, time } = slot;
  try {
    await db.collection('slots').updateOne(
      { _id: slotId(slot), $or: [{ bookingId }, { expiresAt: { $lt: now } }] },
      { $set: { bookingId, expertId, date, time, expiresAt: holdMs ? new Date(+now + holdMs) : null } }, { upsert: true });
    return true;
  } catch (e) { if (e.code === 11000) return false; throw e; }
}
export const freeSlot = (db, slot, bookingId) => db.collection('slots').deleteOne({ _id: slotId(slot), bookingId });

const TAKEN = () => new Fail(409, 'slot_taken', 'That time was just taken. Go back and choose another time.');

/** Check the professional, the schedule and the settings, for a client booking or moving a call. */
export async function checkOpen(db, expertId, date, time) {
  const [expert, schedule, settings] = await Promise.all([
    db.collection('experts').findOne({ _id: expertId }), db.collection('schedules').findOne({ _id: expertId }), getSettings(db)]);
  if (!expert || expert.status !== 'active') throw new Fail(404, 'not_found', 'That expert is not available right now.');
  if (!bookingsOpen(settings)) throw new Fail(409, 'paused', 'New bookings are paused for now. Message us on WhatsApp and we will help.');
  if (!inSchedule(schedule, date, time)) throw TAKEN();
  return { expert, settings };
}

/** Move a confirmed booking: take the new slot first, then change the booking, then free the old slot. */
export async function moveBooking(db, b, date, time, extra = {}) {
  if (b.date === date && b.time === time) throw new Fail(400, 'invalid', 'Choose a different time.');
  const next = { expertId: b.expertId, date, time };
  if (!(await lockSlot(db, next, b._id, null))) throw TAKEN();
  const r = await db.collection('bookings').updateOne({ _id: b._id, status: 'confirmed', date: b.date, time: b.time }, { $set: { date, time, rescheduledAt: new Date().toISOString(), ...extra } });
  if (!r.matchedCount) { await freeSlot(db, next, b._id); throw new Fail(409, 'changed', 'This booking has just changed. Refresh the page and try again.'); }
  await freeSlot(db, b, b._id);
}

export async function cancelBooking(db, b, set) {
  const r = await db.collection('bookings').updateOne({ _id: b._id, status: 'confirmed' }, { $set: { status: 'cancelled', cancelledAt: new Date().toISOString(), ...set } });
  if (!r.matchedCount) throw new Fail(409, 'changed', 'This booking has just changed. Refresh the page and try again.');
  /* Read again: it may have been moved a moment before it was cancelled. */
  await db.collection('slots').deleteMany({ bookingId: b._id });
}

/** Next number in the financial year's sequence. Test bookings have their own, so real numbers stay in order. */
async function ensureInvoice(db, b) {
  if (b.invoiceNo) return b;
  const fy = finYear(Date.parse(b.payment.paidAt)), prefix = b.payment.mode === 'demo' ? 'TEST' : 'CNS';
  const c = await db.collection('counters').findOneAndUpdate({ _id: `invoice:${prefix}/${fy}` }, { $inc: { n: 1 } }, { upsert: true, returnDocument: 'after' });
  await db.collection('bookings').updateOne({ _id: b._id, invoiceNo: { $exists: false } }, { $set: { invoiceNo: `${prefix}/${fy}/${String(c.n).padStart(4, '0')}` } });
  return db.collection('bookings').findOne({ _id: b._id });
}

/**
 * Turn a held booking into a confirmed one after its payment has been verified. Safe to call twice
 * (for example from the browser and from the payment webhook): the second call changes nothing.
 */
export async function finalise(db, b, payment) {
  const col = db.collection('bookings');
  if (b.status === 'pending') {
    const got = await lockSlot(db, b, b._id, null);
    const now = new Date().toISOString();
    const set = got ? { status: 'confirmed', payment, confirmedAt: now }
      : { status: 'cancelled', payment, cancelledAt: now, cancelledBy: 'system', cancelReason: 'The time was taken before the payment went through. Refund due.' };
    const r = await col.updateOne({ _id: b._id, status: 'pending' }, { $set: set, $unset: { purgeAt: '' } });
    b = await col.findOne({ _id: b._id });
    if (r.matchedCount) b = await ensureInvoice(db, b);
  }
  /* Another request is confirming this booking right now: give it a moment to add the invoice number.
     If it never does (it crashed), add the number here. */
  for (let i = 0; i < 10 && b.payment && !b.invoiceNo; i++) { await new Promise(ok => setTimeout(ok, 150)); b = await col.findOne({ _id: b._id }); }
  if (b.payment && !b.invoiceNo) b = await ensureInvoice(db, b);
  if (b.cancelledBy === 'system') throw new Fail(409, 'slot_lost', 'Your payment went through, but this time was taken a moment before. We will refund you in full. Booking ' + b._id + '.');
  return b;
}

/* ---------- What each person may see of a booking ---------- */
const pick = (o, keys) => Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
export const forClient = b => ({ id: b._id, ...pick(b, ['expertId', 'date', 'time', 'minutes', 'fee', 'status', 'question', 'createdAt', 'invoiceNo', 'cancelledAt', 'cancelledBy', 'cancelReason', 'rescheduledAt', 'completedAt']),
  client: pick(b.client, ['name', 'email', 'phone']), payment: b.payment && pick(b.payment, ['paymentId', 'method', 'paidAt']), refund: b.refund && pick(b.refund, ['status', 'at', 'reason']) });
export const forPro = b => ({ id: b._id, ...pick(b, ['expertId', 'date', 'time', 'minutes', 'status', 'question', 'completedAt']), client: pick(b.client, ['name', 'phone']) });
export const forAdmin = ({ _id, keyHash, purgeAt, clientId, ...b }) => ({ id: _id, ...b });
export const hasStarted = b => startOf(b) <= Date.now();
