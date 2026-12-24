import { Link, Navigate, useLocation, useSearchParams } from 'react-router';
import { loginPath } from '@/config/links';
import { PROFESSIONS } from '@/data/professions';
import { usePage } from '@/hooks/usePage';
import { useSettings } from '@/hooks/useSettings';
import { useStoreVersion } from '@/hooks/useStore';
import { formatClock, formatDate, formatStamp, formatTime } from '@/lib/dates';
import { splitGst } from '@/lib/format';
import { getBooking, isRefunded } from '@/services/bookings';
import { getExpert } from '@/services/experts';
import { getAdminSession, getSession } from '@/services/session';
import type { Booking, Payment } from '@/types';

const LONG_DATE: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };
const rupees = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Visible to the client who booked, and to admins, who open it with &admin=1. */
export function Component() {
  useStoreVersion();
  const [params] = useSearchParams();
  const { pathname, search } = useLocation();
  const booking = getBooking(params.get('id') ?? '');
  const asAdmin = params.get('admin') === '1' && !!getAdminSession();
  const session = getSession();
  const allowed = asAdmin || (session?.role === 'client' && booking?.client.email === session.email);
  const visible = allowed && booking?.payment;
  usePage('invoice', visible ? `Invoice ${booking.invoiceNo} | Counsellore` : undefined);

  if (!asAdmin && session?.role !== 'client') return <Navigate to={loginPath(pathname + search)} replace />;
  return (
    <>
      <div className="bar">
        <Link to={asAdmin ? '/admin/payments' : '/account/invoices'} className="back">
          ← Back to {asAdmin ? 'payments' : 'invoices'}
        </Link>
        {visible && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
            Print or save as PDF
          </button>
        )}
      </div>
      <main id="main">
        <div className="sheet">
          <div className="band" />
          <div className="inner">
            {visible && booking.payment ? (
              <Invoice booking={booking} payment={booking.payment} />
            ) : (
              <>
                <h1 style={{ fontSize: 28, marginBottom: 10 }}>Invoice not found</h1>
                <p className="muted" style={{ marginBottom: 20 }}>
                  This invoice does not exist, or it belongs to a different account.
                </p>
                <Link className="btn btn-primary" to="/account/invoices">
                  Go to my invoices
                </Link>
              </>
            )}
          </div>
        </div>
      </main>
    </>
  );
}

function Invoice({ booking, payment }: { booking: Booking; payment: Payment }) {
  const { company, supportEmail, supportPhone } = useSettings();
  const expert = getExpert(booking.expertId);
  const { taxable, gst } = splitGst(booking.fee);
  const paidAt = new Date(payment.paidAt);
  const refunded = isRefunded(booking);
  const stateCode = company.gstin.slice(0, 2);
  const ink = { color: 'var(--ink)' };

  return (
    <>
      <div className="top">
        <div>
          <img src="/assets/logo.png" alt="Counsellore. Your Business. Our Expertise." />
          <div className="from">
            <b style={ink}>{company.name}</b>
            <br />
            {company.address}
            <br />
            GSTIN: <b style={ink}>{company.gstin}</b> · State code: {stateCode}
            {stateCode === '24' && ' (Gujarat)'}
            <br />
            {supportEmail} · {supportPhone}
          </div>
        </div>
        <div className="title">
          <h1>Tax Invoice</h1>
          <div className="no">{booking.invoiceNo}</div>
          <div className={refunded ? 'paid refunded' : 'paid'}>{refunded ? 'REFUNDED' : 'PAID'}</div>
        </div>
      </div>
      <div className="meta">
        <div>
          <h2>Billed to</h2>
          <p>
            <b>{booking.client.name}</b>
            <br />
            {booking.client.email}
            <br />
            {booking.client.phone}
          </p>
        </div>
        <div>
          <h2>Invoice date</h2>
          <p>
            <b>{formatDate(paidAt, LONG_DATE)}</b>
          </p>
        </div>
        <div>
          <h2>Booking</h2>
          <p>
            <b>{booking.id}</b>
            <br />
            Consultation by phone
            {booking.status === 'cancelled' && (
              <>
                <br />
                Cancelled
              </>
            )}
          </p>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col">Description</th>
            <th scope="col">HSN</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <div className="d">Expert consultation, up to {booking.minutes} minutes</div>
              <div className="s">
                With {expert && PROFESSIONS[expert.role].short} {expert?.name ?? 'Expert'}
                <br />
                {formatDate(booking.date, { weekday: 'long', ...LONG_DATE })}, {formatTime(booking.time)} IST
              </div>
              <div className="s">Management consultancy services</div>
            </td>
            <td>{company.hsn}</td>
            <td>{rupees(taxable)}</td>
          </tr>
        </tbody>
      </table>
      <div className="totals">
        <div>
          <span>Taxable value</span>
          <span>{rupees(taxable)}</span>
        </div>
        <div>
          <span>GST @ 18%</span>
          <span>{rupees(gst)}</span>
        </div>
        <div className="grand">
          <span>Total paid</span>
          <span>{rupees(booking.fee)}</span>
        </div>
        {refunded && (
          <div style={{ color: 'var(--red)' }}>
            <span>Refunded on {formatStamp(booking.refund?.at)}</span>
            <span>−{rupees(booking.fee)}</span>
          </div>
        )}
      </div>
      <div className="pay">
        <div>
          <span>Paid via</span>
          {payment.method}
        </div>
        <div>
          <span>Payment ID</span>
          {payment.paymentId}
        </div>
        <div>
          <span>Paid on</span>
          {formatStamp(payment.paidAt)}, {formatClock(paidAt)}
        </div>
      </div>
      <p className="foot">
        This is a computer-generated invoice and does not need a signature. GST is split into CGST and SGST, or charged
        as IGST, according to the place of supply. Refunds follow our refund policy.
      </p>
    </>
  );
}
