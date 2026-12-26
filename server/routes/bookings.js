import { Fail } from '../http.js';
import * as v from '../validate.js';
import { limitIp, currentUser, requireUser, blocked } from '../guard.js';
import { createOrder, verify } from '../payments.js';
import { token, refId, sha, same } from '../security.js';
import { checkOpen, lockSlot, freeSlot, moveBooking, cancelBooking, finalise, forClient, hasStarted, HOLD_MS } from '../booking-core.js';
import { savePicture, dropPicture, isPicture } from '../media.js';
import { SLOT_TIMES, istYmd } from '../time.js';

const own = async (ctx, client) => {
  const b = await ctx.db.collection('bookings').findOne({ _id: v.id(ctx.params.id, 'booking'), clientId: client.cid, status: { $ne: 'pending' } });
  if (!b) throw new Fail(404, 'not_found', 'That booking could not be found.');
  if (b.status !== 'confirmed') throw new Fail(409, 'changed', 'This booking can no longer be changed.');
  if (hasStarted(b)) throw new Fail(409, 'changed', 'This call has already started, so it cannot be changed.');
  return b;
};
/** A booking still being paid for. Only the browser that started it has its key. */
const held = async ctx => {
  const b = await ctx.db.collection('bookings').findOne({ _id: v.id(ctx.params.id, 'booking') });
  if (!b || !b.keyHash || !same(b.keyHash, sha(String(ctx.body.key || '')))) throw new Fail(404, 'not_found', 'That booking has expired. Start again.');
  return b;
};

