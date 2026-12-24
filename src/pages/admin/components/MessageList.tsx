import { useState } from 'react';
import { Dialog, DialogBody, DialogFoot } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { useStored } from '@/hooks/useStore';
import { formatStampTime, timeAgo } from '@/lib/dates';
import { firstName, matches, plural, telHref } from '@/lib/format';
import { logAction } from '@/services/audit';
import { getMessages, setMessageStatus } from '@/services/inbox';
import type { Message } from '@/types';
import { useFilters } from '../useFilters';
import { FilterSelect, SearchBox } from './filters';
import { ClickableRow, Details, Table } from './Table';
import { MessageTag } from './tags';

export function MessageList() {
  const all = useStored(getMessages);
  const [{ query, status }, change] = useFilters('messages', { query: '', status: 'open' });
  const [openRef, setOpenRef] = useState('');
  const open = all.find((m) => m.ref === openRef);
  const rows = all
    .filter(
      (m) =>
        (status === 'all' || (status === 'open' ? m.status !== 'archived' : m.status === status)) &&
        matches(query, m.name, m.email, m.topic, m.message, m.ref),
    )
    .sort((a, b) => b.at.localeCompare(a.at));
  return (
    <>
      <div className="toolbar">
        <SearchBox label="Search messages" value={query} onChange={(v) => change({ query: v })} />
        <FilterSelect
          label="Status"
          value={status}
          onChange={(v) => change({ status: v })}
          options={[
            { value: 'open', label: 'New and replied' },
            { value: 'new', label: 'New' },
            { value: 'replied', label: 'Replied' },
            { value: 'archived', label: 'Archived' },
            { value: 'all', label: 'All' },
          ]}
        />
        <span className="count">{plural(rows.length, 'message')}</span>
      </div>
      {!all.length && (
        <EmptyState title="No messages yet" text="Messages sent from the Contact page arrive here.">
          <a className="btn btn-ghost" href="/contact" target="_blank" rel="noopener">
            Open the Contact page
          </a>
        </EmptyState>
      )}
      {all.length > 0 && !rows.length && <EmptyState title="Nothing here" text="Try a different filter." />}
      {rows.length > 0 && (
        <Table columns={['From', 'Topic', 'Message', 'Received', 'Status']}>
          {rows.map((m) => (
            <ClickableRow key={m.ref} onOpen={() => setOpenRef(m.ref)}>
              <td data-label="From">
                <b>{m.name}</b>
                <span className="sub">{m.who}</span>
              </td>
              <td data-label="Topic">{m.topic}</td>
              <td data-label="Message">
                <div className="clip">{m.message}</div>
              </td>
              <td data-label="Received" className="nowrap">
                {timeAgo(m.at)}
              </td>
              <td data-label="Status">
                <MessageTag status={m.status} />
              </td>
              <td className="acts">
                <button type="button" className="btn btn-ghost btn-sm">
                  Open
                </button>
              </td>
            </ClickableRow>
          ))}
        </Table>
      )}
      {open && <MessageDialog message={open} onClose={() => setOpenRef('')} />}
    </>
  );
}

function MessageDialog({ message: m, onClose }: { message: Message; onClose: () => void }) {
  const mark = (status: Message['status'], action?: string) => {
    setMessageStatus(m.ref, status);
    if (action) logAction(action, m.ref);
    onClose();
  };
  const reply = `mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.topic} [${m.ref}]`)}&body=${encodeURIComponent(
    `Hi ${firstName(m.name)},\n\n`,
  )}`;
  return (
    <Dialog title={m.topic} sub={`From ${m.name} (${m.who}) · ${formatStampTime(m.at)} · ${m.ref}`} onClose={onClose}>
      <DialogBody>
        <div className="quote">{m.message}</div>
        <Details
          items={[
            ['Email', <a href={`mailto:${m.email}`}>{m.email}</a>],
            m.phone && ['Phone', <a href={telHref(m.phone)}>{m.phone}</a>],
          ]}
        />
      </DialogBody>
      <DialogFoot>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {m.status === 'archived' ? (
            <button type="button" className="btn btn-ghost" onClick={() => mark('replied')}>
              Move back to inbox
            </button>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={() => mark('archived', 'Archived message')}>
              Archive
            </button>
          )}
          {m.status === 'new' && (
            <button type="button" className="btn btn-ghost" onClick={() => mark('replied', 'Marked message replied')}>
              Mark replied
            </button>
          )}
        </div>
        <a
          className="btn btn-primary"
          href={reply}
          onClick={() => {
            if (m.status !== 'new') return;
            setMessageStatus(m.ref, 'replied');
            logAction('Replied to message', m.ref);
          }}
        >
          Reply by email
        </a>
      </DialogFoot>
    </Dialog>
  );
}
