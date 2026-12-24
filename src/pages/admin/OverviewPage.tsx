import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Avatar } from '@/components/experts/Avatar';
import { PROFESSIONS } from '@/data/professions';
import { useSettings } from '@/hooks/useSettings';
import { formatDate, formatTime, greeting, parseYmd, relativeDay, timeAgo, today, toYmd } from '@/lib/dates';
import { firstName, formatMoney } from '@/lib/format';
import { getApplications } from '@/services/applications';
import { getAuditLog } from '@/services/audit';
import { bookingState, bookingsToday, byDate, getBookings, isRefunded } from '@/services/bookings';
import { expertName, getExpert, getExperts } from '@/services/experts';
import { getMessages, getWaitlist } from '@/services/inbox';
import type { Booking } from '@/types';
import { useAdmin } from './AdminLayout';
import { AdminPage } from './components/AdminPage';

const totalFees = (list: Booking[]) => list.reduce((sum, b) => sum + b.fee, 0);

export function Component() {
  const admin = useAdmin();
  const { bookingsOpen } = useSettings();
  const all = getBookings();
  const kept = all.filter((b) => b.payment && !isRefunded(b));
  const month = toYmd(today()).slice(0, 7);
  const thisMonth = kept.filter((b) => b.payment?.paidAt.slice(0, 7) === month);
  const upcoming = all.filter((b) => bookingState(b) === 'upcoming').sort(byDate);
  const pending = getApplications().filter((a) => a.status === 'pending');
  const messages = getMessages().filter((m) => m.status === 'new');
  const activity = recentActivity();

  return (
    <AdminPage
      title={`${greeting()}${admin.name && admin.name !== 'Admin' ? `, ${firstName(admin.name)}` : ''}.`}
      sub={
        <>
          {formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          {!bookingsOpen && (
            <>
              {' '}
              · <b style={{ color: 'var(--red)' }}>Bookings are paused</b>
            </>
          )}
        </>
      }
      actions={
        <>
          <Link className="btn btn-ghost" to="/admin/settings">
            Settings
          </Link>
          <Link className="btn btn-primary" to="/admin/insights/new">
            Write a post
          </Link>
        </>
      }
    >
      <div className="kpis">
        <Kpi to="/admin/appointments" value={bookingsToday().length} label="Calls today">
          {upcoming.length} upcoming in total
        </Kpi>
        <Kpi to="/admin/payments" value={formatMoney(totalFees(thisMonth))} label="Revenue this month">
          {formatMoney(totalFees(kept))} all time, after refunds
        </Kpi>
        <Kpi
          to="/admin/professionals/applications"
          value={pending.length}
          label="Applications to review"
          alert={pending.length > 0}
        >
          {getExperts().length} active professionals
        </Kpi>
        <Kpi to="/admin/inbox" value={messages.length} label="New messages" alert={messages.length > 0}>
          {getWaitlist().length} on waitlists
        </Kpi>
      </div>

      <div className="cols">
        <div>
          <Box
            title="Next calls"
            link={['/admin/appointments', 'All appointments']}
            empty="No upcoming calls. Bookings made on the website show here."
          >
            {upcoming.slice(0, 6).map((b) => {
              const name = expertName(b.expertId);
              return (
                <li key={b.id}>
                  <Avatar person={getExpert(b.expertId) ?? { name, role: 'ca' }} />
                  <div className="grow">
                    <b>
                      {b.client.name} with {name}
                    </b>
                    <span className="clip" style={{ display: 'block' }}>
                      {b.question}
                    </span>
                  </div>
                  <span className="when">
                    {relativeDay(parseYmd(b.date))}, {formatTime(b.time)}
                  </span>
                </li>
              );
            })}
          </Box>
          <Box
            title="Applications waiting"
            link={['/admin/professionals/applications', 'Review']}
            empty="Nothing to review. New applications from the Join page show here."
          >
            {pending.slice(0, 5).map((a) => (
              <li key={a.ref}>
                <Avatar person={{ name: a.name, role: a.profession }} />
                <div className="grow">
                  <b>{a.name}</b>
                  <span>
                    {PROFESSIONS[a.profession].label} · {PROFESSIONS[a.profession].body} {a.membership}
                  </span>
                </div>
                <span className="when">{timeAgo(a.submittedAt)}</span>
              </li>
            ))}
          </Box>
        </div>
        <div>
          <Box title="Recent activity" link={['/admin/activity', 'Full log']} empty="Nothing yet.">
            {activity.map((e, i) => (
              <li key={i}>
                <div className="grow">{e.text}</div>
                <span className="when">{timeAgo(e.at)}</span>
              </li>
            ))}
          </Box>
          <Box title="Messages" link={['/admin/inbox', 'Inbox']} empty="No unread messages.">
            {messages
              .slice(-5)
              .reverse()
              .map((m) => (
                <li key={m.ref}>
                  <div className="grow">
                    <b>{m.name}</b>
                    <span>{m.topic}</span>
                  </div>
                  <span className="when">{timeAgo(m.at)}</span>
                </li>
              ))}
          </Box>
        </div>
      </div>
    </AdminPage>
  );
}

interface KpiProps {
  to: string;
  value: ReactNode;
  label: string;
  alert?: boolean;
  children: ReactNode;
}
const Kpi = ({ to, value, label, alert, children }: KpiProps) => (
  <Link className={alert ? 'kpi kpi--alert' : 'kpi'} to={to}>
    <b>{value}</b>
    <span>{label}</span>
    <small>{children}</small>
  </Link>
);

interface BoxProps {
  title: string;
  link: [to: string, label: string];
  empty: string;
  children: ReactNode[];
}
const Box = ({ title, link: [to, label], empty, children }: BoxProps) => (
  <div className="box">
    <h2>
      {title} <Link to={to}>{label}</Link>
    </h2>
    {children.length ? <ul className="mini">{children}</ul> : <p className="empty-line">{empty}</p>}
  </div>
);

/** Latest events on the site and actions by admins, newest first. */
function recentActivity(): { at: string; text: ReactNode }[] {
  const events: { at: string; text: ReactNode }[] = [];
  getBookings().forEach((b) => {
    events.push({
      at: b.createdAt,
      text: (
        <>
          <b>{b.client.name}</b> booked {expertName(b.expertId)}
        </>
      ),
    });
    if (b.cancelledAt) {
      events.push({
        at: b.cancelledAt,
        text: (
          <>
            <b>{b.client.name}</b>'s call was cancelled{b.cancelledBy === 'admin' && ' by an admin'}
          </>
        ),
      });
    }
  });
  getApplications().forEach((a) =>
    events.push({
      at: a.submittedAt,
      text: (
        <>
          <b>{a.name}</b> applied to join as a {PROFESSIONS[a.profession].short}
        </>
      ),
    }),
  );
  getMessages().forEach((m) =>
    events.push({
      at: m.at,
      text: (
        <>
          <b>{m.name}</b> sent a message
        </>
      ),
    }),
  );
  getAuditLog()
    .slice(0, 30)
    .forEach((l) => events.push({ at: l.at, text: l.detail ? `${l.action}: ${l.detail}` : l.action }));
  return events.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
}
