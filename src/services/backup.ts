import { storage } from '@/lib/storage';
import { downloadFile } from '@/lib/files';
import { toYmd } from '@/lib/dates';

interface Backup {
  app: 'counsellore';
  version: number;
  exportedAt: string;
  data: Record<string, unknown>;
}

const SESSION_KEYS = ['session', 'adminSession'];
const BACKUP_VERSION = 2;

export function downloadBackup() {
  const data: Backup['data'] = {};
  storage
    .keys()
    .filter((k) => !SESSION_KEYS.includes(k))
    .forEach((k) => (data[k] = storage.get<unknown>(k, null)));
  const backup: Backup = {
    app: 'counsellore',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  };
  downloadFile(`counsellore-backup-${toYmd(new Date())}.json`, JSON.stringify(backup, null, 2), 'application/json');
}

export async function readBackup(file: File): Promise<Backup> {
  let json: Partial<Backup> | null = null;
  try {
    json = JSON.parse(await file.text()) as Partial<Backup> | null;
  } catch {
    /* reported below */
  }
  if (json?.app !== 'counsellore' || !json.data || typeof json.data !== 'object') {
    throw new Error('That file is not a Counsellore backup');
  }
  if (json.version !== BACKUP_VERSION) {
    throw new Error('That backup is from the earlier version of the site and cannot be restored here');
  }
  return json as Backup;
}

/** Replace everything except the admin's own sign-in. */
export function restoreBackup(backup: Backup) {
  storage
    .keys()
    .filter((k) => k !== 'adminSession')
    .forEach((k) => storage.remove(k));
  Object.entries(backup.data)
    .filter(([k]) => /^[\w:@.+-]+$/.test(k) && !SESSION_KEYS.includes(k))
    .forEach(([k, v]) => storage.set(k, v));
}

export const eraseEverything = () => storage.clear();
