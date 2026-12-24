import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Size the last item of a grid to fill the columns its final row leaves empty.
 * `count` is the number of items before it. Attach `gridRef` to the grid.
 */
export function useGridFiller(count: number) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(3);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const measure = () => setColumns(getComputedStyle(grid).gridTemplateColumns.split(' ').length);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    return () => observer.disconnect();
  }, []);

  const free = columns - (count % columns);
  const partial = count > 0 && free < columns;
  return {
    gridRef,
    free: partial ? free : columns,
    partial,
    style: { gridColumn: partial ? `span ${free}` : '1 / -1' },
  };
}
