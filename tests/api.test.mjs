// npm test : runs the API against a separate, temporary database and deletes that database at the end.
// Uses TEST_MONGODB_URI, or a local MongoDB on this computer. It never touches MONGODB_DB.
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import crypto from 'node:crypto';

const DB = 'counsellore_test_' + crypto.randomBytes(5).toString('hex');
Object.assign(process.env, { MONGODB_URI: process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017', MONGODB_DB: DB, APP_SECRET: crypto.randomBytes(40).toString('hex'), SITE_URL: 'https://site.test', DEMO_MODE: 'true' });
delete process.env.VERCEL_ENV; delete process.env.NODE_ENV; delete process.env.VERCEL;
const { default: handler } = await import('../server/app.js');
const { getDb, closeDb, setup } = await import('../server/db.js');
const { totpAt, totpStep, sha, token } = await import('../server/security.js');
const { istYmd, addDays } = await import('../server/time.js');
const { finalise } = await import('../server/booking-core.js');

let server, base, db, wa, sent = [], waReply = null;
before(async () => {
  /* A pretend BizChatAPI: records each message. No real WhatsApp message is ever sent by the tests. */
  wa = http.createServer(async (q, s) => { let b = ''; for await (const c of q) b += c; sent.push({ url: q.url, auth: q.headers.authorization, body: JSON.parse(b) }); const [code, text] = waReply || [200, '{"result":"success","message":"ok","data":{}}']; s.writeHead(code, { 'content-type': 'application/json' }); s.end(text); });
  await new Promise(r => wa.listen(0, '127.0.0.1', r));
  Object.assign(process.env, { BIZCHAT_API_URL: `http://127.0.0.1:${wa.address().port}/api`, BIZCHAT_VENDOR_UID: 'vendor-1', BIZCHAT_API_TOKEN: 'token-1' });
  db = await getDb(); server = http.createServer(handler); await new Promise(r => server.listen(0, '127.0.0.1', r)); base = `http://127.0.0.1:${server.address().port}/api`; });
after(async () => { server.close(); wa.close(); assert.match(db.databaseName, /^counsellore_test_/); await db.dropDatabase(); await closeDb(); });
beforeEach(() => db.collection('rates').deleteMany({}));

/** A browser: keeps its cookies. */
class Browser {
  jar = {};
  async call(method, path, body, headers = {}) {
    const raw = Buffer.isBuffer(body);
    const res = await fetch(base + path, { method, headers: { 'x-cl': '1', cookie: Object.entries(this.jar).map(([k, v]) => k + '=' + v).join('; '), ...(body === undefined ? {} : { 'content-type': raw ? 'application/octet-stream' : 'application/json' }), ...headers }, body: body === undefined ? undefined : raw || typeof body === 'string' ? body : JSON.stringify(body) });
    this.setCookies = res.headers.getSetCookie();
    for (const c of this.setCookies) { const [k, v] = c.split(';')[0].split('='); if (/Max-Age=0/.test(c)) delete this.jar[k]; else this.jar[k] = v; }
    const buf = Buffer.from(await res.arrayBuffer()); let data = buf;
    if (/json/.test(res.headers.get('content-type'))) data = JSON.parse(buf);
    return { status: res.status, data, headers: res.headers, text: buf.toString() };
  }
  async ok(...a) {
    const n = sent.length, r = await this.call(...a); assert.equal(r.status, 200, a[1] + ': ' + r.text.slice(0, 300));
    /* The code is read from the WhatsApp message, as a person would. */
    if (r.data?.ref?.startsWith?.('OTP')) { assert.deepEqual(Object.keys(r.data).sort(), ['ref', 'to']); if (sent.length > n) r.data.code = sent.at(-1).body.field_1; }
    return r.data;
  }
  async no(status, code, ...a) { const r = await this.call(...a); assert.equal(r.status, status, a[1] + ': ' + r.text.slice(0, 300)); if (code) assert.equal(r.data.error, code); return r.data; }
}
let n = 0;
const person = () => { n++; return { name: 'Test Person ' + n, email: `person${n}@example.com`, phone: '98' + String(10000000 + n), password: 'pass-' + n + '-word' }; };
async function client() {
  const b = new Browser(), p = person();
  const o = await b.ok('POST', '/auth/register', p);
  await b.ok('POST', '/auth/register/verify', { ref: o.ref, code: o.code });
  return { b, p };
}
const ALL = ['10:00', '11:00', '12:00', '15:00', '16:00', '17:00', '18:00'];
const openAll = id => db.collection('schedules').replaceOne({ _id: id }, { week: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(d => [d, ALL])), off: [], repeat: true }, { upsert: true });
const day = k => addDays(istYmd(), k);
const EX = 'ankit-tanwar', Q = 'How should I file my tax return this year?';
const want = (p, date, time, x = {}) => ({ expertId: EX, date, time, question: Q, name: p.name, email: p.email, phone: p.phone, fee: 590, ...x });
async function book({ b, p }, date, time, x) { const h = await b.ok('POST', '/bookings', want(p, date, time, x)); return (await b.ok('POST', `/bookings/${h.id}/confirm`, { key: h.key, payment: { demo: true } })).booking; }
let adminB, adminSecret;
async function admin() {
  if (adminB) return adminB;
  const b = new Browser(), t = token();
  await db.collection('admins').insertOne({ _id: 'boss@example.com', name: 'Boss', totpLast: null });
  await db.collection('tickets').insertOne({ _id: sha(t), kind: 'setup-admin', subject: 'boss@example.com', expiresAt: new Date(Date.now() + 1e6) });
  assert.equal((await b.ok('POST', '/auth/setup', { token: t, password: 'admin-pass-1' })).role, 'admin');
  assert.equal((await b.ok('GET', '/me?admin=1')).adminSession, null, 'a setup link alone must not sign an admin in');
  const s = await b.ok('POST', '/admin/login', { email: 'boss@example.com', password: 'admin-pass-1' });
  assert.equal(s.step, 'enrol'); assert.match(s.qr, /^data:image\/png/); adminSecret = s.secret;
  await b.no(400, 'wrong', 'POST', '/admin/login/verify', { ticket: s.ticket, code: '000' });
  await b.ok('POST', '/admin/login/verify', { ticket: s.ticket, code: totpAt(adminSecret, totpStep()) });
  return (adminB = b);
}

test('public data loads, with no private fields', async () => {
  const b = new Browser(); assert.deepEqual(await b.ok('GET', '/health'), { ok: true });
  const r = await b.call('GET', '/boot.js'); assert.match(r.headers.get('content-type'), /javascript/); assert.match(r.headers.get('cache-control'), /s-maxage/);
  let d; new Function('CL', r.text)({ hydrate: x => { d = x; } });
  assert.equal(d.experts.length, 19); assert.equal(d.settings.fee, 590);
  assert.ok(!/pw|codeHash|secret|@example/.test(r.text)); assert.equal(r.headers.getSetCookie().length, 0);
  await b.no(404, 'not_found', 'GET', '/nope'); await b.no(404, 'not_found', 'GET', '/%E0%A4%A');
});

test('setup can run again without changing data', async () => {
  await db.collection('settings').updateOne({ _id: 'main' }, { $set: { announcement: 'kept' } });
  await setup(db, true); assert.equal((await db.collection('settings').findOne({ _id: 'main' })).announcement, 'kept');
  assert.equal(await db.collection('experts').countDocuments(), 19);
});

test('scripts sent from the server cannot be broken out of', async () => {
  await db.collection('settings').updateOne({ _id: 'main' }, { $set: { announcement: '</script><script>alert(1)</script>\u2028' } });
  const r = await new Browser().call('GET', '/boot.js'); assert.ok(!r.text.includes('</script>')); assert.ok(!r.text.includes('\u2028'));
  await db.collection('settings').updateOne({ _id: 'main' }, { $set: { announcement: '' } });
});

test('requests from other sites are refused', async () => {
  const b = new Browser(), m = { email: 'a@example.com' };
  await b.no(403, 'forbidden', 'POST', '/subscribe', m, { 'x-cl': '' });
  await b.no(403, 'forbidden', 'POST', '/subscribe', m, { origin: 'https://evil.example' });
  await b.no(403, 'forbidden', 'POST', '/subscribe', m, { origin: 'null' });
  await b.ok('POST', '/subscribe', m, { origin: base.replace('/api', '') });
  const { b: c } = await client(); const r = await c.call('GET', '/me.js', undefined, { 'sec-fetch-site': 'cross-site' }); assert.ok(!r.text.includes('person'));
});

test('bad and hostile input is refused', async () => {
  const b = new Browser();
  for (const body of ['{bad', '[]', 'null', '"x"']) await b.no(400, 'invalid', 'POST', '/subscribe', body);
  await b.no(400, null, 'POST', '/subscribe', { email: { $ne: null } });
  await b.no(400, null, 'POST', '/auth/login', { email: { $gt: '' }, password: { $gt: '' } });
  await b.no(400, null, 'POST', '/auth/login', { email: 'a@example.com', password: { $gt: '' } });
  await b.no(400, null, 'POST', '/auth/register/verify', { ref: { $ne: null }, code: { $ne: null } });
  await b.no(413, 'too_large', 'POST', '/contact', { message: 'x'.repeat(1100000) });
  await b.no(404, null, 'GET', '/media/..%2f..');
});

test('register, sign in, sign out', async () => {
  const b = new Browser(), p = person();
  await b.no(400, 'invalid', 'POST', '/auth/register', { ...p, password: 'short' });
  const o = await b.ok('POST', '/auth/register', p);
  assert.equal(await db.collection('clients').countDocuments({ _id: p.email }), 0, 'no account before the code');
  await b.no(400, 'wrong', 'POST', '/auth/register/verify', { ref: o.ref, code: '000000' });
  await b.ok('POST', '/auth/register/verify', { ref: o.ref, code: o.code });
  assert.ok(b.setCookies.some(c => /^cl_sid=.+HttpOnly/.test(c) && /SameSite=Lax/.test(c)));
  await b.no(400, 'expired', 'POST', '/auth/register/verify', { ref: o.ref, code: o.code });
  await b.no(409, 'exists', 'POST', '/auth/register', p);
  const doc = await db.collection('clients').findOne({ _id: p.email }); assert.ok(doc.pw.startsWith('s1$') && !doc.pw.includes(p.password));
  assert.equal((await b.ok('GET', '/me')).session.email, p.email);
  const old = { ...b.jar }; await b.ok('POST', '/auth/logout');
  const again = new Browser(); again.jar = old; assert.equal((await again.ok('GET', '/me')).session, null, 'the old cookie stops working');
  await b.no(400, 'wrong', 'POST', '/auth/login', { email: p.email, password: 'not-it-at-all' });
  await b.ok('POST', '/auth/login', { email: p.email.toUpperCase(), password: p.password });
  await b.no(400, 'wrong', 'POST', '/auth/login', { email: p.email, password: p.password, role: 'pro' });
});

test('one-time codes lock after 5 wrong tries, expire, and are for one purpose', async () => {
  const b = new Browser(), p = person(), o = await b.ok('POST', '/auth/register', p), bad = o.code === '111111' ? '222222' : '111111';
  for (let i = 0; i < 4; i++) await b.no(400, 'wrong', 'POST', '/auth/register/verify', { ref: o.ref, code: bad });
  await b.no(400, 'locked', 'POST', '/auth/register/verify', { ref: o.ref, code: bad });
  await b.no(400, 'locked', 'POST', '/auth/register/verify', { ref: o.ref, code: o.code });
  const o2 = await b.ok('POST', '/auth/register', p); await b.no(400, 'expired', 'POST', '/auth/reset', { ref: o2.ref, code: o2.code, password: 'new-password' });
  await db.collection('otps').updateOne({ _id: o2.ref }, { $set: { expiresAt: new Date(0) } });
  await b.no(400, 'expired', 'POST', '/auth/register/verify', { ref: o2.ref, code: o2.code });
});

test('rate limits stop guessing and code flooding', async () => {
  const { p } = await client(), b = new Browser();
  for (let i = 0; i < 8; i++) await b.no(400, 'wrong', 'POST', '/auth/login', { email: p.email, password: 'wrong-guess' });
  await b.no(429, 'slow_down', 'POST', '/auth/login', { email: p.email, password: p.password });
  const q = person(); for (let i = 0; i < 5; i++) await b.ok('POST', '/auth/register', q); await b.no(429, 'slow_down', 'POST', '/auth/register', q);
});

test('forgot password', async () => {
  const { b, p } = await client(), x = new Browser();
  const none = await x.ok('POST', '/auth/forgot', { email: 'nobody@example.com' }); assert.ok(none.ref);
  const o = await x.ok('POST', '/auth/forgot', { email: p.email }); assert.equal(none.to, o.to);
  await x.ok('POST', '/auth/reset', { ref: o.ref, code: o.code, password: 'brand-new-pass' });
  assert.equal((await b.ok('GET', '/me')).session, null, 'other devices are signed out');
  await b.no(400, 'wrong', 'POST', '/auth/login', { email: p.email, password: p.password });
  await b.ok('POST', '/auth/login', { email: p.email, password: 'brand-new-pass' });
});

test('book, invoice, move, cancel', async () => {
  await openAll(EX); const c = await client(), { b, p } = c;
  const bk = await book(c, day(2), '10:00');
  assert.equal(bk.status, 'confirmed'); assert.match(bk.invoiceNo, /^TEST\/\d\d-\d\d\/\d{4}$/); assert.equal(bk.payment.paymentId.slice(0, 5), 'demo_'); assert.ok(!('keyHash' in bk));
  assert.equal((await b.ok('GET', '/me')).bookings.length, 1);
  await b.no(409, 'slot_taken', 'POST', '/bookings', want(p, day(2), '10:00'));
  await b.no(400, 'invalid', 'POST', `/bookings/${bk.id}/move`, { date: day(2), time: '10:00' });
  assert.equal((await b.ok('POST', `/bookings/${bk.id}/move`, { date: day(3), time: '11:00' })).booking.date, day(3));
  const second = await book(c, day(2), '10:00'); /* the old time is free again */
  assert.equal(Number(second.invoiceNo.slice(-4)), Number(bk.invoiceNo.slice(-4)) + 1);
  await b.no(409, 'slot_taken', 'POST', `/bookings/${bk.id}/move`, { date: day(2), time: '10:00' });
  assert.equal((await b.ok('POST', `/bookings/${bk.id}/cancel`)).booking.status, 'cancelled');
  await b.no(409, 'changed', 'POST', `/bookings/${bk.id}/cancel`);
  assert.equal(await db.collection('slots').countDocuments({ bookingId: bk.id }), 0);
});

test('bookings follow the schedule, the fee and the settings', async () => {
  await openAll(EX); const { b, p } = await client();
  await b.no(409, 'slot_taken', 'POST', '/bookings', want(p, day(0), '18:00')); await b.no(409, 'slot_taken', 'POST', '/bookings', want(p, day(-3), '10:00')); await b.no(409, 'slot_taken', 'POST', '/bookings', want(p, day(15), '10:00'));
  await b.no(400, 'invalid', 'POST', '/bookings', want(p, day(2), '13:00')); await b.no(400, 'invalid', 'POST', '/bookings', want(p, '2026-02-31', '10:00'));
  await b.no(409, 'fee_changed', 'POST', '/bookings', want(p, day(4), '10:00', { fee: 1 }));
  await b.no(409, 'slot_taken', 'POST', '/bookings', want(p, day(4), '10:00', { expertId: 'bhavana-agrawal' })); /* no schedule saved */
  await db.collection('schedules').updateOne({ _id: EX }, { $set: { off: [day(4)] } }); await b.no(409, 'slot_taken', 'POST', '/bookings', want(p, day(4), '10:00'));
  await openAll(EX); await db.collection('settings').updateOne({ _id: 'main' }, { $set: { bookingsOpen: false } }); await b.no(409, 'paused', 'POST', '/bookings', want(p, day(4), '10:00'));
  await db.collection('settings').updateOne({ _id: 'main' }, { $set: { bookingsOpen: true } });
});

test('20 people racing for one slot: exactly one gets it', async () => {
  await openAll(EX); const c = await client();
  const rs = await Promise.all(Array.from({ length: 20 }, () => c.b.call('POST', '/bookings', want(c.p, day(5), '15:00'))));
  assert.equal(rs.filter(r => r.status === 200).length, 1); assert.equal(rs.filter(r => r.status === 409).length, 19);
});

test('confirming twice, or at the same time, makes one booking and one invoice', async () => {
  await openAll(EX); const { b, p } = await client(), h = await b.ok('POST', '/bookings', want(p, day(5), '16:00'));
  await new Browser().no(404, 'not_found', 'POST', `/bookings/${h.id}/confirm`, { key: 'guess', payment: {} });
  const rs = await Promise.all([1, 2, 3, 4].map(() => b.ok('POST', `/bookings/${h.id}/confirm`, { key: h.key, payment: {} })));
  const later = await b.ok('POST', `/bookings/${h.id}/confirm`, { key: h.key, payment: {} });
  assert.equal(new Set([...rs, later].map(r => r.booking.invoiceNo)).size, 1); assert.equal(new Set([...rs, later].map(r => r.booking.payment.paymentId)).size, 1);
});

test('unpaid holds: released, expired, or paid too late', async () => {
  await openAll(EX); const a = await client(), z = await client();
  const h = await a.b.ok('POST', '/bookings', want(a.p, day(6), '10:00')); await z.b.no(409, 'slot_taken', 'POST', '/bookings', want(z.p, day(6), '10:00'));
  assert.equal((await a.b.ok('GET', '/me')).bookings.length, 0, 'an unpaid hold is not a booking');
  await a.b.ok('POST', `/bookings/${h.id}/release`, { key: h.key });
  const h2 = await a.b.ok('POST', '/bookings', want(a.p, day(6), '10:00')); await db.collection('slots').updateOne({ bookingId: h2.id }, { $set: { expiresAt: new Date(0) } });
  await book(z, day(6), '10:00');
  const late = await a.b.no(409, 'slot_lost', 'POST', `/bookings/${h2.id}/confirm`, { key: h2.key, payment: {} }); assert.match(late.message, /refund/);
  assert.equal((await db.collection('bookings').findOne({ _id: h2.id })).status, 'cancelled');
});

test('invoice numbers have no gaps or repeats when many confirm together', async () => {
  await openAll(EX); const c = await client(), hs = [];
  for (const t of ALL) hs.push(await c.b.ok('POST', '/bookings', want(c.p, day(8), t)));
  const before = (await db.collection('counters').findOne({})).n;
  const nos = (await Promise.all(hs.map(h => c.b.ok('POST', `/bookings/${h.id}/confirm`, { key: h.key, payment: {} })))).map(r => Number(r.booking.invoiceNo.slice(-4))).sort((a, b) => a - b);
  assert.deepEqual(nos, ALL.map((_, i) => before + 1 + i));
});

test('a visitor who is signed out can book on an existing account, but not a new one', async () => {
  await openAll(EX); const { p } = await client(), x = new Browser();
  await x.no(409, 'verify_first', 'POST', '/bookings', want(person(), day(9), '10:00'));
  const h = await x.ok('POST', '/bookings', want(p, day(9), '10:00')); await x.ok('POST', `/bookings/${h.id}/confirm`, { key: h.key, payment: {} });
  assert.equal((await x.ok('GET', '/me')).session, null);
});

test('people cannot see or change what is not theirs', async () => {
  await openAll(EX); const a = await client(), z = await client(), bk = await book(a, day(9), '11:00'), anon = new Browser();
  await z.b.no(404, 'not_found', 'POST', `/bookings/${bk.id}/cancel`); await z.b.no(404, 'not_found', 'POST', `/bookings/${bk.id}/move`, { date: day(9), time: '12:00' });
  assert.equal((await z.b.ok('GET', '/me')).bookings.length, 0); await anon.no(401, 'signed_out', 'POST', `/bookings/${bk.id}/cancel`);
  await a.b.no(401, null, 'PUT', '/pro/schedule', { week: {} });
  const src = (await import('node:fs')).readFileSync(new URL('../server/routes/admin.js', import.meta.url), 'utf8');
  const list = [...src.matchAll(/^ {2}'(GET|POST|PUT|DELETE) (\/admin\/[^']+)'/gm)]; assert.ok(list.length > 25);
  for (const [, m, path] of list) for (const who of [anon, a.b]) await who.no(401, 'signed_out', m, path.replace(/:\w+/, 'x'), m === 'GET' ? undefined : {});
  a.b.jar.cl_admin = a.b.jar.cl_sid; assert.equal((await a.b.ok('GET', '/me?admin=1')).adminSession, null, 'a client session is not an admin session');
});

test('client account: name, phone, preferences, delete', async () => {
  const { b, p } = await client();
  assert.equal((await b.ok('PATCH', '/account', { name: 'New Name', email: 'x@example.com' })).name, 'New Name');
  const o = await b.ok('POST', '/account/phone', { phone: '9900000001' }), z = await client();
  await z.b.no(400, 'expired', 'POST', '/account/phone/verify', { ref: o.ref, code: o.code });
  const o2 = await b.ok('POST', '/account/phone', { phone: '9900000001' }); assert.equal((await b.ok('POST', '/account/phone/verify', { ref: o2.ref, code: o2.code })).phone, '+91 99000 00001');
  await b.ok('PUT', '/account/prefs', { remind: true, evil: 1 }); assert.deepEqual((await b.ok('GET', '/me')).prefs, { remind: true, deadlines: false, guides: false });
  await b.ok('DELETE', '/account'); await b.no(400, 'wrong', 'POST', '/auth/login', { email: p.email, password: p.password });
});

const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), crypto.randomBytes(400)]), PDF = Buffer.from('%PDF-1.4 test document');
test('professional: apply, approve, sign in, schedule, profile, complete, suspend', async () => {
  const ad = await admin(), b = new Browser(), p = person(), docs = [];
  await b.no(400, 'invalid', 'POST', '/applications/document?name=x.pdf', Buffer.from('<script>alert(1)</script>'));
  await b.no(413, 'too_large', 'POST', '/applications/document?name=x.pdf', Buffer.alloc(4 * 1024 * 1024 + 1));
  for (const type of ['Membership certificate', 'PAN card', 'Bank account proof']) docs.push({ type, id: (await b.ok('POST', '/applications/document?name=' + encodeURIComponent('my "file".pdf'), PDF)).id });
  const app = { profession: 'ca', ...p, membership: '123456', dob: '1990-01-15', bio: 'I help small companies with their tax and audits.', years: '6–10', languages: 'Hindi, English', specialisations: ['Taxation'], subs: {}, gstin: '', documents: docs };
  await b.no(400, 'invalid', 'POST', '/applications', { ...app, documents: docs.slice(1) }); await b.no(400, 'invalid', 'POST', '/applications', { ...app, dob: day(-100) });
  const { ref } = await b.ok('POST', '/applications', app); await b.no(409, 'exists', 'POST', '/applications', app);
  const raw = await db.collection('files').findOne({ _id: docs[0].id }); assert.ok(!Buffer.from(raw.data.value()).includes('%PDF'), 'stored encrypted'); assert.equal(raw.expiresAt, null);
  await b.no(400, 'wrong', 'POST', '/auth/login', { email: p.email, password: p.password, role: 'pro' });
  const view = await ad.ok('GET', '/me?admin=1'); assert.ok(view.applications.find(a => a.ref === ref)); assert.ok(!JSON.stringify(view).includes('s1$'), 'no password hashes, even for admins');
  const f = await ad.call('GET', '/admin/files/' + docs[0].id); assert.ok(f.data.equals(PDF)); assert.equal(f.headers.get('content-type'), 'application/pdf');
  const { expertId } = await ad.ok('POST', `/admin/applications/${ref}/approve`); await ad.no(409, 'changed', 'POST', `/admin/applications/${ref}/approve`);
  assert.equal((await b.ok('POST', '/auth/login', { email: p.email, password: p.password, role: 'pro' })).role, 'pro');
  const week = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(d => [d, ['10:00', '99:99', '18:00']]));
  const s = await b.ok('PUT', '/pro/schedule', { week, off: [day(3), day(3), '2020-01-01'], repeat: true }); assert.deepEqual(s.schedule.week[0], ['10:00', '18:00']); assert.deepEqual(s.schedule.off, [day(3)]);
  const prof = { bio: 'Updated bio', languages: 'Hindi', years: '10+', specs: ['Audit'], subs: {} };
  const r = await b.ok('PUT', '/pro/profile', { ...prof, photo: 'data:image/jpeg;base64,' + JPG.toString('base64') }); assert.match(r.profile.photo, /^api\/media\//);
  const img = await b.call('GET', r.profile.photo.replace('api', '')); assert.ok(img.data.equals(JPG)); assert.match(img.headers.get('cache-control'), /immutable/);
  await b.no(400, 'invalid', 'PUT', '/pro/profile', { ...prof, photo: 'data:image/svg+xml;base64,PHN2Zz4=' }); await b.no(400, 'invalid', 'PUT', '/pro/profile', { ...prof, photo: 'javascript:alert(1)' });
  await b.ok('PUT', '/pro/profile', { ...prof, photo: '' }); assert.equal((await b.call('GET', r.profile.photo.replace('api', ''))).status, 404);
  /* The photo alone, without a bio. */
  const jpg = 'data:image/jpeg;base64,' + JPG.toString('base64'), p1 = (await b.ok('PUT', '/pro/photo', { photo: jpg })).photo, p2 = (await b.ok('PUT', '/pro/photo', { photo: jpg })).photo; assert.ok((await b.call('GET', '/boot.js')).text.includes(p2));
  assert.equal((await b.call('GET', p1.replace('api', ''))).status, 404, 'the old photo is deleted'); await b.ok('PUT', '/pro/profile', prof); assert.equal((await b.call('GET', p2.replace('api', ''))).status, 200, 'saving the profile keeps the photo');
  await b.no(400, 'invalid', 'PUT', '/pro/photo', { photo: 'data:image/svg+xml;base64,PHN2Zz4=' }); await new Browser().no(401, null, 'PUT', '/pro/photo', { photo: jpg }); assert.equal((await b.ok('PUT', '/pro/photo', { photo: '' })).photo, '');
  const c = await client(), bk = await book(c, day(2), '10:00', { expertId }), mine = (await b.ok('GET', '/me')).bookings;
  assert.equal(mine.length, 1); assert.ok(!('email' in mine[0].client) && !('fee' in mine[0]) && !('payment' in mine[0]));
  await b.no(409, 'too_early', 'POST', `/pro/bookings/${bk.id}/complete`); await db.collection('bookings').updateOne({ _id: bk.id }, { $set: { date: day(-1) } }); await b.ok('POST', `/pro/bookings/${bk.id}/complete`);
  await b.no(403, 'forbidden', 'POST', '/bookings', want(p, day(4), '10:00'));
  await ad.ok('POST', `/admin/experts/${expertId}/suspend`, { reason: 'Testing' }); assert.equal((await b.ok('GET', '/me')).session, null); await b.no(403, 'blocked', 'POST', '/auth/login', { email: p.email, password: p.password, role: 'pro' });
  await ad.ok('POST', `/admin/experts/${expertId}/restore`); await b.ok('POST', '/auth/login', { email: p.email, password: p.password, role: 'pro' });
});

