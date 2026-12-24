import { useSyncExternalStore } from 'react';
import { storage } from '@/lib/storage';

/** Re-render whenever stored data changes, in this tab or another. Then read through src/services as usual. */
export const useStoreVersion = () => useSyncExternalStore(storage.subscribe, storage.version, () => 0);

/** Read through a service function and stay up to date: `const bookings = useStored(getBookings)`. */
export function useStored<T>(read: () => T): T {
  useStoreVersion();
  return read();
}
