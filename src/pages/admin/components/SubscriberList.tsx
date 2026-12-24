import { useState } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { useStored } from '@/hooks/useStore';
import { formatStampTime } from '@/lib/dates';
import { downloadCsv } from '@/lib/files';
import { matches } from '@/lib/format';
import { useConfirm } from '@/providers/confirm';
import { logAction } from '@/services/audit';
import { getSubscribers, unsubscribe } from '@/services/inbox';
import { SearchBox } from './filters';
import { Table } from './Table';

export function SubscriberList() {
  const all = useStored(getSubscribers);
  const confirm = useConfirm();
  const [query, setQuery] = useState('');
  if (!all.length) {
    return (
      <EmptyState title="No subscribers yet" text="People who sign up for the newsletter on Insights appear here." />
    );
  }
  const exportCsv = () => {
    downloadCsv(
      'counsellore-subscribers.csv',
      ['Email', 'Signed up', 'Source'],
      all.map((s) => [s.email, s.at, s.source]),
    );
    logAction('Exported subscribers');
  };
  const remove = (email: string) =>
    confirm({
      title: `Remove ${email}?`,
      message: 'They stop getting the newsletter.',
      yes: 'Remove',
      danger: true,
      onYes: () => {
        unsubscribe(email);
        logAction('Removed subscriber', email);
      },
    });
  const rows = all.filter((s) => matches(query, s.email)).reverse();
  return (
    <>
      <div className="toolbar">
        <SearchBox label="Search subscribers" value={query} onChange={setQuery} />
        <button type="button" className="btn btn-ghost" onClick={exportCsv}>
          Export CSV
        </button>
      </div>
      <Table columns={['Email', 'Signed up', 'From']}>
        {rows.map((s) => (
          <tr key={s.email}>
            <td data-label="Email">{s.email}</td>
            <td data-label="Signed up">{formatStampTime(s.at)}</td>
            <td data-label="From">{s.source}</td>
            <td className="acts">
              <button type="button" className="btn btn-link btn-sm" onClick={() => remove(s.email)}>
                Remove
              </button>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