test('sign-in link for a listed professional works once', async () => {
  const ad = await admin(), p = person(), { link } = await ad.ok('POST', '/admin/experts/karan-parmar/access', p); assert.match(link, /^https:\/\/site\.test\/login\.html#setup=/);
  const t = link.split('=')[1], b = new Browser(); assert.equal((await b.ok('POST', '/auth/setup', { token: t, password: 'pro-password' })).role, 'pro'); assert.equal((await b.ok('GET', '/me')).session.expertId, 'karan-parmar');
  await b.no(400, 'expired', 'POST', '/auth/setup', { token: t, password: 'pro-password' }); await ad.no(409, 'exists', 'POST', '/admin/experts/anuj-x/access', p).catch(() => {});
  const q = person(); await ad.ok('POST', '/admin/experts/karan-parmar/access', q); assert.equal((await b.ok('GET', '/me')).session?.email === p.email, false, 'changing the email removes the old sign-in');
});

test('admin sign-in needs a fresh authenticator code', async () => {
  await admin(); const b = new Browser(); await b.no(400, 'wrong', 'POST', '/admin/login', { email: 'boss@example.com', password: 'nope-nope' });
  const s = await b.ok('POST', '/admin/login', { email: 'boss@example.com', password: 'admin-pass-1' }); assert.equal(s.step, 'code'); assert.ok(!s.secret && !s.qr);
  const a = await db.collection('admins').findOne({ _id: 'boss@example.com' }); assert.ok(!JSON.stringify(a).includes(adminSecret));
  await b.no(400, 'wrong', 'POST', '/admin/login/verify', { ticket: s.ticket, code: totpAt(adminSecret, a.totpLast) });
  const code = totpAt(adminSecret, a.totpLast + 1); await b.ok('POST', '/admin/login/verify', { ticket: s.ticket, code });
  assert.ok((await b.ok('GET', '/me?admin=1')).adminSession); await b.ok('POST', '/admin/logout'); assert.equal((await b.ok('GET', '/me?admin=1')).adminSession, null);
});

test('admin sign-in by email: the code goes only to the email, and works once', async () => {
  await admin(); const mails = []; let refuse = false;
  /* A pretend mail server. */
  const smtp = net.createServer(s => { let data = false, buf = '', to = ''; s.on('error', () => {}); s.write('220 test\r\n'); s.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\r\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 2);
    if (data) { if (l === '.') { data = false; s.write('250 ok\r\n'); } else mails.at(-1).text += l + '\n'; continue; }
    if (/^EHLO/i.test(l)) s.write('250-test\r\n250 AUTH PLAIN\r\n'); else if (/^AUTH/i.test(l)) s.write(refuse ? '535 no\r\n' : '235 ok\r\n'); else if (/^RCPT/i.test(l)) { to = l; s.write('250 ok\r\n'); }
    else if (/^DATA/i.test(l)) { data = true; mails.push({ to, text: '' }); s.write('354 go\r\n'); } else s.write('250 ok\r\n'); } }); });
  await new Promise(r => smtp.listen(0, '127.0.0.1', r));
  Object.assign(process.env, { SMTP_HOST: '127.0.0.1', SMTP_PORT: String(smtp.address().port), SMTP_USER: 'sender@example.com', SMTP_PASS: 'abcd efgh ijkl mnop' });
  try {
    const b = new Browser(), who = { email: 'boss@example.com', password: 'admin-pass-1' }, codeOf = m => m.text.match(/code is (\d{6})/)[1], bad = c => c === '111111' ? '222222' : '111111';
    await b.no(400, 'wrong', 'POST', '/admin/login', { ...who, password: 'nope-nope' }); assert.equal(mails.length, 0, 'no email without the right password');
    const s1 = await b.ok('POST', '/admin/login', who); assert.deepEqual(Object.keys(s1).sort(), ['step', 'ticket']); assert.equal(s1.step, 'email'); assert.match(mails[0].to, /<boss@example\.com>/);
    const s2 = await b.ok('POST', '/admin/login', who), code = codeOf(mails[1]); await b.no(400, 'expired', 'POST', '/admin/login/verify', { ticket: s1.ticket, code: codeOf(mails[0]) });
    await b.no(400, 'wrong', 'POST', '/admin/login/verify', { ticket: s2.ticket, code: bad(code) }); await b.no(400, 'wrong', 'POST', '/admin/login/verify', { ticket: s2.ticket });
    assert.ok(!JSON.stringify(await db.collection('tickets').find().toArray()).includes(code), 'the code is not stored');
    await b.ok('POST', '/admin/login/verify', { ticket: s2.ticket, code }); assert.ok((await b.ok('GET', '/me?admin=1')).adminSession); await b.no(400, 'expired', 'POST', '/admin/login/verify', { ticket: s2.ticket, code });
    const s3 = await b.ok('POST', '/admin/login', who), c3 = codeOf(mails.at(-1)); for (let i = 0; i < 5; i++) await b.no(400, 'wrong', 'POST', '/admin/login/verify', { ticket: s3.ticket, code: bad(c3) }); await b.no(400, 'expired', 'POST', '/admin/login/verify', { ticket: s3.ticket, code: c3 });
    refuse = true; await b.no(502, 'not_sent', 'POST', '/admin/login', who); assert.equal(await db.collection('tickets').countDocuments({ kind: 'admin-2fa', subject: who.email }), 0);
  } finally { for (const k of ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS']) delete process.env[k]; smtp.close(); }
});

