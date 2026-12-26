import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { config } from './config.js';

const scrypt = promisify(crypto.scrypt);
const COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

/* ---------- Passwords (scrypt, random salt) ---------- */
export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const h = await scrypt(password, salt, 32, COST);
  return 's1$' + salt.toString('base64') + '$' + h.toString('base64');
}
let dummy;
/** Takes the same time whether or not the account exists, so sign-in does not reveal which emails are registered. */
export async function checkPassword(password, stored) {
  const known = typeof stored === 'string' && stored.startsWith('s1$');
  const rec = known ? stored : (dummy ||= await hashPassword(crypto.randomUUID()));
  const [, salt, hash] = rec.split('$');
  const want = Buffer.from(hash, 'base64');
  const got = await scrypt(password, Buffer.from(salt, 'base64'), 32, COST);
  return crypto.timingSafeEqual(got, want) && known;
}

/* ---------- Tokens and hashes ---------- */
export const token = (bytes = 32) => crypto.randomBytes(bytes).toString('base64url');
export const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
export const same = (a, b) => { const x = Buffer.from(sha(a)), y = Buffer.from(sha(b)); return crypto.timingSafeEqual(x, y); };
const key = use => Buffer.from(crypto.hkdfSync('sha256', config.secret, 'counsellore', use, 32));
export const hmac = (use, s) => crypto.createHmac('sha256', key(use)).update(String(s)).digest('hex');
export const sixDigits = () => String(crypto.randomInt(100000, 1000000));
/** Readable reference such as BK7F3K9QX2 (no 0/O or 1/I). */
export function refId(prefix, n = 8) {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return prefix + Array.from({ length: n }, () => abc[crypto.randomInt(abc.length)]).join('');
}

/* ---------- Encryption at rest (AES-256-GCM) for documents and authenticator keys ---------- */
export function seal(use, data) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key(use), iv);
  const body = Buffer.concat([c.update(data), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]);
}
export function open(use, sealed) {
  const b = Buffer.from(sealed), d = crypto.createDecipheriv('aes-256-gcm', key(use), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]);
}

/* ---------- Authenticator app codes (TOTP, RFC 6238) ---------- */
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function newTotpSecret() {
  let bits = '';
  for (const b of crypto.randomBytes(20)) bits += b.toString(2).padStart(8, '0');
  return bits.match(/.{5}/g).map(x => B32[parseInt(x, 2)]).join('');
}
export function totpAt(secret, step) {
  const bits = Array.from(secret, c => B32.indexOf(c).toString(2).padStart(5, '0')).join('');
  const k = Buffer.from(bits.match(/.{8}/g).map(x => parseInt(x, 2)));
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac('sha1', k).update(msg).digest(), o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1000000).padStart(6, '0');
}
export const totpStep = () => Math.floor(Date.now() / 30000);
/** The matching time step, or 0. Steps at or before `last` were already used and are refused. */
export function checkTotp(secret, code, last = 0) {
  const now = totpStep();
  for (const s of [now, now - 1, now + 1]) if (s > last && same(totpAt(secret, s), code)) return s;
  return 0;
}
