import { Link, Outlet, useOutletContext } from 'react-router';
import { AppShell } from '@/components/layout/AppShell';
import { useBodyClass } from '@/hooks/usePage';
import { useStored } from '@/hooks/useStore';
import { bookingsForEmail, bookingState } from '@/services/bookings';
import type { Session } from '@/types';

export const useSession = () => useOutletContext<Session>();

export function Component() {
  useBodyClass('app');
  const session = useSession();
  const upcoming = useStored(() => bookingsForEmail(session.email)).filter((b) => bookingState(b) === 'upcoming');
  return (
    <AppShell
      label="Account"
      tag="Client account"
      nav={[
        {
          to: '/account',
          end: true,
          label: 'Consultations',
          icon: 'calendar',
          badge: upcoming.length ? `${upcoming.length} upcoming` : undefined,
        },
        { to: '/account/invoices', label: 'Invoices', icon: 'invoice' },
        { to: '/account/profile', label: 'Profile & settings', icon: 'user' },
        { to: '/experts', label: 'Find an expert', icon: 'search' },
        { to: '/contact', label: 'Help', icon: 'help' },
      ]}
      action={
        <Link to="/experts" className="btn btn-white cta-side">
          Book a new consultation
        </Link>
      }
      user={{ name: session.name || session.email, detail: session.email }}
    >
      <Outlet context={session} />
    </AppShell>
  );
}
