import { Navigate, Outlet, useLocation, useOutletContext } from 'react-router';
import { AppShell } from '@/components/layout/AppShell';
import { useBodyClass } from '@/hooks/usePage';
import { useStoreVersion } from '@/hooks/useStore';
import { getApplications } from '@/services/applications';
import { logAction } from '@/services/audit';
import { bookingsToday } from '@/services/bookings';
import { getMessages } from '@/services/inbox';
import { getAdminSession, signOutAdmin } from '@/services/session';
import type { AdminSession } from '@/types';

/** The signed-in admin. */
export const useAdmin = () => useOutletContext<AdminSession>();

export function Component() {
  useStoreVersion();
  useBodyClass('app admin');
  const { pathname } = useLocation();
  const admin = getAdminSession();
  if (!admin) return <Navigate to={`/admin/login?next=${encodeURIComponent(pathname)}`} replace />;

  const count = (n: number, word: string) => (n ? `${n} ${word}` : undefined);
  const callsToday = bookingsToday().length;
  const applications = getApplications().filter((a) => a.status === 'pending').length;
  const messages = getMessages().filter((m) => m.status === 'new').length;
  return (
    <AppShell
      label="Admin"
      tag="Admin"
      ink
      nav={[
        { to: '/admin', end: true, label: 'Overview', icon: 'grid' },
        { to: '/admin/appointments', label: 'Appointments', icon: 'calendar', badge: count(callsToday, 'today') },
        {
          to: '/admin/professionals',
          label: 'Professionals',
          icon: 'badgeCheck',
          badge: count(applications, 'new'),
          alert: true,
        },
        { to: '/admin/clients', label: 'Clients', icon: 'users' },
        { to: '/admin/insights', label: 'Insights', icon: 'article' },
        { to: '/admin/services', label: 'Services', icon: 'briefcase' },
        { to: '/admin/inbox', label: 'Inbox', icon: 'inbox', badge: count(messages, 'new'), alert: true },
        { to: '/admin/payments', label: 'Payments', icon: 'payments' },
        { to: '/admin/settings', label: 'Settings', icon: 'settings' },
        { to: '/admin/activity', label: 'Activity log', icon: 'activity' },
      ]}
      action={
        <a href="/" className="btn btn-white cta-side" target="_blank" rel="noopener">
          Open the website
        </a>
      }
      user={{ name: admin.name || 'Admin', detail: admin.email }}
      onSignOut={() => {
        logAction('Signed out');
        signOutAdmin();
      }}
    >
      <Outlet context={admin} />
    </AppShell>
  );
}
