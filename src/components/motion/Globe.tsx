import { useEffect, useRef } from 'react';
import { startGlobe } from './drawGlobe';

interface Props {
  dark?: boolean;
  className?: string;
}

/** Decorative 3D network sphere. Fills its container. */
export function Globe({ dark = false, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => (ref.current ? startGlobe(ref.current, dark) : undefined), [dark]);
  return <canvas ref={ref} className={className} data-globe={dark ? 'dark' : ''} aria-hidden="true" />;
}
