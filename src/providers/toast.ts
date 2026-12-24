import { createContext, useContext } from 'react';

export type ShowToast = (message: string, type?: 'info' | 'error') => void;
export const ToastContext = createContext<ShowToast>(() => {});
/** Short message at the bottom of the screen: `toast('Saved')`. */
export const useToast = () => useContext(ToastContext);
