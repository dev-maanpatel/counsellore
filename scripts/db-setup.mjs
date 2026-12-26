// npm run db:setup : checks the connection and adds indexes and the starting team. Safe to run again.
import path from 'node:path'; import { fileURLToPath } from 'node:url';
try { process.loadEnvFile(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.env')); } catch { /* use the environment */ }
const { getDb, setup, closeDb } = await import('../server/db.js');
try {
  const db = await getDb(); await setup(db, true);
  console.log(`Connected to "${db.databaseName}". Professionals: ${await db.collection('experts').countDocuments()}. Admins: ${await db.collection('admins').countDocuments()}.`);
} catch (e) { console.error('Could not set up the database:', e.message); process.exitCode = 1; }
await closeDb();
