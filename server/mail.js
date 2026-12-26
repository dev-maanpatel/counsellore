// Email, used for the admin sign-in code. Works with any mailbox that allows SMTP; Gmail is the default.
// Gmail needs an App Password (Google Account > Security > 2-Step Verification > App passwords), not the normal password.
import nodemailer from 'nodemailer';
import { config } from './config.js';
import { Fail } from './http.js';

export const mailReady = () => !!(config.mail.user && config.mail.pass);

export function mailer() {
  const m = config.mail, local = m.host === '127.0.0.1';
  return nodemailer.createTransport({ host: m.host, port: m.port, secure: m.port === 465, requireTLS: m.port !== 465 && !local, auth: { user: m.user, pass: m.pass },
    connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000 });
}

/** Codes are never returned to the browser or written to a log. */
export async function sendAdminCode(to, code) {
  const t = mailer();
  try {
    await t.sendMail({ from: { name: 'Counsellore', address: config.mail.user }, to, subject: 'Your Counsellore admin sign-in code',
      text: `Your admin sign-in code is ${code}\n\nIt works for 10 minutes. Do not share it with anyone.\nIf you did not try to sign in, change your admin password now.`,
      html: `<div style="font-family:Arial,sans-serif;color:#0f1a18;max-width:440px"><p>Your Counsellore admin sign-in code is</p><p style="font-size:32px;font-weight:700;letter-spacing:6px;color:#06443d;margin:12px 0">${code}</p><p>It works for 10 minutes. Do not share it with anyone.</p><p style="color:#5b6b68;font-size:13px">If you did not try to sign in, change your admin password now.</p></div>` });
  } catch (e) {
    console.error('[email] the admin code was not sent:', e.code || 'error', e.responseCode || '');
    throw new Fail(502, 'not_sent', 'We could not email the code. Try again in a minute.');
  } finally { t.close(); }
}
