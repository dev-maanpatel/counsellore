import { storage } from '@/lib/storage';
import { getAdminSession } from '@/services/session';
import type { AuditEntry } from '@/types';

export const getAuditLog = () => storage.get<AuditEntry[]>('audit', []);

/** Record an admin action. Newest first, last 1000 kept. */
export function logAction(action: string, detail = '') {
  const by = getAdminSession()?.email ?? 'unknown';
  storage.set('audit', [{ at: new Date().toISOString(), by, action, detail }, ...getAuditLog()].slice(0, 1000));
}
