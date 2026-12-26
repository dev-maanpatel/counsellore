// Pictures (public) and application documents (private, encrypted).
import { Binary } from 'mongodb';
import { Fail } from './http.js';
import { token, seal, open } from './security.js';

const SIGN = [
  ['application/pdf', b => b.subarray(0, 5).toString('latin1') === '%PDF-'],
  ['image/jpeg', b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['image/png', b => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))],
  ['image/webp', b => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP']
];
/** The real type from the file's first bytes, never from its name. */
export const sniff = b => (SIGN.find(([, t]) => t(b)) || [''])[0];

/** Save a picture sent as a data: URL. Returns its public path. */
export async function savePicture(db, dataUrl, maxBytes) {
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(typeof dataUrl === 'string' ? dataUrl : '');
  const b = m && Buffer.from(m[1], 'base64');
  if (!b || sniff(b) !== 'image/jpeg') throw new Fail(400, 'invalid', 'That image could not be read. Try another one.');
  if (b.length > maxBytes) throw new Fail(400, 'invalid', 'That image is too large. Try a smaller one.');
  const _id = token(15);
  await db.collection('media').insertOne({ _id, type: 'image/jpeg', data: new Binary(b), at: new Date() });
  return 'api/media/' + _id;
}
export const isPicture = p => typeof p === 'string' && /^api\/media\/[\w-]{20}$/.test(p);
export const dropPicture = (db, p) => (isPicture(p) ? db.collection('media').deleteOne({ _id: p.slice(10) }) : null);

/** Keep an uploaded document for a day; submitting the application makes it permanent. */
export async function saveDocument(db, bytes, name) {
  const type = sniff(bytes);
  if (!type) throw new Fail(400, 'invalid', 'Upload a PDF or a photo (JPG, PNG or WebP).');
  const _id = token(24);
  await db.collection('files').insertOne({ _id, name, type, size: bytes.length, data: new Binary(seal('files', bytes)), at: new Date(), expiresAt: new Date(Date.now() + 86400000) });
  return { id: _id, name, size: bytes.length };
}
export async function readDocument(db, id) {
  const f = await db.collection('files').findOne({ _id: id });
  if (!f) throw new Fail(404, 'not_found', 'That document could not be found.');
  return { name: f.name, type: f.type, bytes: open('files', f.data.value()) };
}
