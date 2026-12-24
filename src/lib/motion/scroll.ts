import { clamp01, isSmallScreen, REDUCED_MOTION } from './env';

const LINKED = '[data-parallax], .panel-dark, .panel-teal, .cta, .steps';
const FOLDING = '.panel-dark, .panel-teal, .cta';

const visible = new Set<HTMLElement>();
const tracked = new WeakSet<Element>();
let observer: IntersectionObserver | null = null;
let frame = 0;

function update() {
  frame = 0;
  const vh = window.innerHeight;
  const max = document.documentElement.scrollHeight - vh;
  const bar = document.querySelector<HTMLElement>('.scroll-prog');
  if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
  if (REDUCED_MOTION) return;

  visible.forEach((el) => {
    if (!el.isConnected) {
      visible.delete(el);
      return;
    }
    const r = el.getBoundingClientRect();
    if (el.dataset.parallax !== undefined) {
      const factor = Number(el.dataset.parallax) || 0.12;
      el.style.transform = `translate3d(0,${(-(r.top + r.height / 2 - vh / 2) * factor).toFixed(1)}px,0)`;
    } else if (el.classList.contains('steps')) {
      const p = clamp01((vh * 0.85 - r.top) / (vh * 0.5));
      el.style.setProperty('--p', p.toFixed(3));
      const steps = el.querySelectorAll('.step');
      steps.forEach((s, i) => s.classList.toggle('lit', p >= i / steps.length + 0.02 || p === 1));
    } else if (!isSmallScreen() && el.matches(FOLDING)) {
      const p = clamp01((vh - r.top) / (vh * 0.55));
      const angle = ((1 - p) * 12).toFixed(2);
      el.style.transform =
        p < 1 ? `perspective(1800px) rotateX(${angle}deg) scale(${(0.93 + 0.07 * p).toFixed(4)})` : '';
    }
  });
}

export function requestScrollUpdate() {
  frame ||= requestAnimationFrame(update);
}

export function scanScrollLinked() {
  if (REDUCED_MOTION) return;
  observer ??= new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) visible.add(e.target as HTMLElement);
        else visible.delete(e.target as HTMLElement);
      });
      requestScrollUpdate();
    },
    { rootMargin: '120px 0px' },
  );
  document.querySelectorAll(LINKED).forEach((el) => {
    if (tracked.has(el)) return;
    tracked.add(el);
    observer?.observe(el);
  });
}

/* ---------- Scrubbed scenes ----------
   [data-scrub] gets --sp from 0 to 1 while it rises into view, and CSS turns --sp into transforms.
   data-start: where it starts, as a fraction of the viewport from the top (default 1, the bottom edge).
   data-scrub: how far it travels to finish, as a fraction of the viewport (default .6). */
const progress = new Map<HTMLElement, number>();
let scrubFrame = 0;

function scrub() {
  scrubFrame = 0;
  const vh = window.innerHeight;
  let moving = false;
  progress.forEach((value, el) => {
    if (!el.isConnected) {
      progress.delete(el);
      return;
    }
    const r = el.getBoundingClientRect();
    if (value >= 0 && (r.bottom < -vh * 0.5 || r.top > vh * 1.5)) return;
    const start = vh * (Number(el.dataset.start) || 1);
    const target = clamp01((start - r.top) / (vh * (Number(el.dataset.scrub) || 0.6)));
    let next = value < 0 ? target : value + (target - value) * 0.2;
    if (Math.abs(target - next) < 0.0015) next = target;
    else moving = true;
    progress.set(el, next);
    el.style.setProperty('--sp', next.toFixed(4));
  });
  if (moving) scrubFrame = requestAnimationFrame(scrub);
}

export function requestScrub() {
  if (progress.size) scrubFrame ||= requestAnimationFrame(scrub);
}

export function scanScrubbed() {
  if (REDUCED_MOTION) return;
  let added = false;
  document.querySelectorAll<HTMLElement>('[data-scrub]').forEach((el) => {
    if (progress.has(el)) return;
    progress.set(el, -1);
    added = true;
  });
  if (added) scrub();
}