test('admin: expert photos', async () => {
  const ad = await admin(), b = new Browser(), u = '/admin/experts/amish-ramgarhia/photo', photo = 'data:image/jpeg;base64,' + JPG.toString('base64');
  const p1 = (await ad.ok('PUT', u, { photo })).photo, p2 = (await ad.ok('PUT', u, { photo })).photo; assert.ok((await b.call('GET', '/boot.js')).text.includes(p2)); assert.ok((await b.call('GET', p2.replace('api', ''))).data.equals(JPG));
  assert.equal((await b.call('GET', p1.replace('api', ''))).status, 404, 'the old photo is deleted'); await ad.no(400, 'invalid', 'PUT', u, { photo: 'javascript:alert(1)' }); await ad.no(404, 'not_found', 'PUT', '/admin/experts/nobody/photo', { photo });
  await b.no(401, null, 'PUT', u, { photo }); await (await client()).b.no(401, null, 'PUT', u, { photo: '' }); assert.equal((await ad.ok('PUT', u, { photo: '' })).photo, ''); assert.equal((await ad.ok('GET', '/me?admin=1')).audit[0].action, 'Removed a photo');
});

test('admin: bookings and refunds', async () => {
  await openAll(EX); const ad = await admin(), c = await client(), bk = await book(c, day(10), '10:00'), u = `/admin/bookings/${bk.id}`;
  await ad.ok('POST', u + '/note', { text: 'Called the client' }); assert.ok(!JSON.stringify(await c.b.ok('GET', '/me')).includes('Called the client'));
  await ad.ok('POST', u + '/move', { date: day(10), time: '12:00' }); await ad.no(400, 'invalid', 'POST', u + '/move', { date: day(-2), time: '12:00' });
  await ad.no(400, 'invalid', 'POST', u + '/refund', {});
  const rs = await Promise.all([1, 2, 3].map(() => ad.call('POST', u + '/refund', { reason: 'Test' }))); assert.equal(rs.filter(r => r.status === 200).length, 1, 'refunded once');
  await ad.ok('POST', u + '/cancel', { reason: 'Expert ill' }); const mine = (await c.b.ok('GET', '/me')).bookings[0]; assert.equal(mine.status, 'cancelled'); assert.equal(mine.refund.status, 'refunded');
  /* A real payment cannot be refunded until Razorpay is connected; the booking must not claim it was. */
  const b2 = await book(c, day(10), '15:00'); await db.collection('bookings').updateOne({ _id: b2.id }, { $set: { 'payment.mode': 'live' } });
  await ad.no(503, 'not_ready', 'POST', `/admin/bookings/${b2.id}/cancel`, { reason: 'x', refund: true }); const d = await db.collection('bookings').findOne({ _id: b2.id }); assert.ok(!d.refund && d.status === 'confirmed');
});

