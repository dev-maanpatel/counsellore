import { createContext, useContext, type ReactNode } from 'react';

export interface ConfirmOptions {
  title: string;
  message: ReactNode;
  /** Label of the button that goes ahead. */
  yes: string;
  no?: string;
  danger?: boolean;
  /** Ask for a required reason, with this label. */
  reason?: string;
  reasonHint?: string;
  /** Called with the reason, or '' when none was asked for. */
  onYes: (reason: string) => void;
  /** Called when the visitor backs out. */
  onNo?: () => void;
}

export const ConfirmContext = createContext<(options: ConfirmOptions) => void>(() => {});
/** Ask before doing something: `confirm({ title, message, yes, onYes })`. */
export const useConfirm = () => useContext(ConfirmContext);
