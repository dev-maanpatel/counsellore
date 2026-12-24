import { Link } from 'react-router';
import { PageHead } from '@/components/layout/AppShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { usePageMeta } from '@/hooks/usePage';
import { useSettings } from '@/hooks/useSettings';
import { useStored } from '@/hooks/useStore';
import { firstName } from '@/lib/format';
import { bookingsForEmail, bookingState } from '@/services/bookings';
import { useSession } from './AccountLayout';
import { ConsultationRow } from './ConsultationRow';

const FindExpert = () => (
  <Link className="btn btn-primary" to="/experts">
    Find an expert
  </Link>
);

export function Component() {
  usePageMeta({ title: 'Your consultations | Counsellore', noindex: true });
  const session = useSession();
  const { feeText } = useSettings();
  const all = useStored(() => bookingsForEmail(session.email));
  const [next, ...later] = all.filter((b) => bookingState(b) === 'upcoming');
  const past = all.filter((b) => bookingState(b) !== 'upcoming').reverse();
  const upcomingCount = next ? later.length + 1 : 0;
  return (
    <section className="view on">
      <PageHead
        title="Your consultations"
        sub={`Hello ${firstName(session.name)}. ${
          all.length ? `${upcomingCount} upcoming, ${past.length} past.` : 'Your consultations will appear here.'
        }`}
      >
        <Link to="/experts" className="btn btn-primary">
          Book a consultation
        </Link>
      </PageHead>

      {!all.length && (
        <EmptyState
          title="No consultations yet"
          text={`Book a verified CA, CS or lawyer for ${feeText}. They call you at the time you choose.`}
        >
          <FindExpert />
        </EmptyState>
      )}
      {all.length > 0 && !next && (
        <EmptyState
          title="Nothing booked right now"
          text="Need another answer? Book a call with any expert."
          style={{ marginBottom: 28 }}
        >
          <FindExpert />
        </EmptyState>
      )}
      {next && <ConsultationRow booking={next} isNext />}
      {later.length > 0 && (
        <>
          <h3 className="sec" style={{ marginTop: 28 }}>
            Also coming up
          </h3>
          <div className="bk-list">
            {later.map((b) => (
              <ConsultationRow key={b.id} booking={b} />
            ))}
          </div>
        </>
      )}
      {past.length > 0 && (
        <>
          <h3 className="sec" style={{ marginTop: 28 }}>
            Past consultations
          </h3>
          <div className="bk-list">
            {past.map((b) => (
              <ConsultationRow key={b.id} booking={b} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
