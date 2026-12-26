// Checks that the mailbox in .env accepts the sign-in. Sends nothing.
import path from 'node:path'; import { fileURLToPath } from 'node:url';
try { process.loadEnvFile(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.env')); } catch { /* use the environment */ }
const { mailer, mailReady } = await import('../server/mail.js');
if (!mailReady()) { console.error('SMTP_USER aur SMTP_PASS .env mein nahi hain.'); process.exit(1); }
const t = mailer();
try { await t.verify(); console.log('  OK: Gmail ne login maan liya. Admin OTP ab email par aayega.'); }
catch (e) { console.error(e.code === 'EAUTH' ? '  Gmail ne mana kiya: App Password galat hai, ya kisi doosre Gmail account ka hai.' : '  Gmail se connect nahi hua: ' + (e.code || 'error')); process.exitCode = 1; }
t.close();
