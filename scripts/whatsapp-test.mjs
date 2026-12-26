// npm run whatsapp:test -- 9876543210 : sends one sample code to your own WhatsApp, to check the BizChatAPI keys.
import path from 'node:path'; import { fileURLToPath } from 'node:url';
try { process.loadEnvFile(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.env')); } catch { /* use the environment */ }
const { sendCode } = await import('../server/messaging.js');
const { phone } = await import('../server/validate.js');
const { sixDigits } = await import('../server/security.js');
try { const to = phone(process.argv[2]); await sendCode(to, sixDigits()); console.log(`BizChatAPI accepted the message. Check WhatsApp on ${to}.`); }
catch (e) { console.error('Not sent:', e.reason || e.message); process.exitCode = 1; }
