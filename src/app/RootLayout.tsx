import { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { ScrollManager } from '@/components/layout/ScrollManager';
import { useStoreVersion } from '@/hooks/useStore';
import { BookingProvider } from '@/providers/BookingProvider';
import { ConfirmProvider } from '@/providers/ConfirmProvider';
import { ToastProvider } from '@/providers/ToastProvider';
import { enforceAccess, signOut } from '@/services/session';

/** Around every page: messages, dialogs, scroll position and session checks. */
export function RootLayout() {
  const { pathname, hash, state } = useLocation();
  const navigate = useNavigate();
  const storeVersion = useStoreVersion();

  /* Ends the session of someone suspended or blocked in the admin portal, also from another tab. */
  useEffect(enforceAccess, [storeVersion]);

  const leaving = !!(state as { signOut?: boolean } | null)?.signOut;
  useEffect(() => {
    if (!leaving) return;
    signOut();
    void navigate(pathname, { replace: true, state: null });
  }, [leaving, navigate, pathname]);

  /* Shortcut: add #admin to any address. */
  useEffect(() => {
    if (hash === '#admin') void navigate('/admin/login');
  }, [hash, navigate]);

  const isApp = /^\/(account|pro-dashboard|admin)(\/|$)/.test(pathname);
  return (
    <ToastProvider>
      <ConfirmProvider>
        <BookingProvider>
          <Outlet />
          {!isApp && <div className="scroll-prog" aria-hidden="true" />}
          {/* After the page, so its content exists when the scroll position is set. */}
          <ScrollManager />
        </BookingProvider>
      </ConfirmProvider>
    </ToastProvider>
  );
}
