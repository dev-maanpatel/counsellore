import { config } from './config.js';

/** An error whose message is safe to show to the visitor. */
export class Fail extends Error {
  constructor(status, code, message, data) { super(message); this.status = status; this.code = code; this.data = data; }
}

export async function readBody(req, max) {
  const len = Number(req.headers['content-length'] || 0);
  if (len > max) throw new Fail(413, 'too_large', 'That is too large to send.');
  const parts = []; let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > max) throw new Fail(413, 'too_large', 'That is too large to send.');
    parts.push(c);
  }
  return Buffer.concat(parts);
}

export function parseCookies(req) {
  const out = {};
  for (const p of String(req.headers.cookie || '').split(';')) {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = p.slice(i + 1).trim();
  }
  return out;
}

const isHttps = req => String(req.headers['x-forwarded-proto'] || '').split(',')[0] === 'https' || !!req.socket?.encrypted;
export const hostOf = req => String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
export const siteUrl = req => config.siteUrl || (isHttps(req) ? 'https://' : 'http://') + hostOf(req);

export function setCookie(ctx, name, value, { maxAge, readable } = {}) {
  let c = `${name}=${value}; Path=/; SameSite=Lax`;
  if (!readable) c += '; HttpOnly';
  if (isHttps(ctx.req)) c += '; Secure';
  if (maxAge !== undefined) c += `; Max-Age=${maxAge}`;
  ctx.cookies.push(c);
}

/** Visitor address. On Vercel x-real-ip is set by the platform and cannot be faked by the visitor. */
export const ipOf = req => String((process.env.VERCEL && req.headers['x-real-ip']) || req.socket?.remoteAddress || 'unknown');

/** Refuse changes sent from another website. Browsers cannot add x-cl across sites without our permission. */
export function checkSameSite(req) {
  if (req.headers['x-cl'] !== '1') throw new Fail(403, 'forbidden', 'This request was not allowed.');
  const origin = req.headers.origin;
  if (origin) {
    let host = ''; try { host = new URL(origin).host; } catch { /* refused below */ }
    if (host !== hostOf(req)) throw new Fail(403, 'forbidden', 'This request was not allowed.');
  }
}
