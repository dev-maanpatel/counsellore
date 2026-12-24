import { FINE_POINTER, isBody, REDUCED_MOTION } from './env';

const NATIVE = 'dialog, .dialog, .drawer, .modal, .mnav, [data-native-scroll]';

/** True when something between the pointer and the page should scroll by itself. */
function scrollsInside(target: EventTarget | null, dy: number): boolean {
  let el = target instanceof Element ? target : null;
  for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (el.matches(NATIVE)) return true;
    if (el.scrollHeight <= el.clientHeight + 1) continue;
    const overflow = getComputedStyle(el).overflowY;
    if (overflow !== 'auto' && overflow !== 'scroll') continue;
    if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
  }
  return false;
}

/**
 * Eases the page's real scroll position for mouse wheels on public pages. Touch, keyboard, scrollbar
 * and anchor jumps stay native and take over at once.
 */
export function startSmoothWheel() {
  if (REDUCED_MOTION || !FINE_POINTER) return;
  let target = 0;
  let current = 0;
  let frame = 0;

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const step = () => {
    current += (target - current) * 0.11;
    if (Math.abs(target - current) < 0.4) current = target;
    window.scrollTo({ top: current, behavior: 'instant' });
    frame = current === target ? 0 : requestAnimationFrame(step);
  };

  window.addEventListener(
    'wheel',
    (e) => {
      if (isBody('app') || document.body.style.overflow === 'hidden' || document.querySelector('dialog[open]')) {
        stop();
        return;
      }
      if (e.ctrlKey || e.defaultPrevented) return;
      const dy = e.deltaY * (e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? window.innerHeight : 1);
      if (!dy || Math.abs(e.deltaX) > Math.abs(dy) || scrollsInside(e.target, dy)) return;
      e.preventDefault();
      if (!frame) current = target = window.scrollY;
      const limit = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      target = Math.max(0, Math.min(limit, target + dy));
      frame ||= requestAnimationFrame(step);
    },
    { passive: false },
  );
  ['keydown', 'pointerdown', 'popstate', STOP_SMOOTH_SCROLL].forEach((type) => window.addEventListener(type, stop));
}

/** Dispatched on window before the page is scrolled by code. */
export const STOP_SMOOTH_SCROLL = 'counsellore:stop-smooth-scroll';