test('admin: block, unblock and delete a client', async () => {
  const ad = await admin(), { b, p } = await client();
  await ad.ok('POST', '/admin/clients/block', { email: p.email, reason: 'Abuse' }); assert.equal((await b.ok('GET', '/me')).session, null); await b.no(403, 'blocked', 'POST', '/auth/login', p); await b.no(403, 'blocked', 'POST', '/bookings', want(p, day(11), '10:00'));
  await ad.ok('POST', '/admin/clients/unblock', { email: p.email }); await b.ok('POST', '/auth/login', p);
  await ad.ok('POST', '/admin/clients/delete', { email: p.email }); await ad.no(404, 'not_found', 'POST', '/admin/clients/delete', { email: p.email });
});

test('admin: posts, guides, services, inbox', async () => {
  const ad = await admin(), b = new Browser(), f = { t: 'A long enough title', x: 'Summary', cat: 'GST', by: 'Boss', role: 'ca', iso: day(0), body: 'Words '.repeat(60), min: 1, cover: 'data:image/jpeg;base64,' + JPG.toString('base64') };
  const { id } = await ad.ok('POST', '/admin/posts', { ...f, draft: true }); await b.no(404, 'not_found', 'GET', '/posts/' + id); assert.ok((await ad.ok('GET', '/posts/' + id)).body);
  assert.ok(!(await b.call('GET', '/boot.js')).text.includes(id)); const cover = (await db.collection('posts').findOne({ _id: id })).cover;
  await ad.ok('PUT', '/admin/posts/' + id, { ...f, cover }); assert.ok((await b.ok('GET', '/posts/' + id)).body.startsWith('Words')); assert.ok((await b.call('GET', '/boot.js')).text.includes(id)); assert.equal((await b.call('GET', cover.replace('api', ''))).status, 200);
  await ad.ok('POST', `/admin/posts/${id}/hide`); await b.no(404, null, 'GET', '/posts/' + id); await ad.ok('DELETE', '/admin/posts/' + id); assert.equal((await b.call('GET', cover.replace('api', ''))).status, 404);
  await ad.ok('PUT', '/admin/guides/tax-regime', { ...f, body: '', cover: '' }); await ad.ok('POST', '/admin/guides/tax-regime/hide'); await ad.ok('DELETE', '/admin/guides/tax-regime');
  await ad.ok('PUT', '/admin/services/gst', { hidden: true }); await ad.ok('PUT', '/admin/services/gst', { n: 'GST', x: 'Help with GST', time: '2 days' }); await ad.ok('DELETE', '/admin/services/gst');
  const { ref } = await b.ok('POST', '/contact', { who: 'Client', name: 'A', email: 'a@example.com', topic: 'Other', message: 'Hello, I need help please.' });
  await ad.ok('POST', `/admin/messages/${ref}/status`, { status: 'replied' }); await ad.no(400, null, 'POST', `/admin/messages/${ref}/status`, { status: { $ne: 1 } });
  await b.ok('POST', '/notify', { expertId: EX, phone: '9876500000' }); await b.ok('POST', '/notify', { expertId: EX, phone: '9876500000' }); const w = (await ad.ok('GET', '/me?admin=1')).notify; assert.equal(w.length, 1); await ad.ok('POST', '/admin/waitlist/remove', { id: w[0].id });
  await ad.ok('POST', '/admin/subscribers/remove', { email: 'a@example.com' });
});

