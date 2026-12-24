import { useEffect } from 'react';
import { useBlocker } from 'react-router';
import { useConfirm } from '@/providers/confirm';

/** Ask before leaving the page, or closing the tab, while there are unsaved changes. */
export function useUnsavedGuard(dirty: boolean) {
  const confirm = useConfirm();
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    confirm({
      title: 'Leave without saving?',
      message: 'You have changes that are not saved yet.',
      yes: 'Leave without saving',
      no: 'Keep editing',
      danger: true,
      onYes: () => blocker.proceed(),
      onNo: () => blocker.reset(),
    });
  }, [blocker, confirm]);
}
