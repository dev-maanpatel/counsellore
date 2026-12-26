// Sessions, rate limits, one-time codes and the activity log.
import { Fail, parseCookies, setCookie, ipOf } from './http.js';
import { hmac, sha, token, refId, sixDigits, same } from './security.js';
import { sendCode, checkMessaging } from './messaging.js';

const DAY = 86400000;

/* ---------- Rate limits (counted in the database, so they hold across server instances) ---------- */
export async function limit(ctx, name, who, max, minutes, message) {
  const win = minutes * 60000, slot = Math.floor(Date.now() / win), _id = `${name}:${hmac('rate', who).slice(0, 32)}:${slot}`;
  const bump = () => ctx.db.collection('rates').findOneAndUpdate({ _id }, { $inc: { n: 1 }, $setOnInsert: { expiresAt: new Date((slot + 1) * win) } }, { upsert: true, returnDocument: 'after' });
  const r = await bump().catch(e => { if (e.code === 11000) return bump(); throw e; });
  if (r.n > max) throw new Fail(429, 'slow_down', message || 'Too many tries. Wait a little and try again.');
}
export const limitIp = (ctx, name, max, minutes, message) => limit(ctx, name + ':ip', ipOf(ctx.req), max, minutes, message);

/* ---------- Sessions: a random token in an HttpOnly cookie; only its hash is stored ---------- */
const KINDS = { user: { cookie: 'cl_sid', hint: 'cl_s' }, admin: { cookie: 'cl_admin', hint: 'cl_a' } };

/** subject: "client:<cid>", "pro:<expertId>" or "admin:<email>" */
export async function startSession(ctx, kind, subject, { remember = true } = {}) {
  await endSession(ctx, kind);
  const t = token(), ms = kind === 'admin' ? DAY / 2 : remember ? 30 * DAY : DAY;
  await ctx.db.collection('sessions').insertOne({ _id: sha(t), kind, subject, createdAt: new Date(), expiresAt: new Date(Date.now() + ms) });
  const maxAge = kind === 'admin' || remember ? ms / 1000 : undefined;
  setCookie(ctx, KINDS[kind].cookie, t, { maxAge });
  setCookie(ctx, KINDS[kind].hint, '1', { maxAge, readable: true });
}
export async function endSession(ctx, kind) {
  const t = parseCookies(ctx.req)[KINDS[kind].cookie];
  if (t) await ctx.db.collection('sessions').deleteOne({ _id: sha(t) });
}
export function clearCookies(ctx, kind) {
  setCookie(ctx, KINDS[kind].cookie, '', { maxAge: 0 });
  setCookie(ctx, KINDS[kind].hint, '', { maxAge: 0, readable: true });
}
export const endAllSessions = (db, subject) => db.collection('sessions').deleteMany({ subject });

async function subjectOf(ctx, kind) {
  const t = parseCookies(ctx.req)[KINDS[kind].cookie];
  if (!t) return null;
  const s = await ctx.db.collection('sessions').findOne({ _id: sha(t), kind, expiresAt: { $gt: new Date() } });
  return s ? s.subject : null;
}
/** The signed-in client or professional, checked against the database on every request, or null. */
export async function currentUser(ctx) {
  const sub = await subjectOf(ctx, 'user');
  if (!sub) return null;
  const [role, id] = [sub.slice(0, sub.indexOf(':')), sub.slice(sub.indexOf(':') + 1)];
  if (role === 'client') {
    const c = await ctx.db.collection('clients').findOne({ cid: id });
    return c && !(await blocked(ctx.db, c._id)) ? { role, client: c } : null;
  }
  const [pro, expert] = await Promise.all([ctx.db.collection('pros').findOne({ expertId: id }), ctx.db.collection('experts').findOne({ _id: id })]);
  return pro && expert && expert.status === 'active' ? { role, pro, expert } : null;
}
export async function requireUser(ctx, role) {
  const u = await currentUser(ctx);
  if (!u || u.role !== role) throw new Fail(401, 'signed_out', 'Your session has ended. Sign in again.');
  return u;
}
export async function currentAdmin(ctx) {
  const sub = await subjectOf(ctx, 'admin');
  return sub ? ctx.db.collection('admins').findOne({ _id: sub.slice(6) }) : null;
}
export async function requireAdmin(ctx) {
  const a = await currentAdmin(ctx);
  if (!a) throw new Fail(401, 'signed_out', 'Your admin session has ended. Sign in again.');
  return a;
}
export const blocked = async (db, email) => !!(await db.collection('blocks').findOne({ _id: email }));

/* ---------- One-time codes: 6 digits, 10 minutes, 5 tries, used once ---------- */
const HIDDEN_MS = 1500;
export async function startOtp(ctx, { purpose, phone, payload = {}, to, hidden }) {
  checkMessaging();
  await limitIp(ctx, 'otp', 20, 60, 'Too many codes requested. Try again in an hour.');
  const ref = refId('OTP', 20), code = sixDigits();
  const began = Date.now();
  if (phone) {
    await limit(ctx, 'otp', phone, 5, 60, 'Too many codes sent to this number. Try again in an hour.');
    await ctx.db.collection('otps').insertOne({ _id: ref, purpose, phone, codeHash: hmac('otp', ref + code), tries: 0, payload, createdAt: new Date(), expiresAt: new Date(Date.now() + 600000) });
    try { await sendCode(phone, code); }
    catch (e) {
      await ctx.db.collection('otps').deleteOne({ _id: ref });
      if (!hidden) throw e; /* otherwise the error would show that the account exists; it is in the server log */
    }
  }
  /* Forgot password: take about as long whether or not a message was sent. */
  if (hidden) await new Promise(ok => setTimeout(ok, Math.max(0, HIDDEN_MS - (Date.now() - began))));
  return { ref, to: to || phone };
}
export async function useOtp(ctx, purpose, ref, code) {
  await limitIp(ctx, 'otp-check', 60, 60);
  const otps = ctx.db.collection('otps');
  const r = typeof ref === 'string' ? ref : '', c = typeof code === 'string' ? code : '';
  const o = await otps.findOneAndUpdate({ _id: r, purpose, tries: { $lt: 5 }, expiresAt: { $gt: new Date() } }, { $inc: { tries: 1 } }, { returnDocument: 'after' });
  if (!o) {
    const locked = await otps.findOne({ _id: r, purpose, tries: { $gte: 5 } });
    throw locked ? new Fail(400, 'locked', 'Too many wrong tries. Send a new code.') : new Fail(400, 'expired', 'This code is not right, or has expired. Send a new one.');
  }
  if (!same(o.codeHash, hmac('otp', r + c))) {
    const left = 5 - o.tries;
    if (!left) throw new Fail(400, 'locked', 'Too many wrong tries. Send a new code.');
    throw new Fail(400, 'wrong', `That code is not right. ${left} ${left === 1 ? 'try' : 'tries'} left.`);
  }
  if ((await otps.deleteOne({ _id: r })).deletedCount !== 1) throw new Fail(400, 'expired', 'This code was already used. Send a new one.');
  return o;
}

/* ---------- Activity log ---------- */
export const audit = (ctx, by, action, detail = '') => ctx.db.collection('audit').insertOne({ at: new Date().toISOString(), by, action, detail });
