// npm run create-admin -- you@example.com "Your name"
// Prints a one-time link to choose the password. Run it again with the same email if you lose your
// password or phone: it also disconnects the old authenticator app.
import path from 'node:path'; import { fileURLToPath } from 'node:url';
try { process.loadEnvFile(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.env')); } catch { /* use the environment */ }
const { getDb, closeDb } = await import('../server/db.js');
const { token, sha } = await import('../server/security.js');
const { email: checkEmail } = await import('../server/validate.js');
try {
  const email = checkEmail(process.argv[2]), name = (process.argv[3] || 'Admin').slice(0, 80), db = await getDb(), t = token();
  await db.collection('admins').updateOne({ _id: email }, { $set: { totpLast: null, ...(process.argv[3] ? { name } : {}) }, $unset: { pw: '', totp: '' }, $setOnInsert: { createdAt: new Date().toISOString(), ...(process.argv[3] ? {} : { name }) } }, { upsert: true });
  await db.collection('sessions').deleteMany({ subject: 'admin:' + email });
  await db.collection('tickets').deleteMany({ subject: email, kind: { $in: ['setup-admin', 'admin-2fa'] } });
  await db.collection('tickets').insertOne({ _id: sha(t), kind: 'setup-admin', subject: email, expiresAt: new Date(Date.now() + 86400000) });
  console.log(`\nOpen this link within 24 hours to choose your password:\n\n${process.env.SITE_URL || 'http://localhost:5173'}/login.html#setup=${t}\n`);
} catch (e) { console.error('Could not create the admin:', e.message); process.exitCode = 1; }
await closeDb();
