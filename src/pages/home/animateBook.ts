import { clamp01, FINE_POINTER, REDUCED_MOTION } from '@/lib/motion/env';

type Mode = 'spread' | 'pad';
type StyleName = 'transform' | 'opacity' | 'strokeDashoffset';

const DURATION: Record<Mode, number> = { spread: 4600, pad: 3800 };
const between = (v: number, from: number, to: number) => clamp01((v - from) / (to - from));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * Hero ledger. Desktop and tablet: a two-page spread (the cover swings open, pages riffle, the steps
 * write in, ticks draw, the stamp lands). Phones: a flip-top notepad. Every part is driven from one
 * progress value in a single frame loop, and styles are written only when they change.
 */
export function animateBook(stage: HTMLElement): () => void {
  const find = (selector: string) => stage.querySelector<HTMLElement>(selector);
  const list = (selector: string) => [...stage.querySelectorAll<HTMLElement | SVGElement>(selector)];
  const book = find('.book');
  if (!book) return () => {};

  const cover = find('.cover');
  const front = find('.face.front');
  const shadow = find('.book-shadow');
  const stamp = find('.stamp');
  const leaves = list('.leaf');
  const leftPage = list('.face.back > *').filter((el) => el !== stamp);
  const rows = list('.flow li, .rp-note');
  const ticks = list('.tick path');

  const written = new Map<Element, Partial<Record<StyleName, string>>>();
  const put = (el: HTMLElement | SVGElement | null, name: StyleName, value: string) => {
    if (!el) return;
    const last = written.get(el) ?? {};
    if (last[name] === value) return;
    written.set(el, { ...last, [name]: value });
    el.style[name] = value;
  };
  const reset = () => {
    [book, cover, front, stamp, shadow, ...leaves, ...leftPage, ...rows, ...ticks].forEach((el) => {
      if (!el) return;
      el.style.transform = el.style.opacity = el.style.strokeDashoffset = '';
    });
    written.clear();
  };

  let mode: Mode | '' = '';
  let progress = REDUCED_MOTION ? 1 : 0;
  let startedAt = 0;
  let started = false;
  let frame = 0;
  let timer = 0;
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

  /** The writing sequence shared by both layouts, from .45 to 1. */
  const write = (p: number) => {
    leftPage.forEach((el, i) => {
      const k = easeOut(between(p, 0.46 + i * 0.04, 0.58 + i * 0.04));
      put(el, 'opacity', k.toFixed(2));
      put(el, 'transform', k < 1 ? `translate3d(0,${((1 - k) * 14).toFixed(1)}px,0)` : '');
    });
    rows.forEach((el, i) => {
      const k = easeOut(between(p, 0.52 + i * 0.06, 0.64 + i * 0.06));
      put(el, 'opacity', k.toFixed(2));
      put(el, 'transform', k < 1 ? `translate3d(${((1 - k) * 22).toFixed(1)}px,0,0)` : '');
    });
    ticks.forEach((el, i) => {
      const k = easeOut(between(p, 0.7 + i * 0.05, 0.78 + i * 0.05));
      put(el, 'strokeDashoffset', (30 * (1 - k)).toFixed(1));
    });
    const k = between(p, 0.9, 0.97);
    put(stamp, 'opacity', (0.75 * k).toFixed(2));
    put(stamp, 'transform', `rotate(-14deg) scale(${mix(2.4, 1, 1 - (1 - k) ** 4).toFixed(3)})`);
  };

  const renderSpread = () => {
    const a = easeInOut(between(progress, 0.04, 0.46));
    const open = easeInOut(between(progress, 0.08, 0.44));
    const visible = clamp01(progress * 9).toFixed(2);
    put(
      book,
      'transform',
      `translate3d(${mix(-25, 0, a).toFixed(2)}%,${mix(36, 0, a).toFixed(1)}px,0) scale(${mix(0.86, 1, a).toFixed(4)}) ` +
        `rotateX(${(mix(48, 13, a) + pointer.y * 4).toFixed(2)}deg) rotateY(${(mix(-20, 0, a) + pointer.x * 6).toFixed(2)}deg) ` +
        `rotateZ(${mix(8, -1.5, a).toFixed(2)}deg)`,
    );
    put(book, 'opacity', visible);
    put(cover, 'transform', `rotateY(${(-180 * open).toFixed(2)}deg)`);
    leaves.forEach((el, i) => {
      const k = easeInOut(between(progress, 0.24 + i * 0.06, 0.48 + i * 0.06));
      put(el, 'transform', `rotateY(${(-180 * k).toFixed(2)}deg)`);
      put(el, 'opacity', k > 0 && k < 1 ? '1' : '0');
    });
    put(shadow, 'transform', `scaleX(${(0.55 + 0.45 * a).toFixed(3)})`);
    put(shadow, 'opacity', visible);
    write(progress);
  };

  const renderPad = () => {
    const rise = easeOut(between(progress, 0, 0.25));
    const flip = easeInOut(between(progress, 0.06, 0.32));
    put(
      book,
      'transform',
      `translate3d(0,${((1 - rise) * 40).toFixed(1)}px,0) rotateX(${((1 - rise) * 16).toFixed(2)}deg)`,
    );
    put(book, 'opacity', clamp01(progress * 8).toFixed(2));
    /* The cover is hinged at the top and lifts up and over. */
    put(
      front,
      'transform',
      `perspective(1600px) translate3d(0,${(-flip * 30).toFixed(1)}px,0) rotateX(${(-96 * flip).toFixed(2)}deg)`,
    );
    put(front, 'opacity', (1 - between(progress, 0.24, 0.32)).toFixed(2));
    /* Writing starts as the cover clears. */
    write(0.45 + (Math.max(0, progress - 0.24) / 0.76) * 0.55);
  };

  const render = () => (mode === 'pad' ? renderPad() : renderSpread());

  const tick = (now: number) => {
    frame = 0;
    if (started && progress < 1 && mode) {
      startedAt ||= now;
      progress = clamp01((now - startedAt) / DURATION[mode]);
    }
    pointer.x += (pointer.targetX - pointer.x) * 0.08;
    pointer.y += (pointer.targetY - pointer.y) * 0.08;
    render();
    const settling = Math.abs(pointer.targetX - pointer.x) > 0.002 || Math.abs(pointer.targetY - pointer.y) > 0.002;
    if ((started && progress < 1) || settling) kick();
  };
  const kick = () => {
    frame ||= requestAnimationFrame(tick);
  };

  const setMode = () => {
    const next: Mode = window.innerWidth <= 760 ? 'pad' : 'spread';
    if (next === mode) return;
    if (mode) {
      /* The layout changed part-way through: show it finished. */
      reset();
      if (started) progress = 1;
    }
    mode = next;
    book.dataset.mode = next;
    render();
    kick();
  };
  const onPointer = (e: PointerEvent) => {
    if (mode !== 'spread' || progress < 1 || window.scrollY > window.innerHeight) return;
    pointer.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
    pointer.targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    kick();
  };
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      timer = window.setTimeout(() => {
        started = true;
        kick();
      }, 250);
    },
    { threshold: 0.25 },
  );

  setMode();
  window.addEventListener('resize', setMode);
  if (!REDUCED_MOTION) {
    observer.observe(book);
    if (FINE_POINTER) window.addEventListener('pointermove', onPointer, { passive: true });
  }
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    observer.disconnect();
    window.removeEventListener('resize', setMode);
    window.removeEventListener('pointermove', onPointer);
    reset();
  };
}
