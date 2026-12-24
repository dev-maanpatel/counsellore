import { useState } from 'react';
import { Avatar } from '@/components/experts/Avatar';
import { ExpertHandles } from '@/components/experts/ExpertHandles';
import { Icon } from '@/components/ui/Icon';
import { PROFESSIONS } from '@/data/professions';
import { formatTime, relativeDay } from '@/lib/dates';
import { useBooking } from '@/providers/booking';
import type { ExpertWithSlot } from '@/services/experts';

export function ExpertCard({ expert }: { expert: ExpertWithSlot }) {
  const openBooking = useBooking();
  const [bioOpen, setBioOpen] = useState(false);
  const { label, body } = PROFESSIONS[expert.role];
  const { next, specialisations, bio } = expert;
  const more = specialisations.length - 3;
  const book = () => openBooking({ expertId: expert.id });

  return (
    <article className="card">
      <div className="top">
        <Avatar person={expert} />
        <div>
          <h3>{expert.name}</h3>
          <div className="role">
            <Icon name="check" strokeWidth={2.4} />
            {label} · {body} verified
          </div>
        </div>
      </div>
      {bio && (
        <p className={bioOpen ? 'bio open' : 'bio'} title={bio} onClick={() => setBioOpen(!bioOpen)}>
          {bio}
        </p>
      )}
      <div className="tags">
        {specialisations.slice(0, 3).map((s) => (
          <span key={s} className="chip line">
            {s}
          </span>
        ))}
        {more > 0 && <span className="chip ink">+{more}</span>}
      </div>
      <ExpertHandles subs={expert.subs} />
      <div className="avail">
        {next ? (
          <>
            <div className="when ok">
              <span>
                <i className="dot" />
                Next available
              </span>
              <b>
                {relativeDay(next.date)}, {formatTime(next.time)}
              </b>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={book}>
              Book a slot
            </button>
          </>
        ) : (
          <>
            <div className="when">
              <span>
                <i className="dot off" />
                Fully booked
              </span>
              <b>New slots soon</b>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={book}>
              Get notified
            </button>
          </>
        )}
      </div>
    </article>
  );
}
