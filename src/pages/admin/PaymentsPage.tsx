import { useState } from 'react';
import { Avatar } from '@/components/experts/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { useSettings } from '@/hooks/useSettings';
import { useStored } from '@/hooks/useStore';
import { formatDate, formatStamp } from '@/lib/dates';
import { downloadCsv } from '@/lib/files';
import { formatMoney, plural, splitGst } from '@/lib/format';
import { logAction } from '@/services/audit';
import { bookingState, getBookings, isRefunded } from '@/services/bookings';
import { expertName, getExpert } from '@/services/experts';
import type { Booking, Payment } from '@/types';
import { AdminPage } from './components/AdminPage';
import { BookingDetailDialog } from './components/BookingDetailDialog';
import { FilterSelect } from './components/filters';
import { ClickableRow, Table } from './components/Table';

type PaidBooking = Booking & { payment: Payment };

const monthOf = (b: PaidBooking) => b.payment.paidAt.slice(0, 7);
const monthLabel = (m: string) => formatDate(`${m}-01`, { month: 'long', year: 'numeric' });
const totalFees = (list: Booking[]) => list.reduce((sum, b) => sum + b.fee, 0);

export function Component() {
  const { company } = useSettings();
  const paid = useStored(getBookings)
    .filter((b): b is PaidBooking => !!b.payment)
    .sort((a, b) => b.payment.paidAt.localeCompare(a.payment.paidAt));
  const [month, setMonth] = useState('');
  const [openId, setOpenId] = useState('');
  const rows = paid.filter((b) => !month || monthOf(b) === month);
  const refunded = rows.filter(isRefunded);
  const net = totalFees(rows) - totalFees(refunded);
  const byExpert = [...new Set(rows.map((b) => b.expertId))]
    .map((id) => {
      const calls = rows.filter((b) => b.expertId === id);
      return {
        id,
        booked: calls.length,
        completed: calls.filter((b) => bookingState(b) === 'completed').length,
        net: totalFees(calls.filter((b) => !isRefunded(b))),
      };
    })
    .sort((a, b) => b.net - a.net);

  const exportCsv = () => {
    downloadCsv(
      `counsellore-payments${month && `-${month}`}.csv`,
      [
        'Invoice',
        'Invoice date',
        'Booking ID',
        'Client',
        'Client email',
        'Expert',
        'HSN',
        'Taxable value',
        'GST 18%',
        'Total',
        'Payment ID',
        'Refunded on',
      ],
      rows.map((b) => {
        const { taxable, gst } = splitGst(b.fee);
        return [
          b.invoiceNo,
          b.payment.paidAt.slice(0, 10),
          b.id,
          b.client.name,
          b.client.email,
          expertName(b.expertId),
          company.hsn,
          taxable,
          gst,
          b.fee,
          b.payment.paymentId,
          b.refund?.at.slice(0, 10),
        ];
      }),
    );
    logAction('Exported payments', month ? monthLabel(month) : 'All time');
  };

  return (
    <AdminPage
      title="Payments"
      sub="Consultation fees collected through Razorpay, refunds, and what each professional brought in."
      actions={
        paid.length > 0 && (
          <button type="button" className="btn btn-ghost" onClick={exportCsv}>
            Export for accounts (CSV)
          </button>
        )
      }
    >
      {paid.length ? (
        <>
          <div className="toolbar">
            <FilterSelect
              label="Month"
              value={month}
              onChange={setMonth}
              options={[
                { value: '', label: 'All time' },
                ...[...new Set(paid.map(monthOf))].map((m) => ({ value: m, label: monthLabel(m) })),
              ]}
            />
          </div>
          <div className="kpis">
            <Kpi value={totalFees(rows)} label="Collected" note={plural(rows.length, 'paid booking')} />
            <Kpi value={totalFees(refunded)} label="Refunded" note={plural(refunded.length, 'refund')} />
            <Kpi value={net} label="Net of refunds" note="Including GST" />
            <Kpi value={splitGst(net).gst} label="GST in net revenue" note="18%, included in the fee" />
          </div>
          <div className="cols">
            <div>
              <h2 style={{ fontSize: 19, marginBottom: 12 }}>Transactions</h2>
              <Table columns={['Paid', 'Invoice', 'Client', 'Amount', 'Status']} numeric={['Amount']} actions={false}>
                {rows.map((b) => (
                  <ClickableRow key={b.id} onOpen={() => setOpenId(b.id)}>
                    <td data-label="Paid" className="nowrap">
                      {formatStamp(b.payment.paidAt)}
                    </td>
                    <td data-label="Invoice">
                      <a href={`/invoice?id=${b.id}&admin=1`} target="_blank" rel="noopener">
                        {b.invoiceNo}
                      </a>
                      <span className="sub">{b.payment.paymentId}</span>
                    </td>
                    <td data-label="Client">
                      <b>{b.client.name}</b>
                      <span className="sub">with {expertName(b.expertId)}</span>
                    </td>
                    <td data-label="Amount" className="num">
                      {formatMoney(b.fee)}
                    </td>
                    <td data-label="Status">
                      {isRefunded(b) ? (
                        <span className="tag tag--red">Refunded</span>
                      ) : (
                        <span className="tag tag--teal">Paid</span>
                      )}
                    </td>
                  </ClickableRow>
                ))}
              </Table>
            </div>
            <div>
              <div className="box">
                <h2>By professional</h2>
                <ul className="mini">
                  {byExpert.map((x) => (
                    <li key={x.id}>
                      <Avatar person={getExpert(x.id) ?? { name: 'Removed expert', role: 'ca' }} />
                      <div className="grow">
                        <b>{expertName(x.id)}</b>
                        <span>
                          {x.booked} booked, {x.completed} completed
                        </span>
                      </div>
                      <span className="when" style={{ color: 'var(--ink)', fontWeight: 600 }}>
                        {formatMoney(x.net)}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="hint" style={{ marginTop: 12 }}>
                  Fees collected, net of refunds. Payouts follow the professional terms.
                </p>
              </div>
            </div>
          </div>
        </>
      ) : (
        <EmptyState
          title="No payments yet"
          text="Fees paid when clients book a consultation show here, with refunds and invoices."
        />
      )}
      {openId && <BookingDetailDialog id={openId} onClose={() => setOpenId('')} />}
    </AdminPage>
  );
}

const Kpi = ({ value, label, note }: { value: number; label: string; note: string }) => (
  <div className="kpi">
    <b>{formatMoney(value)}</b>
    <span>{label}</span>
    <small>{note}</small>
  </div>
);
