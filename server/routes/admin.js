// Every route here calls requireAdmin first (see `admin()` below) and writes to the activity log.
import { Fail, siteUrl } from '../http.js';
import * as v from '../validate.js';
import { requireAdmin, endAllSessions, audit } from '../guard.js';
import { token, sha, refId } from '../security.js';
import { refund } from '../payments.js';
import { getSettings, moveBooking, cancelBooking, hasStarted } from '../booking-core.js';
import { startOf, SLOT_TIMES } from '../time.js';
import { savePicture, dropPicture, isPicture, readDocument } from '../media.js';
import { adminView } from '../views.js';

const now = () => new Date().toISOString();
const reason = b => v.text(b.reason, 'a reason', { max: 500, lines: true });
const money = n => '₹' + Number(n).toLocaleString('en-IN');
const admin = fn => async ctx => { ctx.admin = await requireAdmin(ctx); ctx.log = (a, d) => audit(ctx, ctx.admin._id, a, d); return (await fn(ctx, ctx.db, ctx.body)) || { ok: true }; };
const find = async (db, col, id, name) => { const x = await db.collection(col).findOne({ _id: v.id(id, name) }); if (!x) throw new Fail(404, 'not_found', `That ${name} no longer exists.`); return x; };
const booking = (ctx, db) => find(db, 'bookings', ctx.params.id, 'booking');

/** A link that lets one person choose their password, once, within 7 days. Only its hash is stored. The token is after #, so it never reaches server logs. */
async function setupLink(ctx, kind, subject) {
  const t = token();
  await ctx.db.collection('tickets').deleteMany({ kind, subject });
  await ctx.db.collection('tickets').insertOne({ _id: sha(t), kind, subject, expiresAt: new Date(Date.now() + 7 * 86400000) });
  return siteUrl(ctx.req) + '/login.html#setup=' + t;
}

/**
 * Refund once. The booking is claimed first, so two clicks cannot refund twice. If the provider
 * refuses, the claim is removed; the error reaches the admin and nothing is marked refunded.
 */
async function doRefund(ctx, b, why) {
  const col = ctx.db.collection('bookings');
  if (!b.payment) throw new Fail(400, 'invalid', 'This booking was not paid.');
  const r = await col.updateOne({ _id: b._id, refund: { $exists: false } }, { $set: { refund: { status: 'processing', at: now(), by: ctx.admin._id, reason: why } } });
  if (!r.matchedCount) throw new Fail(409, 'changed', 'This booking has already been refunded, or a refund is in progress.');
  let done;
  try { done = await refund(b); }
  catch (e) { await col.updateOne({ _id: b._id }, { $unset: { refund: '' } }); throw e; }
  await col.updateOne({ _id: b._id }, { $set: { 'refund.status': 'refunded', 'refund.refundId': done.refundId, 'refund.at': now() } });
}

function postFields(b, base) {
  const f = { t: v.text(b.t, 'the title', { min: 10, max: 120 }), x: v.text(b.x, 'the summary', { max: 220 }), cat: v.oneOf(b.cat, ['Income Tax', 'GST', 'Company Law', 'Legal', 'Business', 'Finance'], 'a category'),
    by: v.text(b.by, 'the author', { max: 100 }), role: v.oneOf(b.role, ['ca', 'cs', 'lawyer'], 'who readers book'), iso: v.ymd(b.iso, 'a publish date'),
    body: v.text(b.body, 'the article', { min: base ? 0 : 200, max: 100000, lines: true }), min: Math.min(99, Math.max(1, Math.round(Number(b.min)) || 1)), updatedAt: now() };
  return f;
}
async function cover(db, sent, old) {
  if (!sent) return '';
  if (isPicture(sent)) return sent === old ? old : '';
  return savePicture(db, sent, 700 * 1024);
}
const slugOf = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

