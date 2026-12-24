import { useEffect, useRef } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useSettings } from '@/hooks/useSettings';
import { REDUCED_MOTION } from '@/lib/motion/env';

/** Drift the ribbon on its own; it speeds up (or reverses) with the scroll. */
function driftRibbon(track: HTMLElement): (() => void) | undefined {
  const ribbon = track.parentElement;
  if (!ribbon || REDUCED_MOTION) return undefined;
  track.style.animation = 'none';
  let x = 0;
  let speed = 0;
  let lastScroll = window.scrollY;
  let frame = 0;

  const step = () => {
    const half = track.scrollWidth / 2;
    speed += ((window.scrollY - lastScroll) * 0.5 - speed) * 0.12;
    lastScroll = window.scrollY;
    x -= (ribbon.matches(':hover') ? 0.15 : 0.7) + speed;
    if (half) {
      x %= half;
      if (x > 0) x -= half;
    }
    track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    frame = requestAnimationFrame(step);
  };
  const observer = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry?.isIntersecting) frame = requestAnimationFrame(step);
  });
  observer.observe(ribbon);
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}

export function TrustRibbon() {
  const { feeText } = useSettings();
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => (track.current ? driftRibbon(track.current) : undefined), []);

  const points = [
    { icon: 'shieldCheck', title: 'Verified credentials', text: 'ICAI, ICSI & Bar Council checked' },
    { icon: 'clock', title: 'Your time, your slot', text: 'Book a time that suits you' },
    { icon: 'card', title: 'One clear price', text: `${feeText} per call. No retainer` },
    { icon: 'pin', title: 'Anywhere in India', text: 'Every consultation is by phone' },
  ] as const;
  const set = points.map((p) => (
    <div className="t" key={p.icon}>
      <span className="ic">
        <Icon name={p.icon} />
      </span>
      <div>
        <b>{p.title}</b>
        <span>{p.text}</span>
      </div>
    </div>
  ));
  return (
    <div className="trust">
      <div className="ribbon">
        <div className="ribbon-track" ref={track}>
          <div className="ribbon-set">{set}</div>
          <div className="ribbon-set" aria-hidden="true">
            {set}
          </div>
        </div>
      </div>
    </div>
  );
}
