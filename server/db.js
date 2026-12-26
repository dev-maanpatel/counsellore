import { MongoClient } from 'mongodb';
import { config, configProblem } from './config.js';
import { EXPERTS, SETTINGS } from './seed.js';

let ready = null, client = null;
const SCHEMA = 1;

/** One shared connection per server instance. */
export function getDb() {
  if (!ready) {
    ready = (async () => {
      const p = configProblem(); if (p) throw new Error('Setup: ' + p);
      client = new MongoClient(config.mongoUri, { maxPoolSize: 10, serverSelectionTimeoutMS: 8000, retryWrites: true, ignoreUndefined: true });
      await client.connect();
      const db = client.db(config.dbName);
      await setup(db);
      return db;
    })().catch(e => { ready = null; client?.close().catch(() => {}); throw e; });
  }
  return ready;
}
export async function closeDb() { if (client) await client.close(); client = ready = null; }

/** Indexes and starting data. Safe to run again: nothing that exists is changed. */
export async function setup(db, force) {
  const meta = db.collection('meta');
  if (!force && (await meta.findOne({ _id: 'schema' }))?.version === SCHEMA) return;
  const ttl = { expireAfterSeconds: 0 };
  await Promise.all([
    db.collection('sessions').createIndexes([{ key: { expiresAt: 1 }, ...ttl }, { key: { subject: 1 } }]),
    db.collection('otps').createIndex({ expiresAt: 1 }, ttl),
    db.collection('rates').createIndex({ expiresAt: 1 }, ttl),
    db.collection('tickets').createIndex({ expiresAt: 1 }, ttl),
    db.collection('files').createIndex({ expiresAt: 1 }, ttl),
    db.collection('slots').createIndexes([{ key: { expiresAt: 1 }, ...ttl }, { key: { date: 1 } }]),
    db.collection('bookings').createIndexes([
      { key: { clientId: 1, date: -1 } }, { key: { expertId: 1, date: -1 } }, { key: { createdAt: -1 } }, { key: { purgeAt: 1 }, ...ttl },
      { key: { invoiceNo: 1 }, unique: true, partialFilterExpression: { invoiceNo: { $type: 'string' } } }
    ]),
    db.collection('clients').createIndex({ cid: 1 }, { unique: true }),
    db.collection('pros').createIndex({ expertId: 1 }, { unique: true }),
    db.collection('applications').createIndexes([{ key: { email: 1 } }, { key: { submittedAt: -1 } }]),
    db.collection('messages').createIndex({ at: -1 }),
    db.collection('audit').createIndex({ at: -1 }),
    db.collection('posts').createIndex({ status: 1, iso: -1 })
  ]);
  await db.collection('experts').bulkWrite(EXPERTS.map(e => ({ updateOne: { filter: { _id: e._id }, update: { $setOnInsert: e }, upsert: true } })));
  await db.collection('settings').updateOne({ _id: 'main' }, { $setOnInsert: SETTINGS }, { upsert: true });
  await meta.updateOne({ _id: 'schema' }, { $set: { version: SCHEMA } }, { upsert: true });
}
