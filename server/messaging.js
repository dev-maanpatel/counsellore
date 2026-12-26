// WhatsApp messages through BizChatAPI. The keys come from environment variables (see .env.example).
// One-time codes are only ever sent to WhatsApp: they are never returned to the browser or written to a log.
import { config } from './config.js';
import { Fail } from './http.js';

export const messagingReady = () => !!(config.whatsapp.vendor && config.whatsapp.token);

/** Called before looking up an account, so the answer is the same whether or not it exists. */
export function checkMessaging() {
  if (messagingReady()) return;
  console.error('[whatsapp] BIZCHAT_VENDOR_UID and BIZCHAT_API_TOKEN are not set');
  throw new Fail(503, 'not_ready', 'We cannot send WhatsApp codes right now. Please message us on WhatsApp and we will help.');
}

/**
 * Send an approved template. BizChatAPI answers HTTP 200 even when it refuses, so `result` decides.
 * "success" means WhatsApp accepted the message, not that it has reached the phone.
 */
export async function sendTemplate(phone, template, language, fields) {
  checkMessaging();
  const w = config.whatsapp;
  const body = { phone_number: phone.replace(/\D/g, ''), template_name: template, template_language: language, ...fields };
  if (w.from) body.from_phone_number_id = w.from;
  let status = 0, out = {};
  try {
    const res = await fetch(`${w.url}/${encodeURIComponent(w.vendor)}/contact/send-template-message`, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(12000),
      headers: { Authorization: 'Bearer ' + w.token, 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
    status = res.status;
    out = await res.json();
  } catch (e) { out = { message: e.name === 'TimeoutError' ? 'no answer in 12 seconds' : 'no usable answer' }; }
  if (status >= 200 && status < 300 && out?.result === 'success') return out.data || {};
  /* The reason, for the owner. Long numbers (phones, codes) are hidden. */
  const reason = String(out?.message || 'unknown').slice(0, 300).replace(/\d{5,}/g, '#');
  console.error('[whatsapp]', template, 'was not sent. HTTP', status, '-', reason);
  throw Object.assign(new Fail(502, 'not_sent', 'We could not send the WhatsApp code. Check the number and try again in a minute.'), { reason });
}

/** Send a 6-digit code. WhatsApp's authentication templates need it twice: in the text and in the "Copy code" button. */
export const sendCode = (phone, code) => sendTemplate(phone, config.whatsapp.otpTemplate, config.whatsapp.otpLanguage, { field_1: code, button_0: code });
