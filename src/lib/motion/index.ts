/**
 * Page motion: scroll reveals, scroll-linked effects, pointer tilt and smooth wheel scrolling.
 * Works from class names and data attributes, so pages only write markup. New elements are picked up
 * as React adds them. Respects prefers-reduced-motion.
 */
import { REDUCED_MOTION } from './env';
import { scanReveals } from './reveal';
import { requestScrollUpdate, requestScrub, scanScrollLinked, scanScrubbed } from './scroll';
import { startSmoothWheel } from './smoothWheel';
import { startTilt } from './tilt';

export function startMotion(root: HTMLElement) {
  /* The .mo class turns on the hidden "before" states in the stylesheets. */
  document.documentElement.classList.toggle('mo', !REDUCED_MOTION);

  const scan = () => {
    scanReveals();
    scanScrubbed();
    scanScrollLinked();
    requestScrollUpdate();
  };
  /* Runs before the browser paints, so new content never flashes at its final position. */
  new MutationObserver(scan).observe(root, { childList: true, subtree: true });

  const onScroll = () => {
    requestScrollUpdate();
    requestScrub();
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  startSmoothWheel();
  startTilt();
  scan();
}
