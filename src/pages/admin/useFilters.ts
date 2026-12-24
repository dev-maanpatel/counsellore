import { useState } from 'react';

const remembered = new Map<string, unknown>();

/** Filters of a list. Kept until the page is reloaded, so they are still set on coming back to the list. */
export function useFilters<T extends object>(key: string, initial: T) {
  const [filters, setFilters] = useState<T>(() => (remembered.get(key) as T | undefined) ?? initial);
  const change = (patch: Partial<T>) => {
    const next = { ...filters, ...patch };
    remembered.set(key, next);
    setFilters(next);
  };
  return [filters, change] as const;
}
