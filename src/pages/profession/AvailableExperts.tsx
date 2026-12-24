import { Avatar } from '@/components/experts/Avatar';
import { useStored } from '@/hooks/useStore';
import { formatTime, relativeDay } from '@/lib/dates';
import { useBooking } from '@/providers/booking';
import { getExpertsByAvailability } from '@/services/experts';
import type { Role } from '@/types';

/** The four experts of one profession who are free soonest. */
export function AvailableExperts({ role }: { role: Role }) {
  const openBooking = useBooking();
  const experts = useStored(getExpertsByAvailability)
    .filter((e) => e.role === role)
    .slice(0, 4);
  if (!experts.length) return <p className="who">No experts listed yet.</p>;
  return (
    <div>
      {experts.map((e) => (
        <button key={e.id} type="button" className="who" onClick={() => openBooking({ expertId: e.id })}>
          <Avatar person={e} />
          <div>
            <b>{e.name}</b>
            <span>{e.specialisations.slice(0, 3).join(' · ')}</span>
          </div>
          <div className="nx">
            {e.next ? (
              <>
                Next available
                <strong>
                  {relativeDay(e.next.date)}, {formatTime(e.next.time)}
                </strong>
              </>
            ) : (
              <>
                Fully booked<strong style={{ color: 'var(--muted)' }}>Get notified</strong>
              </>
            )}
          </div>
        </button>
      ))}
    </div>
  );
}
