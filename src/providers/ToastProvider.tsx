import { useCallback, useRef, useState, type ReactNode } from 'react';
import { ToastContext, type ShowToast } from './toast';

interface Toast {
  id: number;
  message: string;
  error: boolean;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const show = useCallback<ShowToast>((message, type) => {
    const id = nextId.current++;
    setToasts((list) => [...list, { id, message, error: type === 'error' }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 3200);
  }, []);

  return (
    <ToastContext value={show}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={t.error ? 'toast toast--error' : 'toast'}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext>
  );
}