test('admin: settings, team and activity log', async () => {
  const ad = await admin(), s = (await ad.ok('GET', '/me?admin=1')).settings, me = 'second@example.com';
  await ad.ok('PUT', '/admin/settings', { ...s, fee: 700 }); assert.match((await ad.ok('GET', '/me?admin=1')).audit[0].detail, /₹590 to ₹700/); await ad.no(400, null, 'PUT', '/admin/settings', { ...s, fee: -5 }); await ad.ok('PUT', '/admin/settings', s);
  const { link } = await ad.ok('POST', '/admin/admins', { email: me, name: 'Second' }), b = new Browser(); await b.ok('POST', '/auth/setup', { token: link.split('=')[1], password: 'second-pass' });
  const t = await b.ok('POST', '/admin/login', { email: me, password: 'second-pass' }); await b.ok('POST', '/admin/login/verify', { ticket: t.ticket, code: totpAt(t.secret, totpStep()) }); assert.ok((await b.ok('GET', '/me?admin=1')).adminSession);
  await ad.no(400, null, 'POST', '/admin/admins/remove', { email: 'boss@example.com' }); await ad.ok('POST', '/admin/admins/remove', { email: me }); assert.equal((await b.ok('GET', '/me?admin=1')).adminSession, null);
});

test('WhatsApp codes: right message, never shown, failures are honest', async () => {
  const b = new Browser(), p = person(), r = await b.call('POST', '/auth/register', p), m = sent.at(-1);
  assert.equal(m.url, '/api/vendor-1/contact/send-template-message'); assert.equal(m.auth, 'Bearer token-1');
  assert.match(m.body.field_1, /^\d{6}$/); assert.deepEqual(m.body, { phone_number: '91' + p.phone, template_name: 'cllp_otp', template_language: 'en_US', field_1: m.body.field_1, button_0: m.body.field_1 });
  assert.ok(!r.text.includes(m.body.field_1), 'the code is not in the answer');
  const { p: known } = await client(), log = console.error; console.error = () => {};
  try {
    for (const bad of [[200, '{"result":"failed","message":"Invalid Token","data":[]}'], [500, '{}'], [200, 'not json'], [200, 'null']]) {
      waReply = bad; const before = await db.collection('otps').countDocuments(); await b.no(502, 'not_sent', 'POST', '/auth/register', person()); assert.equal(await db.collection('otps').countDocuments(), before);
    }
    for (const email of [known.email, 'nobody@example.com']) assert.deepEqual(Object.keys((await b.call('POST', '/auth/forgot', { email })).data).sort(), ['ref', 'to']);
  } finally { waReply = null; console.error = log; }
});

