import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';

interface Props {
  title: ReactNode;
  sub?: ReactNode;
  /** Shown to the left of the title. */
  lead?: ReactNode;
  wide?: boolean;
  className?: string;
  /** Moves focus to the title each time it changes, for dialogs with several steps. */
  focusKey?: string;
  onClose: () => void;
  children: ReactNode;
}

let openCount = 0;

/** Modal dialog, open for as long as it is mounted. Children are DialogBody and DialogFoot. */
export function Dialog({ title, sub, lead, wide, className = '', focusKey, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    openCount++;
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      if (--openCount === 0) document.body.style.overflow = '';
    };
  }, []);

  useEffect(() => {
    if (focusKey) titleRef.current?.focus();
  }, [focusKey]);

  const heading = (
    <div>
      <h2 id={titleId} ref={titleRef} tabIndex={focusKey ? -1 : undefined}>
        {title}
      </h2>
      {sub && <p>{sub}</p>}
    </div>
  );
  return (
    <dialog
      ref={ref}
      className={['dialog', wide && 'dialog--wide', className].filter(Boolean).join(' ')}
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onClose={() => {
        /* Escape closes the element itself; tell the owner. */
        if (!ref.current?.open) onClose();
      }}
    >
      <div className="dialog__head">
        {lead ? (
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            {lead}
            {heading}
          </div>
        ) : (
          heading
        )}
        <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
          <Icon name="close" strokeWidth={2} />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export const DialogBody = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`dialog__body ${className}`.trim()}>{children}</div>
);
export const DialogFoot = ({ children }: { children: ReactNode }) => <div className="dialog__foot">{children}</div>;
