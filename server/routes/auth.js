import QRCode from 'qrcode';
import { Binary } from 'mongodb';
import { Fail } from '../http.js';
import * as v from '../validate.js';
import { limit, limitIp, startSession, endSession, clearCookies, endAllSessions, requireUser, startOtp, useOtp, blocked, audit } from '../guard.js';
import { hashPassword, checkPassword, token, sha, hmac, same, sixDigits, seal, open, newTotpSecret, checkTotp } from '../security.js';
import { mailReady, sendAdminCode } from '../mail.js';

const now = () => new Date().toISOString();
const WRONG = () => new Fail(400, 'wrong', 'The email or password is not right. Use Forgot password to set a new one.');
const SUSPENDED = () => new Fail(403, 'blocked', 'This account has been suspended. Write to us for help.');

/** Create a client account whose number has just been verified, and sign it in. */
async function createClient(ctx, { name, email, phone, pw }) {
  const doc = { cid: token(12), name, phone, pw, createdAt: now(), verifiedAt: now(), lastSignIn: now(), prefs: {} };
  try { await ctx.db.collection('clients').insertOne({ _id: email, ...doc }); }
  catch (e) { if (e.code === 11000) throw new Fail(409, 'exists', `There is already an account for ${email}. Sign in instead.`); throw e; }
  await startSession(ctx, 'user', 'client:' + doc.cid);
  return { session: { role: 'client', name, email, phone } };
}

