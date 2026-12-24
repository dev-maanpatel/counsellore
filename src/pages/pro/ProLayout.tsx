import { Link, Navigate, Outlet, useOutletContext } from 'react-router';
import { AppShell } from '@/components/layout/AppShell';
import { loginPath } from '@/config/links';
import { PROFESSIONS } from '@/data/professions';
import { useBodyClass } from '@/hooks/usePage';
import { useStoreVersion } from '@/hooks/useStore';
import { bookingState, bookingsForExpert } from '@/services/bookings';
import { getExpert } from '@/services/experts';
import type { Expert, Session } from '@/types';

export const useExpert = () => useOutletContext<Expert>();

export function Component() {
  useStoreVersion();
  useBodyClass('app page-pro-dashboard');
  const session = useOutletContext<Session>();
  const expert = getExpert(session.expertId);
  if (!expert) return <Navigate to={loginPath(undefined, true)} replace />;
  const upcoming = bookingsForExpert(expert.id).filter((b) => bookingState(b) === 'upcoming').length;
  return (
    <AppShell
      label="Dashboard"
      tag="Professional"
      ink
      nav={[
        {
          to: '/pro-dashboard',
          end: true,
          label: 'Appointments',
          icon: 'clock',
          badge: upcoming ? `${upcoming} upcoming` : undefined,
        },
        { to: '/pro-dashboard/schedule', label: 'My schedule', icon: 'calendar' },
        { to: '/pro-dashboard/profile', label: 'Public profile', icon: 'user' },
        { to: `/experts?q=${encodeURIComponent(expert.name)}`, label: 'See your listing', icon: 'external' },
      ]}
      action={
        <Link to="/pro-dashboard/schedule" className="btn btn-white cta-side">
          Open new slots
        </Link>
      }
      user={{ name: expert.name, detail: `${PROFESSIONS[expert.role].body} verified`, photo: expert.photo }}
    >
      <Outlet context={expert} />
    </AppShell>
  );
}
