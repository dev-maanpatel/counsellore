import { Link } from 'react-router';
import { DialogBody, DialogFoot } from '@/components/ui/Dialog';
import { Icon } from '@/components/ui/Icon';
import { loginPath } from '@/config/links';
import { downloadCalendarEvent } from '@/lib/calendar';
import { formatDate, formatTime } from '@/lib/dates';
import { firstName } from '@/lib/format';
import { getSession } from '@/services/session';
import type { Booking, Expert } from '@/types';

interface Props {
  expert: Expert;
  booking: Booking;
  moved: boolean;
  onClose: () => void;
}

export function DoneStep({ expert, booking, moved, onClose }: Props) {
  const signedIn = !!getSession();
  return (
    <>
      <DialogBody className="bk-done">
        <span className="bk-done__icon">
          <Icon name="check" strokeWidth={2.4} />
        </span>
        <h3>{moved ? 'Booking moved' : 'Booking confirmed'}</h3>
        <p>
          <b>
            {formatDate(booking.date, { weekday: 'long', day: 'numeric', month: 'long' })} at {formatTime(booking.time)}{' '}
            IST.
          </b>{' '}
          {firstName(expert.name)} will call you on {booking.client.phone}.
        </p>
        <p className="muted small">
          Booking {booking.id}. Invoice {booking.invoiceNo}
        </p>
        {!signedIn && (
          <p className="bk-note">
            Added to the account for {booking.client.email}. Sign in to see it with your invoice.
          </p>
        )}
      </DialogBody>
      <DialogFoot>
        <button type="button" className="btn btn-ghost" onClick={() => downloadCalendarEvent(booking, expert)}>
          <Icon name="calendar" />
          Add to calendar
        </button>
        <Link className="btn btn-primary" to={signedIn ? '/account' : loginPath('/account')} onClick={onClose}>
          {signedIn ? 'View my bookings' : 'Sign in to see it'}
        </Link>
      </DialogFoot>
    </>
  );
}
