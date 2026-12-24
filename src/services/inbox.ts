import { storage } from '@/lib/storage';
import { uid } from '@/lib/format';
import type { Message, Subscriber, WaitlistEntry } from '@/types';

export const getMessages = () => storage.get<Message[]>('messages', []);

export function sendMessage(input: Omit<Message, 'ref' | 'at' | 'status'>): string {
  const ref = uid('MSG');
  storage.set('messages', [...getMessages(), { ...input, ref, at: new Date().toISOString(), status: 'new' }]);
  return ref;
}
export const setMessageStatus = (ref: string, status: Message['status']) =>
  storage.set(
    'messages',
    getMessages().map((m) => (m.ref === ref ? { ...m, status } : m)),
  );

export const getWaitlist = () => storage.get<WaitlistEntry[]>('notify', []);
export const joinWaitlist = (expertId: string, phone: string) =>
  storage.set('notify', [...getWaitlist(), { expertId, phone, at: new Date().toISOString() }]);
export const leaveWaitlist = (entry: WaitlistEntry) =>
  storage.set(
    'notify',
    getWaitlist().filter((w) => w !== entry),
  );

export const getSubscribers = () => storage.get<Subscriber[]>('subscribers', []);
export function subscribe(email: string, source: string) {
  const list = getSubscribers();
  if (!list.some((s) => s.email === email)) {
    storage.set('subscribers', [...list, { email, at: new Date().toISOString(), source }]);
  }
}
export const unsubscribe = (email: string) =>
  storage.set(
    'subscribers',
    getSubscribers().filter((s) => s.email !== email),
  );