export default {
  /* 1. Hold the slot for 15 minutes and get the payment details. */
  'POST /bookings': async ctx => {
    const b = ctx.body, db = ctx.db, user = await currentUser(ctx);
    const slot = { expertId: v.id(b.expertId, 'expert'), date: v.ymd(b.date), time: v.oneOf(b.time, SLOT_TIMES, 'a time') };
    const email = v.email(b.email), name = v.text(b.name, 'your name', { max: 100 }), phone = v.phone(b.phone), question = v.text(b.question, 'your question', { min: 20, max: 2000, lines: true });
    if (user && user.role === 'pro') throw new Fail(403, 'forbidden', 'You are signed in as a professional. Sign out, then book as a client.');
    await limitIp(ctx, 'book', 20, 60, 'Too many bookings started. Try again in an hour, or message us on WhatsApp.');
    const client = user ? user.client : await db.collection('clients').findOne({ _id: email });
    if (!client) throw new Fail(409, 'verify_first', 'Verify your number first.');
    if (user && client._id !== email) throw new Fail(400, 'invalid', 'Use the email on your account.');
    if (await blocked(db, client._id)) throw new Fail(403, 'blocked', 'This account has been suspended. Write to us for help.');
    const { settings } = await checkOpen(db, slot.expertId, slot.date, slot.time);
    if (Number(b.fee) !== settings.fee) throw new Fail(409, 'fee_changed', `The fee is now ₹${settings.fee}. Refresh the page and try again.`);

    const _id = refId('BK'), key = token(18);
    if (!(await lockSlot(db, slot, _id, HOLD_MS))) throw new Fail(409, 'slot_taken', 'That time was just taken. Go back and choose another time.');
    const doc = { _id, ...slot, clientId: client.cid, minutes: settings.callMinutes, fee: settings.fee, status: 'pending', question, client: { name, email, phone }, createdAt: new Date().toISOString(), keyHash: sha(key), purgeAt: new Date(Date.now() + 3 * 86400000) };
    try {
      const order = await createOrder(doc);
      if (order.orderId) doc.orderId = order.orderId;
      await db.collection('bookings').insertOne(doc);
      return { id: _id, key, payment: order };
    } catch (e) { await freeSlot(db, slot, _id); throw e; }
  },
  /* 2. After paying: check the payment, then confirm. */
  'POST /bookings/:id/confirm': async ctx => {
    const b = await held(ctx);
    const done = await finalise(ctx.db, b, await verify(b, ctx.body.payment));
    return { booking: forClient(done) };
  },
  /* The visitor closed the payment window: give the slot back. */
  'POST /bookings/:id/release': async ctx => {
    const b = await held(ctx);
    if (b.status === 'pending') await freeSlot(ctx.db, b, b._id);
    return { ok: true };
  },

  'POST /bookings/:id/move': async ctx => {
    const { client } = await requireUser(ctx, 'client'), b = await own(ctx, client);
    const date = v.ymd(ctx.body.date), time = v.oneOf(ctx.body.time, SLOT_TIMES, 'a time');
    await checkOpen(ctx.db, b.expertId, date, time);
    await moveBooking(ctx.db, b, date, time);
    return { booking: forClient(await ctx.db.collection('bookings').findOne({ _id: b._id })) };
  },
  'POST /bookings/:id/cancel': async ctx => {
    const { client } = await requireUser(ctx, 'client'), b = await own(ctx, client);
    await cancelBooking(ctx.db, b, { cancelledBy: 'client' });
    return { booking: forClient(await ctx.db.collection('bookings').findOne({ _id: b._id })) };
  },

  /* ---------- Professionals ---------- */
  'PUT /pro/schedule': async ctx => {
    const { expert } = await requireUser(ctx, 'pro'), b = ctx.body, week = {}, today = istYmd();
    for (let d = 0; d < 7; d++) { const l = b.week && Array.isArray(b.week[d]) ? b.week[d] : []; week[d] = SLOT_TIMES.filter(t => l.includes(t)); }
    const off = [...new Set((Array.isArray(b.off) ? b.off.slice(0, 400) : []).map(x => v.ymd(x)))].filter(x => x >= today).sort();
    const repeat = b.repeat !== false, doc = { week, off, repeat, updatedAt: new Date().toISOString() };
    if (!repeat) doc.until = v.ymd(b.until);
    await ctx.db.collection('schedules').replaceOne({ _id: expert._id }, doc, { upsert: true });
    return { schedule: doc };
  },
  'PUT /pro/profile': async ctx => {
    const { expert } = await requireUser(ctx, 'pro'), b = ctx.body, sp = v.specialisations(b.specs, b.subs);
    const set = { bio: v.text(b.bio, 'your bio', { min: 0, max: 1200, lines: true }), languages: v.text(b.languages, 'your languages', { min: 0, max: 120 }), years: v.oneOf(b.years, ['0–2', '3–5', '6–10', '10+'], 'your years in practice'), t: sp.majors, subs: sp.subs };
    if (b.photo === undefined) { /* the photo is saved on its own, below */ }
    else if (!b.photo) set.photo = '';
    else if (b.photo !== expert.photo) set.photo = isPicture(b.photo) ? expert.photo : await savePicture(ctx.db, b.photo, 150 * 1024);
    await ctx.db.collection('experts').updateOne({ _id: expert._id }, { $set: set });
    if (set.photo !== undefined && set.photo !== expert.photo) await dropPicture(ctx.db, expert.photo);
    return { profile: { ...set, photo: set.photo ?? expert.photo } };
  },
  /** The display photo saves on its own, so it does not wait for a finished bio. Empty removes it. */
  'PUT /pro/photo': async ctx => {
    const { expert } = await requireUser(ctx, 'pro'), photo = ctx.body.photo ? await savePicture(ctx.db, ctx.body.photo, 150 * 1024) : '';
    const old = await ctx.db.collection('experts').findOneAndUpdate({ _id: expert._id }, { $set: { photo } });
    await dropPicture(ctx.db, old?.photo);
    return { photo };
  },
  'POST /pro/bookings/:id/complete': async ctx => {
    const { expert } = await requireUser(ctx, 'pro');
    const b = await ctx.db.collection('bookings').findOne({ _id: v.id(ctx.params.id, 'booking'), expertId: expert._id, status: 'confirmed' });
    if (!b) throw new Fail(404, 'not_found', 'That booking could not be found.');
    if (!hasStarted(b)) throw new Fail(409, 'too_early', 'You can mark a call completed once its start time has passed.');
    await ctx.db.collection('bookings').updateOne({ _id: b._id, status: 'confirmed' }, { $set: { status: 'completed', completedAt: new Date().toISOString() } });
    return { ok: true };
  }
};
