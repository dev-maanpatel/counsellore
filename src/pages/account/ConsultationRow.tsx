import { Link } from 'react-router';
import { Avatar } from '@/components/experts/Avatar';
import { Icon } from '@/components/ui/Icon';
import { PROFESSIONS } from '@/data/professions';
import { downloadCalendarEvent } from '@/lib/calendar';
import { formatDate, formatTime } from '@/lib/dates';
import { useBooking } from '@/providers/booking';
import { useConfirm } from '@/providers/confirm';
import { useToast } from '@/providers/toast';
import { bookingState, isRefunded, updateBooking } from '@/services/bookings';
import { getExpert } from '@/services/experts';
import type { Booking } from '@/types';

export function ConsultationRow({ booking, isNext }: { booking: Booking; isNext?: boolean }) {
  const openBooking = useBooking();
  const confirm = useConfirm();
  const toast = useToast();
  const expert = getExpert(booking.expertId);
  const state = bookingState(booking);
  const label = PROFESSIONS[expert?.role ?? 'ca'].label;
  const name = expert?.name ?? 'Expert';
  const when = `${formatDate(booking.date, { weekday: 'long', day: 'numeric', month: 'long' })}, ${formatTime(booking.time)}`;

  const cancel = () =>
    confirm({
      title: `Cancel your call with ${name}?`,
      message:
        'Under our refund policy, the fee is not refunded when you cancel a scheduled call. If the time no longer works, you can reschedule instead at no cost.',
      yes: 'Cancel the call',
      no: 'Keep my booking',
      danger: true,
      onYes: () => {
        updateBooking(booking.id, {
          status: 'cancelled',
          cancelledAt: new Date().toISOString(),
          cancelledBy: 'client',
        });
        toast('Call cancelled');
      },
    });

  return (
    <div className={isNext ? 'bk bk--next' : 'bk'}>
      <Avatar person={expert ?? { name, role: 'ca' }} />
      <div>
        {isNext && (
          <>
            <p className="small muted">Your next call</p>
            <p className="when">{when}</p>
          </>
        )}
        <h3>
          {name}{' '}
          {state === 'cancelled' && (
            <span className="tag tag--red">Cancelled{isRefunded(booking) && ', refunded'}</span>
          )}
          {state === 'completed' && <span className="tag">Completed</span>}
          {state === 'upcoming' && <span className="tag tag--teal">Confirmed</span>}
        </h3>
        <p className="meta">{isNext ? `${label} will call ${booking.client.phone}` : `${when}. ${label}`}</p>
        <p className="q">{booking.question}</p>
      </div>
      <div className="actions">
        {state === 'upcoming' ? (
          <>
            {expert && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => downloadCalendarEvent(booking, expert)}
              >
                <Icon name="calendar" width={16} height={16} /> Add to calendar
              </button>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => openBooking({ expertId: booking.expertId, rescheduleId: booking.id })}
            >
              Reschedule
            </button>
            <button type="button" className="btn btn-link btn-sm" onClick={cancel}>
              Cancel
            </button>
          </>
        ) : (
          <>
            <Link className="btn btn-ghost btn-sm" to={`/invoice?id=${booking.id}`}>
              Invoice
            </Link>
            {expert && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => openBooking({ expertId: expert.id })}
              >
                Book again
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
