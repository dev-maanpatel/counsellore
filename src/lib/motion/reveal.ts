import { REDUCED_MOTION } from './env';

/** Elements that fade up as they scroll into view, without needing a class in the markup. */
const AUTO = [
  '.grid-2>*, .prob-grid>*, #grid>.card, .grid-3>*, .grid-4>*, .steps>.step, .trust .t, .xs>a, .wall>a, details.q, .need>div',
  '.ways>*, .vals>div, .when>div, .qs>a, .dfy-list>a, .svc>a, .nums>div, .compare>*, .bodies>*',
  '.apply, .legal .doc, .legal .toc, .feat, .results-head, .help, .others, .ih>*, .facts>span',
  '.page-head, .stats>.stat, .kpis>.kpi, .panel, .bk-list, .bk--next, .cols>*, .box',
  '.prose>.answer, .prose>.sec-card, .prose>.inline-cta, .prose>.end-cta, .side .ask, .fact-card, .sheet',
].join(',');
const IMAGES = '.post .cover, .feat .img, .hero-img, [data-reveal-img]';

const queue: Element[] = [];
const seen = new WeakSet<Element>();
let frame = 0;

/** Reveal whatever came into view together one after another, in reading order. */
function flush() {
  frame = 0;
  const position = (el: Element) => el.getBoundingClientRect();
  queue.sort((a, b) => position(a).top - position(b).top || position(a).left - position(b).left);
  queue.splice(0).forEach((el, i) => {
    if (!(el instanceof HTMLElement)) return;
    const delay = Math.min(i * 75, 450);
    el.style.transitionDelay = `${delay}ms`;
    el.classList.add('in');
    /* Clear the delay afterwards so hover transitions stay instant. */
    setTimeout(() => (el.style.transitionDelay = ''), delay + 1200);
  });
}

let observer: IntersectionObserver | null = null;

function watch(el: Element) {
  if (seen.has(el)) return;
  seen.add(el);
  observer ??= new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        observer?.unobserve(e.target);
        queue.push(e.target);
      });
      if (queue.length && !frame) frame = requestAnimationFrame(flush);
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  observer.observe(el);
}

/** Pick up elements added since the last call. */
export function scanReveals() {
  if (REDUCED_MOTION) return;
  document.querySelectorAll(AUTO).forEach((el) => {
    if (seen.has(el) || el.classList.contains('rv')) return;
    if (el.parentElement?.closest('.rv') || el.closest('[data-scrub],[data-norv]')) return;
    el.classList.add('rv');
  });
  document.querySelectorAll('.rv:not(.in), .tsplit:not(.in)').forEach(watch);
  document.querySelectorAll(IMAGES).forEach((el) => {
    if (seen.has(el)) return;
    el.classList.add('rv-img');
    watch(el);
  });
}
