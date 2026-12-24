import { EmptyState } from '@/components/ui/EmptyState';
import { useStored } from '@/hooks/useStore';
import { formatTime, relativeDay, timeAgo } from '@/lib/dates';
import { logAction } from '@/services/audit';
import { getExpert, nextSlot } from '@/services/experts';
import { getWaitlist, leaveWaitlist } from '@/services/inbox';

/** WhatsApp needs the country code. */
const whatsappDigits = (phone: string) => {
  const digits = phone.replace(/\D/g, '');
  return digits.length === 10 ? `91${digits}` : digits;
};

export function WaitlistList() {
  const list = useStored(getWaitlist);
  if (!list.length) {
    return (
      <EmptyState
        title="Nobody is waiting"
        text="When an expert is fully booked, clients can leave their number to hear when slots open. They appear here."
      />
    );
  }
  const expertIds = [...new Set(list.map((w) => w.expertId))];
  return (
    <>
      <p className="muted" style={{ marginBottom: 16 }}>
        Open more slots for these experts, or message the clients when there is time free.
      </p>
      {expertIds.map((id) => {
        const expert = getExpert(id);
        const next = expert && nextSlot(expert);
        const waiting = list.filter((w) => w.expertId === id);
        const message = `Hi, this is Counsellore. ${expert?.name ?? 'The expert'} has new slots open. Book here: ${
          window.location.origin
        }/experts?q=${encodeURIComponent(expert?.name ?? '')}`;
        return (
          <div className="box" key={id}>
            <h2>
              {expert?.name ?? 'Removed expert'}{' '}
              <span className="muted" style={{ fontFamily: 'var(--sans)', fontSize: 13.5, fontWeight: 500 }}>
                {waiting.length} waiting ·{' '}
                {next ? `next free ${relativeDay(next.date)}, ${formatTime(next.time)}` : 'still fully booked'}
              </span>
            </h2>
            <ul className="mini">
              {waiting.map((w) => (
                <li key={w.at}>
                  <div className="grow">
                    <b>{w.phone}</b>
                    <span>Asked {timeAgo(w.at)}</span>
                  </div>
                  <a
                    className="btn btn-ghost btn-sm"
                    target="_blank"
                    rel="noopener"
                    href={`https://wa.me/${whatsappDigits(w.phone)}?text=${encodeURIComponent(message)}`}
                  >
                    WhatsApp
                  </a>
                  <button
                    type="button"
                    className="btn btn-link btn-sm"
                    onClick={() => {
                      leaveWaitlist(w);
                      logAction('Removed waitlist entry');
                    }}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </>
  );
}
