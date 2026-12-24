import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { BookingDialog } from '@/components/booking/BookingDialog';
import { getExpert } from '@/services/experts';
import { BookingContext, type BookingRequest } from './booking';
import { useToast } from './toast';

export function BookingProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<BookingRequest | null>(null);
  const [params, setParams] = useSearchParams();
  const toast = useToast();

  const open = useCallback(
    (next: BookingRequest) => {
      if (getExpert(next.expertId)?.status === 'active') setRequest(next);
      else toast('That expert could not be found', 'error');
    },
    [toast],
  );

  /* Links ending in ?book=<expert id> open the dialog. */
  const linked = params.get('book');
  useEffect(() => {
    if (!linked) return;
    // Opened by the address, which is cleaned up straight after.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    open({ expertId: linked });
    setParams(
      (p) => {
        p.delete('book');
        return p;
      },
      { replace: true },
    );
  }, [linked, open, setParams]);

  return (
    <BookingContext value={open}>
      {children}
      {request && <BookingDialog {...request} onClose={() => setRequest(null)} />}
    </BookingContext>
  );
}
