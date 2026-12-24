import { useState } from 'react';
import { Avatar } from '@/components/experts/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { useStored } from '@/hooks/useStore';
import { formatStamp } from '@/lib/dates';
import { downloadCsv } from '@/lib/files';
import { formatMoney, matches, plural } from '@/lib/format';
import { logAction } from '@/services/audit';
import { getClients, type ClientRecord } from '@/services/clients';
import { AdminPage } from './components/AdminPage';
import { ClientDialog } from './components/ClientDialog';
import { FilterSelect, SearchBox } from './components/filters';
import { ClickableRow, Table } from './components/Table';
import { ClientTag } from './components/tags';
import { useFilters } from './useFilters';

const hasStatus = (c: ClientRecord, status: string) => {
  if (status === 'booked') return c.bookings.length > 0;
  if (status === 'never') return !c.bookings.length;
  if (status === 'unverified') return c.hasAccount && !c.verified;
  return status !== 'blocked' || !!c.flag?.blocked;
};

function exportCsv(clients: ClientRecord[]) {
  downloadCsv(
    'counsellore-clients.csv',
    ['Name', 'Email', 'Phone', 'Joined', 'Number verified', 'Calls', 'Paid', 'Status'],
    clients.map((c) => [
      c.name,
      c.email,
      c.phone,
      c.createdAt,
      c.verified ? (c.verifiedAt ?? 'yes') : 'no',
      c.bookings.length,
      c.spent,
      c.flag?.blocked ? 'blocked' : 'active',
    ]),
  );
  logAction('Exported clients');
}

export function Component() {
  const all = useStored(getClients);
  const [{ query, status }, change] = useFilters('clients', { query: '', status: 'all' });
  const [openEmail, setOpenEmail] = useState('');
  const rows = all.filter((c) => hasStatus(c, status) && matches(query, c.name, c.email, c.phone));
  return (
    <AdminPage
      title="Clients"
      sub="Everyone who has signed up or booked a call. Block an account to stop it signing in and booking."
      actions={
        <button type="button" className="btn btn-ghost" disabled={!all.length} onClick={() => exportCsv(all)}>
          Export CSV
        </button>
      }
    >
      <div className="toolbar">
        <SearchBox label="Search by name, email or phone" value={query} onChange={(v) => change({ query: v })} />
        <FilterSelect
          label="Status"
          value={status}
          onChange={(v) => change({ status: v })}
          options={[
            { value: 'all', label: 'All clients' },
            { value: 'booked', label: 'Have booked' },
            { value: 'never', label: 'Never booked' },
            { value: 'unverified', label: 'Number not verified' },
            { value: 'blocked', label: 'Blocked' },
          ]}
        />
        <span className="count">{plural(rows.length, 'client')}</span>
      </div>
      {!all.length && (
        <EmptyState
          title="No clients yet"
          text="People who create an account or book a call on the website appear here."
        />
      )}
      {all.length > 0 && !rows.length && (
        <EmptyState title="No clients match" text="Try a different search or filter." />
      )}
      {rows.length > 0 && (
        <Table columns={['Client', 'Phone', 'Joined', 'Calls', 'Paid', 'Status']} numeric={['Calls', 'Paid']}>
          {rows.map((c) => (
            <ClickableRow key={c.email} onOpen={() => setOpenEmail(c.email)}>
              <td data-label="Client">
                <div className="who">
                  <Avatar person={{ name: c.name || c.email }} />
                  <div>
                    <b>{c.name || 'No name'}</b>
                    <span>{c.email}</span>
                  </div>
                </div>
              </td>
              <td data-label="Phone" className="nowrap">
                {c.phone}
              </td>
              <td data-label="Joined" className="nowrap">
                {formatStamp(c.createdAt)}
              </td>
              <td data-label="Calls" className="num">
                {c.bookings.length}
              </td>
              <td data-label="Paid" className="num">
                {formatMoney(c.spent)}
              </td>
              <td data-label="Status">
                <ClientTag client={c} />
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
      {openEmail && <ClientDialog email={openEmail} onClose={() => setOpenEmail('')} />}
    </AdminPage>
  );
}