const routes = {
  'GET /admin/data': (ctx, db) => adminView(db, ctx.admin),

  /* ---------- Bookings ---------- */
  'POST /admin/bookings/:id/note': async (ctx, db, b) => {
    const x = await booking(ctx, db);
    await db.collection('bookings').updateOne({ _id: x._id }, { $push: { adminNotes: { text: v.text(b.text, 'the note', { max: 1000, lines: true }), by: ctx.admin._id, at: now() } } });
    await ctx.log('Added a note to booking', x._id);
  },
  'POST /admin/bookings/:id/complete': async (ctx, db) => {
    const x = await booking(ctx, db);
    const r = await db.collection('bookings').updateOne({ _id: x._id, status: 'confirmed' }, { $set: { status: 'completed', completedAt: now() } });
    if (!r.matchedCount) throw new Fail(409, 'changed', 'This booking can no longer be completed.');
    await ctx.log('Marked booking completed', x._id + ', ' + x.client.name);
  },
  'POST /admin/bookings/:id/move': async (ctx, db, b) => {
    const x = await booking(ctx, db), date = v.ymd(b.date), time = v.oneOf(b.time, SLOT_TIMES, 'a time');
    if (startOf({ date, time }) <= Date.now()) throw new Fail(400, 'invalid', 'Choose a time in the future.');
    await moveBooking(db, x, date, time);
    await ctx.log('Moved booking', `${x._id} to ${date} ${time}`);
  },
  'POST /admin/bookings/:id/cancel': async (ctx, db, b) => {
    const x = await booking(ctx, db), why = reason(b), back = b.refund === true && !!x.payment;
    if (x.status !== 'confirmed' || hasStarted(x)) throw new Fail(409, 'changed', 'Only upcoming calls can be cancelled.');
    if (back) await doRefund(ctx, x, 'Cancelled by Counsellore: ' + why);
    await cancelBooking(db, x, { cancelledBy: 'admin', cancelReason: why });
    await ctx.log('Cancelled booking' + (back ? ' and refunded' : ''), `${x._id}, ${x.client.name}: ${why}`);
  },
  'POST /admin/bookings/:id/refund': async (ctx, db, b) => {
    const x = await booking(ctx, db), why = reason(b);
    await doRefund(ctx, x, why);
    await ctx.log('Refunded booking', `${x._id}, ${money(x.fee)}: ${why}`);
  },

  /* ---------- Applications and professionals ---------- */
  'POST /admin/applications/:id/approve': async (ctx, db) => {
    const a = await find(db, 'applications', ctx.params.id, 'application');
    if (a.status !== 'pending') throw new Fail(409, 'changed', 'This application was already decided.');
    if (await db.collection('pros').findOne({ _id: a.email })) throw new Fail(409, 'exists', 'A professional already signs in with this email.');
    let expertId = 'pro-' + (slugOf(a.name).slice(0, 40) || 'expert');
    if (await db.collection('experts').findOne({ _id: expertId })) expertId += '-' + a._id.slice(-4).toLowerCase();
    const r = await db.collection('applications').updateOne({ _id: a._id, status: 'pending' }, { $set: { status: 'approved', expertId, decidedAt: now(), decidedBy: ctx.admin._id }, $unset: { pw: '' } });
    if (!r.matchedCount) throw new Fail(409, 'changed', 'This application was already decided.');
    try {
      await db.collection('experts').insertOne({ _id: expertId, n: a.name, r: a.profession, t: a.specialisations, subs: a.subs || {}, bio: a.bio, languages: a.languages, years: a.years, photo: '', status: 'active', joined: now() });
      await db.collection('pros').insertOne({ _id: a.email, expertId, phone: a.phone, pw: a.pw, createdAt: now() });
    } catch (e) { /* put it back so it can be tried again */
      await db.collection('experts').deleteOne({ _id: expertId });
      await db.collection('applications').updateOne({ _id: a._id }, { $set: { status: 'pending', pw: a.pw }, $unset: { expertId: '', decidedAt: '', decidedBy: '' } });
      throw e;
    }
    await ctx.log('Approved professional', `${a.name} (${a.profession}, ${a.membership})`);
    return { expertId };
  },
  'POST /admin/applications/:id/reject': async (ctx, db, b) => {
    const a = await find(db, 'applications', ctx.params.id, 'application'), why = reason(b);
    const r = await db.collection('applications').updateOne({ _id: a._id, status: 'pending' }, { $set: { status: 'rejected', reason: why, decidedAt: now(), decidedBy: ctx.admin._id }, $unset: { pw: '' } });
    if (!r.matchedCount) throw new Fail(409, 'changed', 'This application was already decided.');
    await ctx.log('Rejected application', `${a.name}: ${why}`);
  },
  'GET /admin/files/:id': async (ctx, db) => {
    const f = await readDocument(db, v.id(ctx.params.id, 'document'));
    await ctx.log('Opened a document', f.name);
    return { bytes: f.bytes, type: f.type, name: f.name };
  },
  'POST /admin/experts/:id/suspend': async (ctx, db, b) => {
    const e = await find(db, 'experts', ctx.params.id, 'professional'), why = reason(b);
    await db.collection('experts').updateOne({ _id: e._id }, { $set: { status: 'suspended', suspended: { reason: why, at: now(), by: ctx.admin._id } } });
    await endAllSessions(db, 'pro:' + e._id);
    await ctx.log('Suspended professional', `${e.n}: ${why}`);
  },
  'POST /admin/experts/:id/restore': async (ctx, db) => {
    const e = await find(db, 'experts', ctx.params.id, 'professional');
    await db.collection('experts').updateOne({ _id: e._id }, { $set: { status: 'active' }, $unset: { suspended: '' } });
    await ctx.log('Reactivated professional', e.n);
  },
  /** Set the display photo for a professional. Empty removes it. */
  'PUT /admin/experts/:id/photo': async (ctx, db, b) => {
    const e = await find(db, 'experts', ctx.params.id, 'professional'), photo = b.photo ? await savePicture(db, b.photo, 150 * 1024) : '';
    const old = await db.collection('experts').findOneAndUpdate({ _id: e._id }, { $set: { photo } });
    await dropPicture(db, old?.photo);
    await ctx.log(photo ? 'Changed a photo' : 'Removed a photo', e.n);
    return { photo };
  },
  /** Give a listed professional their sign-in: set their email and number, and make a link for the password. */
  'POST /admin/experts/:id/access': async (ctx, db, b) => {
    const e = await find(db, 'experts', ctx.params.id, 'professional'), email = v.email(b.email), phone = v.phone(b.phone), pros = db.collection('pros');
    const other = await pros.findOne({ _id: email });
    if (other && other.expertId !== e._id) throw new Fail(409, 'exists', 'Another professional already signs in with this email.');
    const cur = await pros.findOne({ expertId: e._id });
    if (cur && cur._id === email) await pros.updateOne({ _id: email }, { $set: { phone } });
    else {
      if (cur) { await pros.deleteOne({ _id: cur._id }); await endAllSessions(db, 'pro:' + e._id); }
      await pros.insertOne({ _id: email, expertId: e._id, phone, createdAt: now() });
      if (cur) await db.collection('tickets').deleteMany({ kind: 'setup-pro', subject: cur._id });
    }
    await ctx.log('Created a sign-in link', `${e.n}, ${email}`);
    return { link: await setupLink(ctx, 'setup-pro', email) };
  },

  /* ---------- Clients ---------- */
  'POST /admin/clients/block': async (ctx, db, b) => {
    const email = v.email(b.email), why = reason(b);
    await db.collection('blocks').updateOne({ _id: email }, { $set: { reason: why, at: now(), by: ctx.admin._id } }, { upsert: true });
    const c = await db.collection('clients').findOne({ _id: email }); if (c) await endAllSessions(db, 'client:' + c.cid);
    await ctx.log('Blocked client', `${email}: ${why}`);
  },
  'POST /admin/clients/unblock': async (ctx, db, b) => { const email = v.email(b.email); await db.collection('blocks').deleteOne({ _id: email }); await ctx.log('Unblocked client', email); },
  'POST /admin/clients/delete': async (ctx, db, b) => {
    const c = await db.collection('clients').findOneAndDelete({ _id: v.email(b.email) });
    if (!c) throw new Fail(404, 'not_found', 'That account no longer exists.');
    await endAllSessions(db, 'client:' + c.cid);
    await ctx.log('Deleted client account', c._id);
  },

  /* ---------- Insights ---------- */
  'POST /admin/posts': async (ctx, db, b) => {
    const f = postFields(b), status = b.draft === true ? 'draft' : 'published';
    f.cover = await cover(db, b.cover, '');
    const _id = refId('P'), slug = slugOf(f.t) || 'post';
    await db.collection('posts').insertOne({ _id, slug, ...f, status, createdAt: now(), createdBy: ctx.admin._id });
    await ctx.log(status === 'draft' ? 'Saved draft' : 'Published post', f.t);
    return { id: _id };
  },
  'PUT /admin/posts/:id': async (ctx, db, b) => {
    const p = await find(db, 'posts', ctx.params.id, 'post'), f = postFields(b), status = b.draft === true ? 'draft' : 'published';
    f.cover = await cover(db, b.cover, p.cover);
    await db.collection('posts').updateOne({ _id: p._id }, { $set: { ...f, status, updatedBy: ctx.admin._id } });
    if (p.cover !== f.cover) await dropPicture(db, p.cover);
    await ctx.log(status === 'draft' ? 'Saved draft' : p.status === 'published' ? 'Updated post' : 'Published post', f.t);
  },
  'POST /admin/posts/:id/hide': async (ctx, db) => {
    const p = await find(db, 'posts', ctx.params.id, 'post');
    await db.collection('posts').updateOne({ _id: p._id }, { $set: { status: 'unpublished', updatedAt: now() } });
    await ctx.log('Hid post', p.t);
  },
  'DELETE /admin/posts/:id': async (ctx, db) => {
    const p = await find(db, 'posts', ctx.params.id, 'post');
    await db.collection('posts').deleteOne({ _id: p._id }); await dropPicture(db, p.cover);
    await ctx.log('Deleted post', p.t);
  },
  /* The 19 original guides are pages in website/articles; only the admin's changes to them are stored. */
  'PUT /admin/guides/:id': async (ctx, db, b) => {
    const _id = v.id(ctx.params.id, 'guide'), old = await db.collection('guides').findOne({ _id }), f = postFields(b, true);
    f.cover = await cover(db, b.cover, old?.cover);
    if (!f.cover) delete f.cover;
    if (!f.body) { delete f.body; delete f.min; }
    await db.collection('guides').replaceOne({ _id }, { ...f, status: 'published', updatedBy: ctx.admin._id }, { upsert: true });
    if (old && old.cover !== f.cover) await dropPicture(db, old.cover);
    await ctx.log('Edited guide', f.t);
  },
  'POST /admin/guides/:id/hide': async (ctx, db) => {
    const _id = v.id(ctx.params.id, 'guide');
    await db.collection('guides').updateOne({ _id }, { $set: { status: 'unpublished', updatedAt: now() } }, { upsert: true });
    await ctx.log('Hid post', _id);
  },
  'DELETE /admin/guides/:id': async (ctx, db) => {
    const g = await db.collection('guides').findOneAndDelete({ _id: v.id(ctx.params.id, 'guide') });
    if (g) await dropPicture(db, g.cover);
    await ctx.log('Reset guide to original', ctx.params.id);
  },

  /* ---------- Services ---------- */
  'PUT /admin/services/:id': async (ctx, db, b) => {
    const _id = v.id(ctx.params.id, 'service');
    if (Object.keys(b).length === 1 && typeof b.hidden === 'boolean') await db.collection('services').updateOne({ _id }, { $set: { hidden: b.hidden } }, { upsert: true });
    else await db.collection('services').replaceOne({ _id }, { n: v.text(b.n, 'the name', { max: 80 }), x: v.text(b.x, 'the description', { max: 240 }), time: v.text(b.time, 'the timeline', { max: 60 }), popular: b.popular === true, hidden: b.hidden === true }, { upsert: true });
    await ctx.log('Edited service', _id + (b.hidden === true ? ' (hidden)' : ''));
  },
  'DELETE /admin/services/:id': async (ctx, db) => { const _id = v.id(ctx.params.id, 'service'); await db.collection('services').deleteOne({ _id }); await ctx.log('Restored service', _id); },

  /* ---------- Inbox ---------- */
  'POST /admin/messages/:id/status': async (ctx, db, b) => {
    const m = await find(db, 'messages', ctx.params.id, 'message'), status = v.oneOf(b.status, ['new', 'replied', 'archived'], 'a status');
    await db.collection('messages').updateOne({ _id: m._id }, { $set: { status } });
    await ctx.log('Marked message ' + status, m._id);
  },
  'POST /admin/waitlist/remove': async (ctx, db, b) => { await db.collection('waitlist').deleteOne({ _id: v.text(b.id, 'the entry', { max: 120 }) }); await ctx.log('Removed waitlist entry'); },
  'POST /admin/subscribers/remove': async (ctx, db, b) => { const e = v.email(b.email); await db.collection('subscribers').deleteOne({ _id: e }); await ctx.log('Removed subscriber', e); },

  /* ---------- Settings and admins ---------- */
  'PUT /admin/settings': async (ctx, db, b) => {
    const old = await getSettings(db), c = b.company || {}, fee = Number(b.fee);
    if (!Number.isInteger(fee) || fee < 1 || fee > 100000) throw new Fail(400, 'invalid', 'Enter a fee between ₹1 and ₹1,00,000.');
    const wa = v.text(b.waNumber, 'the WhatsApp number', { max: 20 }).replace(/\D/g, '');
    if (wa.length < 11 || wa.length > 15) throw new Fail(400, 'invalid', 'Enter the WhatsApp number with its country code, for example 916354829011.');
    const next = { fee, callMinutes: v.oneOf(Number(b.callMinutes), [15, 20, 30, 45, 60], 'a call length'), bookingsOpen: b.bookingsOpen === true, announcement: v.text(b.announcement, 'the announcement', { min: 0, max: 140 }), waNumber: wa,
      waDisplay: v.text(b.waDisplay, 'the number as shown', { max: 30 }), supportEmail: v.email(b.supportEmail), supportPhone: v.text(b.supportPhone, 'the support phone', { max: 30 }),
      company: { name: v.text(c.name, 'the name on invoices', { max: 120 }), address: v.text(c.address, 'the registered address', { max: 300, lines: true }), gstin: v.gstin(c.gstin), hsn: v.text(c.hsn, 'the HSN code', { max: 8 }) } };
    await db.collection('settings').updateOne({ _id: 'main' }, { $set: next }, { upsert: true });
    const changed = Object.keys(next).filter(k => JSON.stringify(next[k]) !== JSON.stringify(old[k])).map(k => (k === 'fee' ? `fee ${money(old.fee)} to ${money(fee)}` : k === 'bookingsOpen' ? (next[k] ? 'bookings opened' : 'bookings paused') : k));
    await ctx.log('Changed settings', changed.join(', ') || 'no changes');
  },
  'POST /admin/admins': async (ctx, db, b) => {
    const email = v.email(b.email), name = v.text(b.name, 'their name', { max: 80 }), a = await db.collection('admins').findOne({ _id: email });
    if (a && a.pw) throw new Fail(409, 'exists', 'That email is already an admin.');
    if (!a) await db.collection('admins').insertOne({ _id: email, name, createdAt: now(), totpLast: null });
    await ctx.log('Added admin', email);
    return { link: await setupLink(ctx, 'setup-admin', email) };
  },
  'POST /admin/admins/remove': async (ctx, db, b) => {
    const email = v.email(b.email);
    if (email === ctx.admin._id) throw new Fail(400, 'invalid', 'You cannot remove yourself.');
    await db.collection('admins').deleteOne({ _id: email });
    await db.collection('tickets').deleteMany({ subject: email, kind: { $in: ['setup-admin', 'admin-2fa'] } }); await endAllSessions(db, 'admin:' + email);
    await ctx.log('Removed admin', email);
  },
  'POST /admin/log': async (ctx, db, b) => { await ctx.log(v.oneOf(b.action, ['Exported appointments', 'Exported clients', 'Exported payments', 'Exported subscribers', 'Downloaded a backup'], 'an action'), v.text(b.detail, 'the detail', { min: 0, max: 100 })); }
};

export default Object.fromEntries(Object.entries(routes).map(([k, fn]) => [k, admin(fn)]));
