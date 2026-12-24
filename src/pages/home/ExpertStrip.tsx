import { Link } from 'react-router';
import { BookExpertLink } from '@/components/experts/BookExpertLink';
import { SplitText } from '@/components/motion/SplitText';
import { PROFESSIONS } from '@/data/professions';
import { useStored } from '@/hooks/useStore';
import { relativeDay } from '@/lib/dates';
import { getExpertsByAvailability } from '@/services/experts';

/** The six experts free soonest. */
export function ExpertStrip() {
  const experts = useStored(getExpertsByAvailability)
    .filter((e) => e.next)
    .slice(0, 6);
  return (
    <section className="s experts-band" data-scrub=".55" data-start="1.05">
      <div className="wrap">
        <div className="s-head">
          <div>
            <span className="eyebrow">Meet the experts</span>
            <SplitText>
              Real professionals.
              <br />
              Verified credentials.
            </SplitText>
          </div>
          <Link to="/experts" className="btn btn-ghost rv">
            See all experts →
          </Link>
        </div>
        <div className="xs" id="xs" data-scrub=".75" data-start="1">
          {experts.map((e) => (
            <BookExpertLink key={e.id} expert={e}>
              <span>
                {PROFESSIONS[e.role].short} · {e.specialisations.slice(0, 2).join(', ')}
              </span>
              <div className="nx">Next: {e.next && relativeDay(e.next.date)}</div>
            </BookExpertLink>
          ))}
        </div>
      </div>
    </section>
  );
}
