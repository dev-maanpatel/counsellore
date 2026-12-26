// The data each page starts with. boot = public; me = the signed-in client, professional or admin.
import { getSettings, bookingsOpen, forClient, forPro, forAdmin } from './booking-core.js';
import { istYmd, addDays } from './time.js';
import { config } from './config.js';

const LIVE = { status: { $ne: 'pending' } };
const byId = (rows, f) => Object.fromEntries(rows.map(r => [r._id, f(r)]));
const plain = ({ _id, ...x }) => x;
export const expertView = ({ _id, email, phone, ...e }) => ({ id: _id, ...e });
const publicExpert = e => ({ id: e._id, n: e.n, r: e.r, t: e.t, subs: e.subs || {}, bio: e.bio || '', languages: e.languages || '', years: e.years || '', photo: e.photo || '', status: 'active' });
const listPost = ({ _id, body, createdBy, updatedBy, ...p }) => ({ id: _id, ...p, hasBody: !!body });

const takenSlots = async db => (await db.collection('slots').find({ date: { $gte: istYmd() }, $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] }, { projection: { _id: 0, expertId: 1, date: 1, time: 1 } }).toArray());

export async function boot(db) {
  const today = istYmd();
  const [settings, experts, schedules, taken, posts, guides, services] = await Promise.all([
    getSettings(db), db.collection('experts').find({ status: 'active' }).toArray(), db.collection('schedules').find().toArray(), takenSlots(db),
    db.collection('posts').find({ status: 'published' }).sort({ iso: -1 }).limit(500).toArray(), db.collection('guides').find().toArray(), db.collection('services').find().toArray()]);
  const open = new Set(experts.map(e => e._id));
  const out = {
    settings: { ...settings, bookingsOpen: bookingsOpen(settings), announcement: config.demo ? 'Test site: payments are not real. ' + settings.announcement : settings.announcement },
    experts: experts.map(publicExpert), taken: taken.filter(t => open.has(t.expertId) && t.date <= addDays(today, 30)),
    posts: posts.map(listPost), postEdits: byId(guides, g => plain(listPost(g))), serviceEdits: byId(services, plain)
  };
  for (const g of Object.values(out.postEdits)) delete g.id;
  for (const s of schedules) if (open.has(s._id)) out['schedule:' + s._id] = plain(s);
  return out;
}

const since = new Date(0).toISOString();
export async function clientView(db, c) {
  const rows = await db.collection('bookings').find({ clientId: c.cid, ...LIVE }).sort({ date: 1, time: 1 }).limit(500).toArray();
  return { session: { role: 'client', name: c.name, email: c._id, phone: c.phone, since: c.createdAt || since }, bookings: rows.map(forClient), prefs: c.prefs || {} };
}
export async function proView(db, { pro, expert }) {
  const [rows, schedule, taken] = await Promise.all([
    db.collection('bookings').find({ expertId: expert._id, ...LIVE }).sort({ date: -1 }).limit(1000).toArray(), db.collection('schedules').findOne({ _id: expert._id }), takenSlots(db)]);
  return { session: { role: 'pro', name: expert.n, email: pro._id, phone: '', expertId: expert._id, since: pro.createdAt || since },
    myExpert: publicExpert(expert), bookings: rows.map(forPro), taken, ['schedule:' + expert._id]: schedule ? plain(schedule) : null };
}

export async function adminView(db, me) {
  const all = (n, q = {}, sort, max = 5000) => { const c = db.collection(n).find(q); if (sort) c.sort(sort); return c.limit(max).toArray(); };
  const [settings, experts, schedules, taken, bookings, clients, blocks, pros, applications, messages, waitlist, subscribers, posts, guides, services, admins, audit] = await Promise.all([
    getSettings(db), all('experts'), all('schedules'), takenSlots(db), all('bookings', LIVE, { createdAt: -1 }), all('clients', {}, { createdAt: -1 }), all('blocks'), all('pros'),
    all('applications', {}, { submittedAt: -1 }, 1000), all('messages', {}, { at: -1 }, 1000), all('waitlist', {}, { at: 1 }, 2000), all('subscribers', {}, { at: 1 }), all('posts'), all('guides'), all('services'), all('admins'), all('audit', {}, { at: -1 }, 1000)]);
  const logins = Object.fromEntries(pros.map(p => [p.expertId, { email: p._id, phone: p.phone || '', active: !!p.pw, lastSignIn: p.lastSignIn }]));
  const out = {
    adminSession: { email: me._id, name: me.name }, settings, taken,
    experts: experts.map(e => ({ ...expertView(e), login: logins[e._id] || null })),
    bookings: bookings.map(forAdmin),
    accounts: byId(clients, c => ({ name: c.name, phone: c.phone, createdAt: c.createdAt, lastSignIn: c.lastSignIn, verified: true, verifiedAt: c.verifiedAt })),
    userFlags: byId(blocks, b => ({ blocked: true, ...plain(b) })),
    applications: applications.map(({ _id, pw, ...a }) => ({ ref: _id, ...a })),
    messages: messages.map(({ _id, ...m }) => ({ ref: _id, ...m })),
    notify: waitlist.map(({ _id, ...n }) => ({ id: String(_id), ...n })),
    subscribers: subscribers.map(({ _id, ...s }) => ({ email: _id, ...s })),
    posts: posts.map(({ _id, ...p }) => ({ id: _id, ...p })), postEdits: byId(guides, plain), serviceEdits: byId(services, plain),
    admins: admins.map(a => ({ email: a._id, name: a.name, active: !!a.pw, lastSignIn: a.lastSignIn })),
    audit: audit.map(plain)
  };
  for (const s of schedules) out['schedule:' + s._id] = plain(s);
  return out;
}
