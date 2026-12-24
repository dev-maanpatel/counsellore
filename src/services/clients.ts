import { getAccounts, getUserFlags } from '@/services/accounts';
import { getBookings, isRefunded } from '@/services/bookings';
import type { Booking, UserFlag } from '@/types';

export interface ClientRecord {
  email: string;
  name: string;
  phone: string;
  createdAt: string;
  lastSignIn?: string;
  hasAccount: boolean;
  verified: boolean;
  verifiedAt?: string;
  flag?: UserFlag;
  bookings: Booking[];
  /** Total paid, net of refunds. */
  spent: number;
}

/** Everyone who has an account or has booked, merged by email. Newest first. */
export function getClients(): ClientRecord[] {
  const flags = getUserFlags();
  const map = new Map<string, ClientRecord>();
  Object.entries(getAccounts()).forEach(([email, a]) => {
    const { name, phone, createdAt, lastSignIn, verified, verifiedAt } = a;
    map.set(email, {
      email,
      name,
      phone,
      createdAt,
      lastSignIn,
      verified,
      verifiedAt,
      hasAccount: true,
      flag: flags[email],
      bookings: [],
      spent: 0,
    });
  });
  getBookings().forEach((b) => {
    const { email, name, phone } = b.client;
    const client = map.get(email) ?? {
      email,
      name,
      phone,
      createdAt: b.createdAt,
      hasAccount: false,
      verified: false,
      flag: flags[email],
      bookings: [],
      spent: 0,
    };
    client.bookings.push(b);
    if (b.payment && !isRefunded(b)) client.spent += b.fee;
    client.name ||= name;
    client.phone ||= phone;
    map.set(email, client);
  });
  return [...map.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
