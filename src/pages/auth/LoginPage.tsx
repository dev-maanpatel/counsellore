import { Link, useSearchParams } from 'react-router';
import { Globe } from '@/components/motion/Globe';
import { usePage } from '@/hooks/usePage';
import { useVisitKey } from '@/hooks/useVisitKey';
import { ClientAuth } from './ClientAuth';
import { ProSignIn } from './ProSignIn';

const PITCH = {
  client: {
    heading: 'Your bookings, invoices and experts, in one place.',
    points: [
      'See your upcoming call and reschedule if plans change',
      'Download a GST invoice for every consultation',
      'Book the same expert again in two clicks',
      'Get WhatsApp reminders before every call',
    ],
  },
  pro: {
    heading: 'Your schedule, clients and calls, in one place.',
    points: [
      "See every booking with the client's question",
      'Open and close slots for any day',
      'Keep your public profile up to date',
    ],
  },
};

/** Sign in or create an account. ?pro=1 is the professional sign-in; ?next= is where to go afterwards. */
export function Component() {
  const [params] = useSearchParams();
  const pro = params.get('pro') === '1';
  usePage('login', pro ? 'Professional sign in | Counsellore' : undefined);
  const { heading, points } = pro ? PITCH.pro : PITCH.client;
  const visit = useVisitKey();
  return (
    <div className="auth">
      <aside className="aside">
        <Globe dark />
        <Link to="/">
          <img src="/assets/logo-white.png" alt="Counsellore. Your Business. Our Expertise." />
        </Link>
        <div className="mid">
          <h2>{heading}</h2>
          <ul>
            {points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
        <div className="foot">
          © Counsellore <Link to="/privacy">Privacy</Link> <Link to="/terms">Terms</Link>
        </div>
      </aside>
      <main className="main" id="main">
        <div className="top">
          <Link to="/">← Back to Counsellore</Link>
          <Link to="/experts">Browse experts without signing in</Link>
        </div>
        <div className="box">{pro ? <ProSignIn key={visit} /> : <ClientAuth key={visit} />}</div>
      </main>
    </div>
  );
}
