import { useEffect, useRef } from 'react';
import { REDUCED_MOTION } from '@/lib/motion/env';

interface Props {
  value: number;
  prefix?: string;
}

const format = (n: number) => Math.round(n).toLocaleString('en-IN');

/** Counts up to the value the first time it is seen. */
export function CountUp({ value, prefix = '' }: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || REDUCED_MOTION) return;
    let frame = 0;
    const show = (n: number) => (el.textContent = prefix + format(n));
    show(0);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const step = (now: number) => {
          const k = Math.min(1, (now - start) / 1300);
          show(value * (1 - (1 - k) ** 3));
          if (k < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      show(value);
    };
  }, [value, prefix]);

  return <b ref={ref}>{prefix + format(value)}</b>;
}
