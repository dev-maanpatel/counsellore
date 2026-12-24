import { useEffect, useState } from 'react';

/** Id of the section being read, for highlighting a table of contents. */
export function useScrollSpy(ids: string[], rootMargin = '-15% 0px -75% 0px') {
  const [active, setActive] = useState('');
  const key = ids.join('|');

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin },
    );
    key.split('|').forEach((id) => {
      const el = id && document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [key, rootMargin]);

  return active;
}
