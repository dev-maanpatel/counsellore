import { storage } from '@/lib/storage';
import { getSettings } from '@/services/settings';
import { getUserFlag } from '@/services/accounts';
import type { AdminSession, Expert, Session } from '@/types';

export const getSession = () => storage.get<Session | null>('session', null);

const setSession = (session: Session) => storage.set('session', session);

export const signInClient = (user: { name: string; email: string; phone: string }) =>
  setSession({
    ...user,
    email: user.email.toLowerCase(),
    role: 'client',
    since: new Date().toISOString(),
  });

export const signInPro = (expert: Expert, email: string) =>
  setSession({
    name: expert.name,
    email: email.toLowerCase(),
    phone: '',
    role: 'pro',
    since: new Date().toISOString(),
    expertId: expert.id,
  });

export function updateSession(patch: Partial<Session>) {
  const session = getSession();
  if (session) setSession({ ...session, ...patch });
}

export const signOut = () => storage.remove('session');

/** Sign out a client blocked, or a professional suspended, in the admin portal. */
export function enforceAccess() {
  const session = getSession();
  if (!session) return;
  const blocked = session.role === 'client' && getUserFlag(session.email)?.blocked;
  const suspended =
    session.role === 'pro' &&
    session.expertId &&
    storage.get<Record<string, string>>('proStatus', {})[session.expertId] === 'suspended';
  if (blocked || suspended) signOut();
}

/** The signed-in admin, only while they are still on the admin list and passed both sign-in steps. */
export function getAdminSession(): AdminSession | null {
  const session = storage.get<AdminSession | null>('adminSession', null);
  if (!session?.mfa) return null;
  const admin = getSettings().admins.find((a) => a.email === session.email);
  return admin ? { ...session, name: admin.name } : null;
}

export const signInAdmin = (admin: { email: string; name: string }) =>
  storage.set('adminSession', {
    ...admin,
    since: new Date().toISOString(),
    mfa: 'email',
  });

export const signOutAdmin = () => storage.remove('adminSession');
