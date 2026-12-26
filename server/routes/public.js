import { Fail } from '../http.js';
import * as v from '../validate.js';
import { limitIp, blocked, currentUser, currentAdmin, clearCookies } from '../guard.js';
import { boot, clientView, proView, adminView } from '../views.js';
import { saveDocument } from '../media.js';
import { refId, hashPassword } from '../security.js';
import { istYmd } from '../time.js';

/** JSON inside a script: escape anything that could end the script early. */
const asScript = (data, extra = '') => `CL.hydrate(${JSON.stringify(data).replace(/[<\u2028\u2029]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))});${extra}`;

/** Data for whoever is signed in. ?admin=1 adds the admin's data (admin pages only ask for it). */
async function me(ctx) {
  if (ctx.query.get('admin') === '1') {
    const a = await currentAdmin(ctx);
    if (!a) clearCookies(ctx, 'admin');
    return a ? adminView(ctx.db, a) : { adminSession: null };
  }
  const u = await currentUser(ctx);
  if (!u) { clearCookies(ctx, 'user'); return { session: null }; }
  return u.role === 'client' ? clientView(ctx.db, u.client) : proView(ctx.db, u);
}

const DOCS = ['Membership certificate', 'PAN card', 'Bank account proof', 'Certificate of practice', 'GST certificate'];
const NEEDED = DOCS.slice(0, 3);

export default {
  'GET /health': async ctx => { await ctx.db.command({ ping: 1 }); return { ok: true }; },
  'GET /boot.js': async ctx => {
    ctx.cache = 'public, max-age=0, s-maxage=10, stale-while-revalidate=50';
    return { script: asScript(await boot(ctx.db)) };
  },
  'GET /me.js': async ctx => {
    /* Never hand personal data to a script tag on another website. */
    const site = ctx.req.headers['sec-fetch-site'];
    if (site && site !== 'same-origin') throw new Fail(403, 'forbidden', 'Not allowed.');
    return { script: asScript(await me(ctx)) };
  },
  'GET /me': async ctx => me(ctx),
  'GET /posts/:id': async ctx => {
    const id = v.id(ctx.params.id, 'article');
    const p = await ctx.db.collection('posts').findOne({ _id: id }) || await ctx.db.collection('guides').findOne({ _id: id });
    const admin = p && p.status !== 'published' ? await currentAdmin(ctx) : null;
    if (!p || (p.status !== 'published' && !admin)) throw new Fail(404, 'not_found', 'This article is not available.');
    return { body: p.body || '' };
  },
  'GET /media/:id': async ctx => {
    const m = await ctx.db.collection('media').findOne({ _id: v.id(ctx.params.id, 'picture') });
    if (!m) throw new Fail(404, 'not_found', 'Not found.');
    ctx.cache = 'public, max-age=31536000, immutable';
    return { bytes: Buffer.from(m.data.value()), type: m.type };
  },

  'POST /contact': async ctx => {
    const b = ctx.body;
    const doc = { at: new Date().toISOString(), status: 'new', who: v.oneOf(b.who, ['Client', 'Professional', 'Other'], 'who you are'), name: v.text(b.name, 'your name', { max: 100 }), email: v.email(b.email),
      phone: b.phone ? v.phone(b.phone) : '', topic: v.text(b.topic, 'a topic', { max: 120 }), message: v.text(b.message, 'your message', { min: 10, max: 4000, lines: true }) };
    await limitIp(ctx, 'contact', 8, 60, 'You have sent several messages already. Try again in an hour.');
    const _id = refId('MSG'); await ctx.db.collection('messages').insertOne({ _id, ...doc });
    return { ref: _id };
  },
  'POST /subscribe': async ctx => {
    const e = v.email(ctx.body.email);
    await limitIp(ctx, 'subscribe', 10, 60);
    await ctx.db.collection('subscribers').updateOne({ _id: e }, { $setOnInsert: { at: new Date().toISOString(), source: 'Insights' } }, { upsert: true });
    return { ok: true };
  },
  'POST /notify': async ctx => {
    const expertId = v.id(ctx.body.expertId, 'expert'), phone = v.phone(ctx.body.phone);
    await limitIp(ctx, 'notify', 15, 60);
    if (!(await ctx.db.collection('experts').findOne({ _id: expertId, status: 'active' }))) throw new Fail(404, 'not_found', 'That expert could not be found.');
    await ctx.db.collection('waitlist').updateOne({ _id: expertId + '|' + phone.replace(/\D/g, '') }, { $setOnInsert: { expertId, phone, at: new Date().toISOString() } }, { upsert: true });
    return { phone };
  },

  /* Documents are sent one at a time (Vercel accepts at most 4.5 MB per request). */
  'POST /applications/document': { raw: 4 * 1024 * 1024, run: async ctx => {
    await limitIp(ctx, 'upload', 40, 60, 'Too many uploads. Try again in an hour.');
    return saveDocument(ctx.db, ctx.raw, v.text(ctx.query.get('name') || 'document', 'the file name', { max: 120 }));
  } },
  'POST /applications': async ctx => {
    const b = ctx.body, db = ctx.db;
    const sp = v.specialisations(b.specialisations, b.subs);
    const app = {
      status: 'pending', submittedAt: new Date().toISOString(), profession: v.oneOf(b.profession, ['ca', 'cs', 'lawyer'], 'your profession'),
      name: v.text(b.name, 'your full name', { max: 100 }), membership: v.text(b.membership, 'your membership number', { max: 40 }), email: v.email(b.email), phone: v.phone(b.phone), dob: v.ymd(b.dob, 'your date of birth'),
      bio: v.text(b.bio, 'your bio', { min: 40, max: 1200, lines: true }), years: v.oneOf(b.years, ['0–2', '3–5', '6–10', '10+'], 'your years in practice'), languages: v.text(b.languages, 'your languages', { max: 120 }),
      specialisations: sp.majors, subs: sp.subs, gstin: v.gstin(b.gstin)
    };
    if (app.dob > istYmd(Date.now() - 18 * 365.25 * 86400000)) throw new Fail(400, 'invalid', 'Check your date of birth.');
    const pass = v.password(b.password);
    const docs = Array.isArray(b.documents) ? b.documents.slice(0, DOCS.length) : [];
    if (NEEDED.some(t => !docs.some(d => d && d.type === t)) || (app.gstin && !docs.some(d => d && d.type === 'GST certificate'))) throw new Fail(400, 'invalid', 'Upload all the required documents.');
    await limitIp(ctx, 'apply', 10, 60);
    if (await blocked(db, app.email) || await db.collection('pros').findOne({ _id: app.email }) || await db.collection('applications').findOne({ email: app.email, status: 'pending' }))
      throw new Fail(409, 'exists', 'We already have an application or a professional account for this email.');
    app.documents = [];
    for (const d of docs) {
      const type = v.oneOf(d?.type, DOCS, 'a document type');
      const f = await db.collection('files').findOne({ _id: v.id(d.id, 'document'), expiresAt: { $ne: null } }, { projection: { name: 1, size: 1 } });
      if (!f) throw new Fail(400, 'invalid', 'Upload your documents again.');
      app.documents.push({ type, id: f._id, name: f.name, size: f.size });
    }
    app.pw = await hashPassword(pass);
    const _id = refId('APP');
    await db.collection('applications').insertOne({ _id, ...app });
    await db.collection('files').updateMany({ _id: { $in: app.documents.map(d => d.id) } }, { $set: { expiresAt: null, application: _id } });
    return { ref: _id };
  }
};
