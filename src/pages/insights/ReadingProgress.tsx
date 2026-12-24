import { useEffect, useRef } from 'react';

/** Bar at the top of the page showing how much of the article has been read. */
export function ReadingProgress({ targetId }: { targetId: string }) {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const update = () => {
      const box = document.getElementById(targetId)?.getBoundingClientRect();
      if (!box || !bar.current) return;
      const read = -box.top / Math.max(1, box.height - window.innerHeight);
      bar.current.style.width = `${Math.min(100, Math.max(0, read * 100))}%`;
    };
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [targetId]);
  return <div className="progress" ref={bar} aria-hidden="true" />;
}
