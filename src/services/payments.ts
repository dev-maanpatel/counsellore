import type { Payment } from '@/types';

/**
 * INTEGRATION POINT: simulated payment. On the live site ask the server to create a Razorpay order,
 * open Razorpay Checkout, and resolve once the server has verified the signature.
 */
export async function pay(): Promise<Payment> {
  await new Promise((resolve) => setTimeout(resolve, 1100));
  return {
    paymentId: `pay_${Math.random().toString(36).slice(2, 16)}`,
    method: 'Razorpay',
    paidAt: new Date().toISOString(),
  };
}
