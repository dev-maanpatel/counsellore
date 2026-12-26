// Payments. NEXT STEP: Razorpay goes in here: createOrder(), verify() with the signature check, refund(), webhook.
// The rest of the site only calls these functions, so nothing else changes when it is connected.
import { config } from './config.js';
import { Fail } from './http.js';
import { token } from './security.js';

/** 'demo' (test mode, no money moves), 'razorpay' (later), or 'none': bookings stay paused. */
export const paymentMode = () => (config.demo ? 'demo' : 'none');

const notReady = () => new Fail(503, 'not_ready', 'Online payment is not available right now. Please message us on WhatsApp to book.');

/** What the browser needs to pay for a held booking. */
export async function createOrder(booking) {
  if (paymentMode() === 'demo') return { mode: 'demo', amount: booking.fee * 100 };
  throw notReady();
}
/** Check a payment really happened. Returns { paymentId, method, paidAt, mode }. */
export async function verify(booking, input) {
  if (paymentMode() === 'demo') return { paymentId: 'demo_' + token(9), method: 'Test payment', paidAt: new Date().toISOString(), mode: 'demo' };
  throw notReady();
}
/** Send the fee back. Only return once the payment provider has accepted the refund. */
export async function refund(booking) {
  if (booking.payment?.mode === 'demo') return { refundId: 'demo_' + token(9) };
  throw new Fail(503, 'not_ready', 'Refunds are not connected yet.');
}