export default {
  /* ---------- Clients: create an account. The password is set now, or with the code (booking window). ---------- */
  'POST /auth/register': async ctx => {
    const b = ctx.body, payload = { name: v.text(b.name, 'your name', { max: 100 }), email: v.email(b.email) }, phone = v.phone(b.phone);
    if (b.password !== undefined) payload.pw = await (async () => { v.password(b.password); await limitIp(ctx, 'register', 20, 60); return hashPassword(b.password); })();
    if (await blocked(ctx.db, payload.email)) throw SUSPENDED();
    if (await ctx.db.collection('clients').findOne({ _id: payload.email })) throw new Fail(409, 'exists', `There is already an account for ${payload.email}. Sign in instead.`);
    return startOtp(ctx, { purpose: 'register', phone, payload });
  },
  'POST /auth/register/verify': async ctx => {
    const typed = ctx.body.password === undefined ? '' : v.password(ctx.body.password);
    const o = await useOtp(ctx, 'register', ctx.body.ref, ctx.body.code);
    const pw = o.payload.pw || (typed && await hashPassword(typed));
    if (!pw) throw new Fail(400, 'invalid', 'Choose a password.');
    return createClient(ctx, { name: o.payload.name, email: o.payload.email, phone: o.phone, pw });
  },

  /* ---------- Clients and professionals: sign in ---------- */
  'POST /auth/login': async ctx => {
    const b = ctx.body, email = v.email(b.email), role = b.role === 'pro' ? 'pro' : 'client';
    if (typeof b.password !== 'string' || !b.password || b.password.length > 200) throw WRONG();
    await limitIp(ctx, 'login', 40, 15); await limit(ctx, 'login', role + email, 8, 15, 'Too many tries for this account. Wait 15 minutes, or use Forgot password.');
    const col = ctx.db.collection(role === 'pro' ? 'pros' : 'clients'), acc = await col.findOne({ _id: email });
    if (!(await checkPassword(b.password, acc?.pw))) throw WRONG();
    if (role === 'client') { if (await blocked(ctx.db, email)) throw SUSPENDED(); }
    else if ((await ctx.db.collection('experts').findOne({ _id: acc.expertId }))?.status !== 'active') throw SUSPENDED();
    await col.updateOne({ _id: email }, { $set: { lastSignIn: now() } });
    await startSession(ctx, 'user', role === 'pro' ? 'pro:' + acc.expertId : 'client:' + acc.cid, { remember: b.remember !== false });
    return { role };
  },
  'POST /auth/logout': async ctx => { await endSession(ctx, 'user'); clearCookies(ctx, 'user'); return { ok: true }; },

  /* ---------- Forgot password. Answers the same whether or not the account exists. ---------- */
  'POST /auth/forgot': async ctx => {
    const email = v.email(ctx.body.email), role = ctx.body.role === 'pro' ? 'pro' : 'client';
    await limit(ctx, 'forgot', role + email, 5, 60, 'Too many codes requested for this account. Try again in an hour.');
    const acc = await ctx.db.collection(role === 'pro' ? 'pros' : 'clients').findOne({ _id: email });
    const ok = acc && acc.phone && !(role === 'client' && await blocked(ctx.db, email));
    return startOtp(ctx, { purpose: 'reset', phone: ok ? acc.phone : '', payload: { email, role }, to: 'the number on your account', hidden: true });
  },
  'POST /auth/reset': async ctx => {
    const pass = v.password(ctx.body.password);
    const { payload: { email, role } } = await useOtp(ctx, 'reset', ctx.body.ref, ctx.body.code);
    const col = ctx.db.collection(role === 'pro' ? 'pros' : 'clients');
    const acc = await col.findOneAndUpdate({ _id: email }, { $set: { pw: await hashPassword(pass), lastSignIn: now() } });
    if (!acc) throw WRONG();
    const subject = role === 'pro' ? 'pro:' + acc.expertId : 'client:' + acc.cid;
    await endAllSessions(ctx.db, subject);
    await startSession(ctx, 'user', subject);
    return { role };
  },

  /* ---------- One-time links made by an admin, for a professional or a new admin to choose a password ---------- */
  'POST /auth/setup': async ctx => {
    const pass = v.password(ctx.body.password);
    await limitIp(ctx, 'setup', 20, 60);
    const t = await ctx.db.collection('tickets').findOneAndDelete({ _id: sha(String(ctx.body.token || '')), kind: { $in: ['setup-pro', 'setup-admin'] }, expiresAt: { $gt: new Date() } });
    if (!t) throw new Fail(400, 'expired', 'This link has expired or was already used. Ask Counsellore for a new one.');
    const admin = t.kind === 'setup-admin', pw = await hashPassword(pass);
    const acc = await ctx.db.collection(admin ? 'admins' : 'pros').findOneAndUpdate({ _id: t.subject }, { $set: { pw } });
    if (!acc) throw new Fail(400, 'expired', 'This link no longer works. Ask Counsellore for a new one.');
    await endAllSessions(ctx.db, admin ? 'admin:' + t.subject : 'pro:' + acc.expertId);
    if (admin) return { role: 'admin' };
    await startSession(ctx, 'user', 'pro:' + acc.expertId);
    return { role: 'pro' };
  },

  /* ---------- Admins: password, then a code sent by email (or from an authenticator app until SMTP_USER and SMTP_PASS are set) ---------- */
  'POST /admin/login': async ctx => {
    const email = v.email(ctx.body.email), db = ctx.db;
    await limitIp(ctx, 'admin-login', 20, 15); await limit(ctx, 'admin-login', email, 8, 15);
    const a = await db.collection('admins').findOne({ _id: email });
    if (!(await checkPassword(String(ctx.body.password || '').slice(0, 200), a?.pw))) throw new Fail(400, 'wrong', 'The email or password is not right.');
    const ticket = token(), rec = { _id: sha(ticket), kind: 'admin-2fa', subject: email, tries: 0, expiresAt: new Date(Date.now() + 600000) };
    if (mailReady()) {
      const code = sixDigits();
      await db.collection('tickets').deleteMany({ kind: 'admin-2fa', subject: email }); /* only the newest code works */
      await db.collection('tickets').insertOne({ ...rec, codeHash: hmac('admin-otp', ticket + code) });
      try { await sendAdminCode(email, code); } catch (e) { await db.collection('tickets').deleteOne({ _id: rec._id }); throw e; }
      return { step: 'email', ticket };
    }
    if (a.totp) { await db.collection('tickets').insertOne(rec); return { step: 'code', ticket }; }
    /* First sign-in: connect an authenticator app. */
    const secret = newTotpSecret();
    await db.collection('tickets').insertOne({ ...rec, totp: new Binary(seal('totp', Buffer.from(secret))) });
    const uri = `otpauth://totp/${encodeURIComponent('Counsellore:' + email)}?secret=${secret}&issuer=Counsellore`;
    return { step: 'enrol', ticket, secret, qr: await QRCode.toDataURL(uri, { margin: 1, width: 220 }) };
  },
  'POST /admin/login/verify': async ctx => {
    const db = ctx.db, code = String(ctx.body.code || '').replace(/\D/g, '');
    await limitIp(ctx, 'admin-code', 30, 15);
    const _id = sha(String(ctx.body.ticket || ''));
    const t = await db.collection('tickets').findOneAndUpdate({ _id, kind: 'admin-2fa', tries: { $lt: 5 }, expiresAt: { $gt: new Date() } }, { $inc: { tries: 1 } });
    if (!t) throw new Fail(400, 'expired', 'This sign-in has expired. Enter your password again.');
    await limit(ctx, 'admin-code', t.subject, 15, 15);
    const a = await db.collection('admins').findOne({ _id: t.subject });
    if (a && t.codeHash) {
      if (!same(t.codeHash, hmac('admin-otp', String(ctx.body.ticket) + code))) throw new Fail(400, 'wrong', 'That code is not right. Enter the newest code we emailed you.');
      if ((await db.collection('tickets').deleteOne({ _id })).deletedCount !== 1) throw new Fail(400, 'expired', 'That code was already used. Enter your password again.');
      await db.collection('admins').updateOne({ _id: a._id }, { $set: { lastSignIn: now() } });
      await startSession(ctx, 'admin', 'admin:' + a._id);
      await audit(ctx, a._id, 'Signed in', 'Code sent by email');
      return { ok: true };
    }
    const sealed = a && (a.totp || t.totp);
    const step = sealed ? checkTotp(open('totp', sealed.value()).toString(), code, a.totp ? a.totpLast || 0 : 0) : 0;
    if (!step) throw new Fail(400, 'wrong', 'That code is not right. Enter the newest code from your authenticator app.');
    const set = { totpLast: step, lastSignIn: now() }; if (!a.totp) set.totp = t.totp;
    /* Conditional, so one code cannot open two sessions. */
    const r = await db.collection('admins').updateOne({ _id: a._id, totpLast: a.totpLast ?? null }, { $set: set });
    if (!r.matchedCount) throw new Fail(400, 'wrong', 'That code was just used. Wait for the next one.');
    await db.collection('tickets').deleteOne({ _id });
    await startSession(ctx, 'admin', 'admin:' + a._id);
    await audit(ctx, a._id, 'Signed in', a.totp ? '' : 'Connected an authenticator app');
    return { ok: true };
  },
  'POST /admin/logout': async ctx => { await endSession(ctx, 'admin'); clearCookies(ctx, 'admin'); return { ok: true }; },

  /* ---------- Client account ---------- */
  'PATCH /account': async ctx => {
    const { client } = await requireUser(ctx, 'client');
    const name = v.text(ctx.body.name, 'your name', { max: 100 });
    await ctx.db.collection('clients').updateOne({ _id: client._id }, { $set: { name } });
    return { name };
  },
  'POST /account/phone': async ctx => {
    const { client } = await requireUser(ctx, 'client');
    return startOtp(ctx, { purpose: 'phone', phone: v.phone(ctx.body.phone), payload: { cid: client.cid } });
  },
  'POST /account/phone/verify': async ctx => {
    const { client } = await requireUser(ctx, 'client');
    const o = await useOtp(ctx, 'phone', ctx.body.ref, ctx.body.code);
    if (o.payload.cid !== client.cid) throw new Fail(400, 'expired', 'Send a new code.');
    await ctx.db.collection('clients').updateOne({ _id: client._id }, { $set: { phone: o.phone, verifiedAt: now() } });
    return { phone: o.phone };
  },
  'PUT /account/prefs': async ctx => {
    const { client } = await requireUser(ctx, 'client');
    const prefs = Object.fromEntries(['remind', 'deadlines', 'guides'].map(k => [k, ctx.body[k] === true]));
    await ctx.db.collection('clients').updateOne({ _id: client._id }, { $set: { prefs } });
    return { prefs };
  },
  'DELETE /account': async ctx => {
    const { client } = await requireUser(ctx, 'client');
    await ctx.db.collection('clients').deleteOne({ _id: client._id });
    await endAllSessions(ctx.db, 'client:' + client.cid);
    clearCookies(ctx, 'user');
    return { ok: true };
  }
};
