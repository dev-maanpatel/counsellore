import { useState } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { useStored } from '@/hooks/useStore';
import { formatStampTime } from '@/lib/dates';
import { downloadCsv } from '@/lib/files';
import { matches, plural } from '@/lib/format';
import { getAuditLog } from '@/services/audit';
import { AdminPage } from './components/AdminPage';
import { SearchBox } from './components/filters';

export function Component() {
  const log = useStored(getAuditLog);
  const [query, setQuery] = useState('');
  const rows = log.filter((l) => matches(query, l.action, l.detail, l.by));
  const exportCsv = () =>
    downloadCsv(
      'counsellore-activity.csv',
      ['When', 'Admin', 'Action', 'Detail'],
      log.map((l) => [l.at, l.by, l.action, l.detail]),
    );
  return (
    <AdminPage
      title="Activity log"
      sub="Every change made in this portal, newest first. The last 1,000 entries are kept."
      actions={
        log.length > 0 && (
          <button type="button" className="btn btn-ghost" onClick={exportCsv}>
            Export CSV
          </button>
        )
      }
    >
      {log.length ? (
        <>
          <div className="toolbar">
            <SearchBox label="Search the log" value={query} onChange={setQuery} />
            <span className="count">{plural(rows.length, 'entry', 'entries')}</span>
          </div>
          <div className="box">
            <ul className="log">
              {rows.slice(0, 300).map((l, i) => (
                <li key={`${l.at}-${i}`}>
                  <time dateTime={l.at}>{formatStampTime(l.at)}</time>
                  <div>
                    <b>{l.action}</b>
                    {l.detail && `: ${l.detail}`}
                    <span className="sub" style={{ display: 'block', color: 'var(--muted)', fontSize: 12.5 }}>
                      {l.by}
                    </span>
                  </div>
                </li>
              ))}
              {!rows.length && <li className="empty-line">No entries match.</li>}
            </ul>
          </div>
        </>
      ) : (
        <EmptyState
          title="No activity yet"
          text="Approvals, cancellations, edits and settings changes are recorded here."
        />
      )}
    </AdminPage>
  );
}
