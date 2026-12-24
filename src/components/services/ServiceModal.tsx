import { useEffect, useRef, useState } from 'react';
import { quoteMessage } from '@/components/services/ServiceCard';
import { WhatsAppButton } from '@/components/ui/WhatsAppButton';
import type { Service } from '@/types';

function List({ title, className, items }: { title: string; className: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <h4>{title}</h4>
      <ul className={className}>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/** What a service includes and the documents it needs. Stays mounted so it can fade in and out. */
export function ServiceModal({ service, onClose }: { service: Service | null; onClose: () => void }) {
  const [shown, setShown] = useState(service);
  const closeButton = useRef<HTMLButtonElement>(null);
  if (service && service !== shown) setShown(service);
  const open = !!service;

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.body.classList.add('modal-open');
    window.addEventListener('keydown', onKey);
    closeButton.current?.focus({ preventScroll: true });
    return () => {
      document.body.classList.remove('modal-open');
      window.removeEventListener('keydown', onKey);
      opener?.focus({ preventScroll: true });
    };
  }, [open, onClose]);

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="m-title" inert={!open}>
        {shown && (
          <>
            <div className="mh">
              <div>
                <h3 id="m-title">{shown.name}</h3>
                <p>{shown.summary}</p>
              </div>
              <button type="button" className="x" aria-label="Close" ref={closeButton} onClick={onClose}>
                ×
              </button>
            </div>
            <div className="mb">
              <List title="Included" className="ok" items={shown.included} />
              <List title="Documents we'll need" className="doc" items={shown.documents} />
              <List title="Quoted separately" className="no" items={shown.excluded} />
            </div>
            <div className="mf">
              <span className="chip line">Typical timeline: {shown.timeline}</span>
              <WhatsAppButton message={quoteMessage(shown.name)}>Get a quote on WhatsApp</WhatsAppButton>
            </div>
          </>
        )}
      </div>
    </>
  );
}
