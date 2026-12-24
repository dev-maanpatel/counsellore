import type { ChangeEvent } from 'react';
import { formatStampTime } from '@/lib/dates';
import { useConfirm } from '@/providers/confirm';
import { useToast } from '@/providers/toast';
import { logAction } from '@/services/audit';
import { downloadBackup, eraseEverything, readBackup, restoreBackup } from '@/services/backup';

/** Backup, restore and erase, for as long as the data lives in the browser. */
export function DataTools() {
  const confirm = useConfirm();
  const toast = useToast();

  const restore = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const backup = await readBackup(file);
      confirm({
        title: 'Restore this backup?',
        message: `Everything in this browser is replaced with the backup from ${formatStampTime(backup.exportedAt)}. Download a backup of the current data first if you might need it.`,
        yes: 'Restore backup',
        danger: true,
        onYes: () => {
          restoreBackup(backup);
          logAction('Restored a backup', file.name);
          window.location.reload();
        },
      });
    } catch (error) {
      toast((error as Error).message, 'error');
    }
  };
  const erase = () =>
    confirm({
      title: 'Erase all data?',
      message:
        'Every booking, account, application, post, message and setting in this browser is deleted, and you are signed out. This cannot be undone. Download a backup first if you need one.',
      yes: 'Erase everything',
      danger: true,
      onYes: eraseEverything,
    });

  return (
    <div className="panel">
      <h3>Data</h3>
      <p className="muted">
        This build keeps its data in this browser. Download a backup before clearing the browser or moving to another
        computer.
      </p>
      <div className="set-row">
        <div>
          <b>Download a backup</b>
          <span>Bookings, professionals, clients, posts, messages and settings, as one JSON file.</span>
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            downloadBackup();
            logAction('Downloaded a backup');
          }}
        >
          Download backup
        </button>
      </div>
      <div className="set-row">
        <div>
          <b>Restore a backup</b>
          <span>Replaces everything here with the contents of a backup file.</span>
        </div>
        <label className="btn btn-ghost" htmlFor="restore-file">
          Choose file
        </label>
        <input
          type="file"
          id="restore-file"
          accept="application/json,.json"
          className="sr-only"
          onChange={(e) => void restore(e)}
        />
      </div>
      <div className="set-row">
        <div>
          <b>Erase all data</b>
          <span>Deletes every booking, account, application, post and setting in this browser.</span>
        </div>
        <button type="button" className="btn btn-ghost" style={{ color: 'var(--red)' }} onClick={erase}>
          Erase all data
        </button>
      </div>
    </div>
  );
}
