import { Navigate, Outlet, useLocation } from 'react-router';
import { loginPath } from '@/config/links';
import { useStored } from '@/hooks/useStore';
import { getSession } from '@/services/session';
import type { Session } from '@/types';

/** Sends anyone not signed in with this role to the sign-in page, and back here afterwards. */
export function RequireSession({ role }: { role: Session['role'] }) {
  const session = useStored(getSession);
  const { pathname, search } = useLocation();
  if (session?.role !== role) return <Navigate to={loginPath(pathname + search, role === 'pro')} replace />;
  return <Outlet context={session} />;
}
