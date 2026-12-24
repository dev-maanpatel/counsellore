import { storage } from '@/lib/storage';
import type { Account, NotificationPrefs, UserFlag } from '@/types';

type AccountMap = Record<string, Account>;
type FlagMap = Record<string, UserFlag>;

export const getAccounts = () => storage.get<AccountMap>('accounts', {});
export const getAccount = (email: string): Account | undefined => getAccounts()[email.toLowerCase()];

/** Create the account, or merge the patch into it. */
export function saveAccount(email: string, patch: Partial<Account>) {
  const accounts = getAccounts();
  const blank: Account = {
    name: '',
    phone: '',
    createdAt: new Date().toISOString(),
    verified: false,
  };
  storage.set('accounts', {
    ...accounts,
    [email]: { ...blank, ...accounts[email], ...patch },
  });
}

/** Deletes sign-in and preferences. Booking and invoice records are kept, as tax law requires. */
export function deleteAccount(email: string) {
  const accounts = { ...getAccounts() };
  delete accounts[email];
  storage.set('accounts', accounts);
  storage.remove(`profile:${email}`);
  storage.remove(`prefs:${email}`);
}

export const getUserFlags = () => storage.get<FlagMap>('userFlags', {});
export const getUserFlag = (email: string): UserFlag | undefined => getUserFlags()[email.toLowerCase()];
export const isBlocked = (email: string) => !!getUserFlag(email)?.blocked;

export function setUserFlag(email: string, flag: UserFlag | null) {
  const flags = { ...getUserFlags() };
  if (flag) flags[email] = flag;
  else delete flags[email];
  storage.set('userFlags', flags);
}

export const getPrefs = (email: string): NotificationPrefs => ({
  remind: true,
  deadlines: true,
  guides: false,
  ...storage.get<Partial<NotificationPrefs>>(`prefs:${email}`, {}),
});
export const savePrefs = (email: string, prefs: NotificationPrefs) => storage.set(`prefs:${email}`, prefs);
