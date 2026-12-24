import { useEffect, useLayoutEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router';
import { STOP_SMOOTH_SCROLL } from '@/lib/motion/smoothWheel';

/** Scroll position of each history entry, so Back returns to where the visitor was. */
const positions = new Map<string, number>();

/** Goes to the top (or the #section) on a new page, and back to the old position on Back and Forward. */
export function ScrollManager() {
  const { key, pathname, hash } = useLocation();
  const type = useNavigationType();

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
  }, []);

  useEffect(() => {
    const remember = () => void positions.set(key, window.scrollY);
    window.addEventListener('scroll', remember, { passive: true });
    return () => window.removeEventListener('scroll', remember);
  }, [key]);

  useLayoutEffect(() => {
    if (type === 'REPLACE') return;
    window.dispatchEvent(new Event(STOP_SMOOTH_SCROLL));
    const saved = type === 'POP' ? positions.get(key) : undefined;
    const target = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (saved === undefined && target) target.scrollIntoView();
    else window.scrollTo({ top: saved ?? 0, behavior: 'instant' });
    // Only a new page or #section moves the scroll, not a change to the query string.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, hash]);

  return null;
}