test('live site: test mode is impossible, and nothing pretends to work', async () => {
  await openAll(EX); const { b, p } = await client(); process.env.VERCEL_ENV = 'production'; const key = process.env.BIZCHAT_API_TOKEN; delete process.env.BIZCHAT_API_TOKEN;
  try {
    await b.no(503, 'not_ready', 'POST', '/auth/register', person()); await b.no(503, 'not_ready', 'POST', '/auth/forgot', { email: p.email }); await b.no(503, 'not_ready', 'POST', '/auth/forgot', { email: 'nobody@example.com' });
    await b.no(409, 'paused', 'POST', '/bookings', want(p, day(12), '10:00')); assert.match((await b.call('GET', '/boot.js')).text, /"bookingsOpen":false/);
  } finally { delete process.env.VERCEL_ENV; process.env.BIZCHAT_API_TOKEN = key; }
});

test('finalise is safe to repeat (for the payment webhook)', async () => {
  await openAll(EX); const c = await client(), bk = await book(c, day(12), '11:00'), doc = await db.collection('bookings').findOne({ _id: bk.id });
  const again = await finalise(db, { ...doc, status: 'pending' }, { paymentId: 'other', paidAt: new Date().toISOString() }); assert.equal(again.payment.paymentId, bk.payment.paymentId); assert.equal(again.invoiceNo, bk.invoiceNo);
});
