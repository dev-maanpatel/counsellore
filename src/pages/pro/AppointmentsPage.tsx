import { Link } from 'react-router';
import { Avatar } from '@/components/experts/Avatar';
import { PageHead } from '@/components/layout/AppShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { usePageMeta } from '@/hooks/usePage';
import { useStored } from '@/hooks/useStore';
import { addDays, formatDate, formatTime, greeting, parseYmd, relativeDay, today, toYmd } from '@/lib/dates';
import { firstName, plural, telHref } from '@/lib/format';
import { useToast } from '@/providers/toast';
import { bookingsForExpert, bookingState, updateBooking } from '@/services/bookings';
import { slotsFor } from '@/services/experts';
import type { Booking, Role } from '@/types';
import { useExpert } from './ProLayout';

export function Component() {
  usePageMeta({ title: 'Appointments | Counsellore', noindex: true });
  const expert = useExpert();
  const all = useStored(() => bookingsForExpert(expert.id)).filter((b) => b.status !== 'cancelled');
  const upcoming = all.filter((b) => bookingState(b) === 'upcoming');
  const completed = all.filter((b) => bookingState(b) === 'completed').reverse();
  const [next, ...later] = upcoming;
  const openSlots = Array.from({ length: 7 }, (_, i) => slotsFor(expert, addDays(today(), i + 1)).length).reduce(
    (sum, n) => sum + n,
    0,
  );
  const stats: [number, string][] = [
    [all.filter((b) => b.date === toYmd(today())).length, 'Calls today'],
    [upcoming.length, 'Upcoming'],
    [completed.length, 'Completed'],
    [openSlots, 'Open slots, next 7 days'],
  ];

  return (
    <section className="view on">
      <PageHead
        title={`${greeting()}, ${firstName(expert.name)}.`}
        sub={`${formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })} · ${
          upcoming.length
            ? `${upcoming.length} upcoming ${upcoming.length === 1 ? 'call' : 'calls'}`
            : 'No calls booked yet'
        }`}
      >
        <Link to="/pro-dashboard/schedule" className="btn btn-ghost">
          Manage schedule
        </Link>
      </PageHead>
      <div className="stats">
        {stats.map(([n, label]) => (
          <div className="stat" key={label}>
            <b>{n}</b>
            <span>{label}</span>
          </div>
        ))}
      </div>
      {!all.length && (
        <EmptyState
          title="No bookings yet"
          text={`Clients book the times you open in your schedule. You have ${plural(openSlots, 'open slot')} in the next 7 days.`}
        >
          <Link className="btn btn-primary" to="/pro-dashboard/schedule">
            Open more slots
          </Link>
        </EmptyState>
      )}
      {next && <AppointmentRow booking={next} role={expert.role} isNext />}
      <AppointmentList title="Also coming up" bookings={later} role={expert.role} />
      <AppointmentList title="Completed" bookings={completed} role={expert.role} />
    </section>
  );
}

function AppointmentList({ title, bookings, role }: { title: string; bookings: Booking[]; role: Role }) {
  if (!bookings.length) return null;
  return (
    <>
      <h3 className="sec" style={{ marginTop: 28 }}>
        {title}
      </h3>
      <div className="bk-list">
        {bookings.map((b) => (
          <AppointmentRow key={b.id} booking={b} role={role} />
        ))}
      </div>
    </>
  );
}

function AppointmentRow({ booking, role, isNext }: { booking: Booking; role: Role; isNext?: boolean }) {
  const toast = useToast();
  const { client, question, date, time } = booking;
  const upcoming = bookingState(booking) === 'upcoming';
  const complete = () => {
    updateBooking(booking.id, { status: 'completed', completedAt: new Date().toISOString() });
    toast('Marked as completed');
  };
  return (
    <div className={isNext ? 'bk bk--next' : 'bk'}>
      <Avatar person={{ name: client.name, role }} />
      <div>
        {isNext && (
          <>
            <p className="small muted">Next call</p>
            <p className="when">
              {relativeDay(parseYmd(date))}, {formatTime(time)}
            </p>
          </>
        )}
        <h3>
          {client.name}{' '}
          {upcoming ? <span className="tag tag--teal">Confirmed</span> : <span className="tag">Completed</span>}
        </h3>
        <p className="meta">
          {!isNext && `${formatDate(date)}, ${formatTime(time)} · `}Call{' '}
          <a href={telHref(client.phone)}>
            <b>{client.phone}</b>
          </a>
        </p>
        <p className="q">
          <b>Question:</b> {question}
        </p>
      </div>
      <div className="actions">
        {upcoming && (
          <>
            <a className="btn btn-primary btn-sm" href={telHref(client.phone)}>
              Call client
            </a>
            <button type="button" className="btn btn-ghost btn-sm" onClick={complete}>
              Mark completed
            </button>
          </>
        )}
      </div>
    </div>
  );
}
