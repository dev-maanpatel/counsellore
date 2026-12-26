// Settings read from environment variables (.env locally, Project Settings > Environment Variables on Vercel).
// Read on use, not at import, so tests can set them.
const env = k => (process.env[k] || '').trim();

export const config = {
  get mongoUri() { return env('MONGODB_URI'); },
  get dbName() { return env('MONGODB_DB') || 'counsellore'; },
  /** Protects one-time codes, uploaded documents and admin authenticator keys. Never change it once live. */
  get secret() { return env('APP_SECRET'); },
  get siteUrl() { return env('SITE_URL').replace(/\/+$/, ''); },
  get live() { return env('VERCEL_ENV') === 'production' || env('NODE_ENV') === 'production'; },
  /** BizChatAPI (WhatsApp) */
  get whatsapp() {
    return { url: (env('BIZCHAT_API_URL') || 'https://bizchatapi.in/api').replace(/\/+$/, ''), vendor: env('BIZCHAT_VENDOR_UID'), token: env('BIZCHAT_API_TOKEN'), from: env('BIZCHAT_FROM_PHONE_ID'),
      otpTemplate: env('BIZCHAT_OTP_TEMPLATE') || 'cllp_otp', otpLanguage: env('BIZCHAT_OTP_LANGUAGE') || 'en_US' };
  },
  /** The mailbox that sends the admin sign-in code */
  get mail() { return { host: env('SMTP_HOST') || 'smtp.gmail.com', port: +env('SMTP_PORT') || 465, user: env('SMTP_USER'), pass: env('SMTP_PASS').replace(/\s+/g, '') }; },
  /** Test mode: payments are pretend. Always off on the live site, whatever is set. */
  get demo() { return env('DEMO_MODE') === 'true' && !this.live; }
};

export function configProblem() {
  if (!config.mongoUri) return 'MONGODB_URI is not set';
  if (config.secret.length < 32) return 'APP_SECRET is not set, or is shorter than 32 characters';
  return '';
}
