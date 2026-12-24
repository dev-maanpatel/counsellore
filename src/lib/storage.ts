/**
 * Browser storage for this front-end-only build.
 *
 * INTEGRATION POINT: nothing outside src/services reads or writes this module directly (apart from
 * the useStoreVersion hook). To go live, replace the calls in src/services with API requests.
 */
/* v2: field names differ from the earlier static site, so the two must not read each other's data. */
const PREFIX = 'counsellore2:';

interface Backend {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  keys(): string[];
}

/** Falls back to memory during prerendering and where the browser blocks localStorage. */
function createBackend(): Backend {
  try {
    const probe = `${PREFIX}__test`;
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    const ls = window.localStorage;
    return {
      getItem: (k) => ls.getItem(k),
      setItem: (k, v) => ls.setItem(k, v),
      removeItem: (k) => ls.removeItem(k),
      keys: () => Object.keys(ls),
    };
  } catch {
    const memory = new Map<string, string>();
    return {
      getItem: (k) => memory.get(k) ?? null,
      setItem: (k, v) => void memory.set(k, v),
      removeItem: (k) => void memory.delete(k),
      keys: () => [...memory.keys()],
    };
  }
}

const backend = createBackend();
const cache = new Map<string, unknown>();
const listeners = new Set<() => void>();
let version = 0;

function notify() {
  version++;
  listeners.forEach((listener) => listener());
}

if (typeof window !== 'undefined') {
  /* Changes made in another tab. */
  window.addEventListener('storage', (e) => {
    if (e.key !== null && !e.key.startsWith(PREFIX)) return;
    cache.clear();
    notify();
  });
}

export const storage = {
  /** Parsed value, or the fallback. Treat the result as read-only: it is shared. */
  get<T>(key: string, fallback: T): T {
    if (!cache.has(key)) {
      let value: unknown;
      try {
        const raw = backend.getItem(PREFIX + key);
        value = raw === null ? undefined : JSON.parse(raw);
      } catch {
        value = undefined;
      }
      cache.set(key, value);
    }
    const value = cache.get(key);
    return value === undefined || value === null ? fallback : (value as T);
  },
  /** False when the browser refused to save, for example because storage is full. */
  set(key: string, value: unknown): boolean {
    try {
      backend.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      return false;
    }
    cache.delete(key);
    notify();
    return true;
  },
  remove(key: string) {
    backend.removeItem(PREFIX + key);
    cache.delete(key);
    notify();
  },
  keys(): string[] {
    return backend
      .keys()
      .filter((k) => k.startsWith(PREFIX) && !k.startsWith(`${PREFIX}__`))
      .map((k) => k.slice(PREFIX.length));
  },
  clear() {
    storage.keys().forEach((k) => backend.removeItem(PREFIX + k));
    cache.clear();
    notify();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  version: () => version,
};
