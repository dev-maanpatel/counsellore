import { uid } from '@/lib/format';

/**
 * One-time codes, by WhatsApp or email.
 *
 * INTEGRATION POINT: no message is sent in this build. The code is made in the browser and shown on
 * screen, marked as a demo. On the live site sendOtp() asks the server to send the code and returns
 * only a reference, and verifyOtp() posts the reference and code back. The browser must never see
 * the real code.
 */
const TTL = 10 * 60 * 1000;
const MAX_TRIES = 5;

interface Pending {
  code: string;
  expires: number;
  tries: number;
}
const pending = new Map<string, Pending>();

export interface OtpSent {
  ref: string;
  /** Only in this demo build. */
  demoCode?: string;
}
export type OtpResult = { ok: true } | { ok: false; reason: 'wrong' | 'expired' | 'locked'; left: number };

export async function sendOtp(): Promise<OtpSent> {
  await new Promise((resolve) => setTimeout(resolve, 500));
  const [n = 0] = crypto.getRandomValues(new Uint32Array(1));
  const code = String(100_000 + (n % 900_000));
  const ref = uid('OTP');
  pending.set(ref, { code, expires: Date.now() + TTL, tries: 0 });
  return { ref, demoCode: code };
}

export async function verifyOtp(ref: string, code: string): Promise<OtpResult> {
  const p = pending.get(ref);
  if (!p || Date.now() > p.expires) return { ok: false, reason: 'expired', left: 0 };
  if (p.tries >= MAX_TRIES) return { ok: false, reason: 'locked', left: 0 };
  p.tries++;
  if (code === p.code) {
    pending.delete(ref);
    return { ok: true };
  }
  const left = MAX_TRIES - p.tries;
  return { ok: false, reason: left ? 'wrong' : 'locked', left };
}
