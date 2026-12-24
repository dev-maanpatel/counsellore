import { Link } from 'react-router';
import { upcomingDeadlines, type Deadline } from '@/data/deadlines';
import { daysBetween, formatDate, today } from '@/lib/dates';

function DeadlineChip({ deadline }: { deadline: Deadline }) {
  const days = daysBetween(today(), deadline.date);
  if (days > 10) return <span className={deadline.tag === 'GST' ? 'chip gold' : 'chip'}>{deadline.tag}</span>;
  return <span className="chip red">{days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`}</span>;
}

export function DeadlineSection() {
  const due = upcomingDeadlines(5);
  const first = due[0];
  const last = due[due.length - 1];
  const spansMonths = first && last && first.date.getMonth() !== last.date.getMonth();
  return (
    <section className="s">
      <div className="wrap cal">
        <div className="rv rv-l">
          <span className="eyebrow">Compliance calendar</span>
          <h2>Never miss a deadline again.</h2>
          <p className="lead">
            The dates that matter for your taxes, GST and company filings. Unsure if one applies to you? Ask an expert
            before it becomes a penalty.
          </p>
          <Link to="/chartered-accountants#calendar" className="btn btn-ghost">
            See the full calendar →
          </Link>
        </div>
        <div className="cal-list" data-scrub=".75" data-start="1">
          <div className="top">
            <b>
              {first && formatDate(first.date, { month: 'long', year: 'numeric' })}
              {spansMonths && ' onwards'}
            </b>
            <span>Upcoming due dates</span>
          </div>
          <div className="cal-rows">
            {due.map((d) => (
              <div className="dl" key={d.name + d.date.getTime()}>
                <div className="date">
                  <b>{String(d.date.getDate()).padStart(2, '0')}</b>
                  <small>{formatDate(d.date, { month: 'short' })}</small>
                </div>
                <div>
                  <h5>{d.name}</h5>
                  <p>{d.who}</p>
                </div>
                <DeadlineChip deadline={d} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
