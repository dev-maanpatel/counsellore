// The API. One function serves every /api/ address, on Vercel (api/index.js) and locally (tools/serve.mjs).
import { gzipSync } from 'node:zlib';
import { getDb } from './db.js';
import { configProblem } from './config.js';
import { Fail, readBody, checkSameSite } from './http.js';
import pub from './routes/public.js';
import auth from './routes/auth.js';
import bookings from './routes/bookings.js';
import admin from './routes/admin.js';

const routes = Object.entries({ ...pub, ...auth, ...bookings, ...admin }).map(([k, r]) => {
  const [method, path] = k.split(' '), names = [];
  const re = new RegExp('^' + path.replace(/\./g, '\\.').replace(/:(\w+)/g, (_, n) => { names.push(n); return '([^/]+)'; }) + '$');
  return { method, re, names, run: r.run || r, raw: r.raw || 0 };
});
/* Fixed paths win over ones with :parameters. */
routes.sort((a, b) => a.names.length - b.names.length);

async function body(req, max) {
  const b = await readBody(req, max);
  /* Some hosts read the request before us and leave the result on req.body. */
  if (!b.length && Number(req.headers['content-length']) > 0 && req.body != null) return Buffer.isBuffer(req.body) ? req.body : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body));
  return b;
}

export default async function handler(req, res) {
  const ctx = { req, cookies: [], params: {}, cache: '' };
  let status = 200, out;
  try {
    const url = new URL(req.url, 'http://x');
    const path = url.pathname.replace(/^\/api(?=\/|$)/, '').replace(/\/$/, '') || '/';
    ctx.query = url.searchParams;
    const method = req.method === 'HEAD' ? 'GET' : req.method;
    let route, m;
    for (const r of routes) if (r.method === method && (m = r.re.exec(path))) { route = r; break; }
    if (!route) throw new Fail(404, 'not_found', 'Not found.');
    try { route.names.forEach((n, i) => { ctx.params[n] = decodeURIComponent(m[i + 1]); }); } catch { throw new Fail(404, 'not_found', 'Not found.'); }
    if (method !== 'GET') {
      checkSameSite(req);
      const b = await body(req, route.raw || 1024 * 1024);
      if (route.raw) ctx.raw = b;
      else { try { ctx.body = b.length ? JSON.parse(b.toString('utf8')) : {}; } catch { throw new Fail(400, 'invalid', 'That could not be read. Try again.'); } }
      if (!route.raw && (typeof ctx.body !== 'object' || !ctx.body || Array.isArray(ctx.body))) throw new Fail(400, 'invalid', 'That could not be read. Try again.');
    }
    ctx.db = await getDb();
    out = await route.run(ctx);
  } catch (e) {
    ctx.cache = '';
    if (e instanceof Fail) { status = e.status; out = { error: e.code, message: e.message }; }
    else {
      /* Details go to the server log only. */
      console.error('[api]', req.method, String(req.url).split('?')[0], configProblem() || e);
      status = 500; out = { error: 'server', message: 'Something went wrong on our side. Try again in a minute.' };
    }
    /* A script that fails to load would stop the page: answer with one that says so instead. */
    if (/\/(boot|me)\.js$/.test(String(req.url).split('?')[0])) { status = 200; out = { script: 'CL.offline=true;' }; }
  }
  res.statusCode = status;
  res.setHeader('Cache-Control', ctx.cache || 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  if (ctx.cookies.length) res.setHeader('Set-Cookie', ctx.cookies);
  let data;
  if (out && out.script !== undefined) { res.setHeader('Content-Type', 'text/javascript; charset=utf-8'); data = Buffer.from(out.script); }
  else if (out && out.bytes) {
    data = out.bytes; res.setHeader('Content-Type', out.type);
    if (out.name) { res.setHeader('Content-Disposition', "inline; filename*=UTF-8''" + encodeURIComponent(out.name)); if (out.type !== 'application/pdf') res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox"); }
  } else { res.setHeader('Content-Type', 'application/json; charset=utf-8'); data = Buffer.from(JSON.stringify(out)); }
  if (!(out && out.bytes) && data.length > 1400) {
    res.setHeader('Vary', 'Accept-Encoding');
    if (/\bgzip\b/.test(req.headers['accept-encoding'] || '')) { data = gzipSync(data); res.setHeader('Content-Encoding', 'gzip'); }
  }
  res.setHeader('Content-Length', data.length);
  res.end(req.method === 'HEAD' ? undefined : data);
}
