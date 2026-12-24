import { useState } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { useStored } from '@/hooks/useStore';
import { addDays, formatDate, formatTime, today, toYmd } from '@/lib/dates';
import { downloadCsv } from '@/lib/files';
import { matches, plural } from '@/lib/format';
import { logAction } from '@/services/audit';
import { bookingState, byDate, getBookings, isPast } from '@/services/bookings';
import { expertName, getAllExperts } from '@/services/experts';
import type { Booking } from '@/types';
import { AdminPage } from './components/AdminPage';
import { BookingDetailDialog } from './components/BookingDetailDialog';
import { FilterSelect, SearchBox } from './components/filters';
import { ClickableRow, Table } from './components/Table';
import { BookingTag } from './components/tags';
import { useFilters } from './useFilters';

/** Upcoming first, soonest at the top; then the rest, latest first. */
function byRelevance(a: Booking, b: Booking) {
  const aUp = bookingState(a) === 'upcoming';
  const bUp = bookingState(b) === 'upcoming';
  if (aUp !== bUp) return aUp ? -1 : 1;
  return aUp ? byDate(a, b) : byDate(b, a);
}

const inPeriod = (b: Booking, when: string) => {
  const now = toYmd(today());
  if (when === 'today') return b.date === now;
  if (when === 'week') return b.date >= now && b.date <= toYmd(addDays(today(), 7));
  return when !== 'past' || isPast(b);
};

function exportCsv(bookings: Booking[]) {
  downloadCsv(
    'counsellore-appointments.csv',
    [
      'Booking ID',
      'Invoice',
      'Date',
      'Time',
      'Status',
      'Client',
      'Email',
      'Phone',
      'Expert',
      'Question',
      'Fee',
      'Payment ID',
      'Paid at',
      'Refund',
    ],
    bookings.map((b) => [
      b.id,
      b.invoiceNo,
      b.date,
      b.time,
      bookingState(b),
      b.client.name,
      b.client.email,
      b.client.phone,
      expertName(b.expertId),
      b.question,
      b.fee,
      b.payment?.paymentId,
      b.payment?.paidAt,
      b.refund?.status,
    ]),
  );
  logAction('Exported appointments');
}

export function Component() {
  const all = useStored(getBookings);
  const [filters, change] = useFilters('appointments', { query: '', state: 'all', when: 'all', expert: '' });
  const [openId, setOpenId] = useState('');
  const { query, state, when, expert } = filters;
  const rows = all
    .filter(
      (b) =>
        (state === 'all' || bookingState(b) === state) &&
        (!expert || b.expertId === expert) &&
        inPeriod(b, when) &&
        matches(
          query,
          b.id,
          b.invoiceNo,
          b.client.name,
          b.client.email,
          b.client.phone,
          expertName(b.expertId),
          b.question,
        ),
    )
    .sort(byRelevance);
  const experts = getAllExperts().sort((a, b) => a.name.localeCompare(b.name));

  return (
    <AdminPage
      title="Appointments"
      sub="Every consultation booked on the website. Open one to call, move, complete, cancel or refund it."
      actions={
        <button type="button" className="btn btn-ghost" disabled={!all.length} onClick={() => exportCsv(all)}>
          Export CSV
        </button>
      }
    >
      <div className="toolbar">
        <SearchBox
          label="Search by client, expert, phone or booking ID"
          value={query}
          onChange={(v) => change({ query: v })}
        />
        <FilterSelect
          label="Status"
          value={state}
          onChange={(v) => change({ state: v })}
          options={[
            { value: 'all', label: 'All statuses' },
            { value: 'upcoming', label: 'Upcoming' },
            { value: 'completed', label: 'Completed' },
            { value: 'cancelled', label: 'Cancelled' },
          ]}
        />
        <FilterSelect
          label="When"
          value={when}
          onChange={(v) => change({ when: v })}
          options={[
            { value: 'all', label: 'Any date' },
            { value: 'today', label: 'Today' },
            { value: 'week', label: 'Next 7 days' },
            { value: 'past', label: 'Past' },
          ]}
        />
        <FilterSelect
          label="Expert"
          value={expert}
          onChange={(v) => change({ expert: v })}
          options={[{ value: '', label: 'All experts' }, ...experts.map((e) => ({ value: e.id, label: e.name }))]}
        />
        <span className="count">{plural(rows.length, 'appointment')}</span>
      </div>

      {!all.length && (
        <EmptyState
          title="No appointments yet"
          text="When a client books a consultation on the website, it appears here."
        >
          <a className="btn btn-ghost" href="/experts" target="_blank" rel="noopener">
            Open the expert directory
          </a>
        </EmptyState>
      )}
      {all.length > 0 && !rows.length && (
        <EmptyState title="No appointments match" text="Try a different search or filter." />
      )}
      {rows.length > 0 && (
        <Table columns={['When', 'Client', 'Expert', 'Question', 'Status']}>
          {rows.map((b) => (
            <ClickableRow key={b.id} onOpen={() => setOpenId(b.id)}>
              <td data-label="When" className="nowrap">
                <b>{formatDate(b.date, { day: 'numeric', month: 'short' })}</b>
                <span className="sub">{formatTime(b.time)}</span>
              </td>
              <td data-label="Client">
                <b>{b.client.name}</b>
                <span className="sub">{b.client.phone}</span>
              </td>
              <td data-label="Expert">{expertName(b.expertId)}</td>
              <td data-label="Question">
                <div className="clip">{b.question}</div>
              </td>
              <td data-label="Status">
                <BookingTag booking={b} />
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
      {openId && <BookingDetailDialog id={openId} onClose={() => setOpenId('')} />}
    </AdminPage>
  );
}
