import { FINE_POINTER, isBody, REDUCED_MOTION } from './env';

const TILT =
  '[data-tilt], .card, .svc>a, .post, .svc-card, .xs>a, .wall>a, .feat, .cmp, .bundle, .dfy-list>a, .need>div, .prev .call';
const DARK = '.panel-dark, .panel-teal, .cta, .pro-hero, .dfy, .svc .s1, .svc .s3, .cmp.b, .redirect';

const canTilt = (el: HTMLElement) =>
  !el.hasAttribute('data-notilt') &&
  !el.closest('dialog, .dialog, .drawer, .modal, .mnav') &&
  !(isBody('app') && !el.hasAttribute('data-tilt')) &&
  !(el.classList.contains('rv') && !el.classList.contains('in'));

/** Cards lean towards the mouse. */
export function startTilt() {
  if (!FINE_POINTER || REDUCED_MOTION) return;
  let current: HTMLElement | null = null;
  let frame = 0;
  let px = 0;
  let py = 0;

  const release = () => {
    const el = current;
    if (!el) return;
    current = null;
    el.style.transition = 'transform .6s cubic-bezier(.2,.8,.2,1), box-shadow .3s, border-color .25s';
    el.style.transform = '';
    setTimeout(() => {
      if (el !== current) el.style.transition = '';
    }, 620);
  };

  const apply = () => {
    frame = 0;
    if (!current) return;
    const r = current.getBoundingClientRect();
    const x = (px - r.left) / r.width;
    const y = (py - r.top) / r.height;
    const max = Number(current.dataset.tilt) || (r.width > 520 ? 2.5 : r.width > 340 ? 5 : 7);
    const { style } = current;
    style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
    const rotate = `rotateX(${((0.5 - y) * max).toFixed(2)}deg) rotateY(${((x - 0.5) * max).toFixed(2)}deg)`;
    style.transform = `perspective(1000px) ${rotate} translate3d(0,-4px,0)`;
  };

  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      const el = e.target instanceof Element ? e.target.closest<HTMLElement>(TILT) : null;
      if (el !== current) {
        release();
        if (el && canTilt(el)) {
          current = el;
          el.classList.add('tilt');
          if (el.closest(DARK)) el.classList.add('on-dark');
          el.style.transition = 'transform .14s ease-out, box-shadow .3s, border-color .25s';
        }
      }
      px = e.clientX;
      py = e.clientY;
      if (current) frame ||= requestAnimationFrame(apply);
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', release);
  window.addEventListener('blur', release);
}
