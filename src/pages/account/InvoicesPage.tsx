import { Link } from 'react-router';
import { PageHead } from '@/components/layout/AppShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { usePageMeta } from '@/hooks/usePage';
import { useStored } from '@/hooks/useStore';
import { formatDate, formatStamp } from '@/lib/dates';
import { formatMoney } from '@/lib/format';
import { bookingsForEmail, isRefunded } from '@/services/bookings';
import { expertName } from '@/services/experts';
import { useSession } from './AccountLayout';

export function Component() {
  usePageMeta({ title: 'Invoices | Counsellore', noindex: true });
  const { email } = useSession();
  const paid = useStored(() => bookingsForEmail(email))
    .filter((b) => b.payment)
    .reverse();
  return (
    <section className="view on">
      <PageHead title="Invoices" sub="A GST invoice for every consultation you have paid for." />
      {paid.length ? (
        <div className="tbl-wrap">
          <table className="tbl tbl--stack">
            <thead>
              <tr>
                <th scope="col">Invoice</th>
                <th scope="col">Paid on</th>
                <th scope="col">Consultation</th>
                <th scope="col">Amount</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {paid.map((b) => (
                <tr key={b.id}>
                  <td data-label="Invoice">
                    <b>{b.invoiceNo}</b>
                  </td>
                  <td data-label="Paid on" className="nowrap">
                    {formatStamp(b.payment?.paidAt)}
                  </td>
                  <td data-label="Consultation">
                    {expertName(b.expertId)}, {formatDate(b.date, { day: 'numeric', month: 'short' })}
                    {isRefunded(b) && (
                      <>
                        {' '}
                        <span className="tag tag--red">Refunded</span>
                      </>
                    )}
                  </td>
                  <td data-label="Amount" className="nowrap">
                    {formatMoney(b.fee)}
                  </td>
                  <td data-label="">
                    <Link className="btn btn-ghost btn-sm" to={`/invoice?id=${b.id}`}>
                      View invoice
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No invoices yet" text="Your GST invoice appears here as soon as you pay for a consultation.">
          <Link className="btn btn-primary" to="/experts">
            Find an expert
          </Link>
        </EmptyState>
      )}
    </section>
  );
}
