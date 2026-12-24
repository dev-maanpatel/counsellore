import { Link } from 'react-router';
import { useToast } from '@/providers/toast';
import { signOut } from '@/services/session';
import type { Session } from '@/types';

/** Shown on the sign-in page to someone already signed in. */
export function SignedIn({ session, onSignedOut }: { session: Session; onSignedOut: () => void }) {
  const toast = useToast();
  const pro = session.role === 'pro';
  return (
    <section>
      <h1>You're signed in</h1>
      <p className="sub">
        Signed in as {session.name || session.email} ({session.email}).
      </p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <Link className="btn btn-primary" to={pro ? '/pro-dashboard' : '/account'}>
          {pro ? 'Go to my dashboard' : 'Go to my account'}
        </Link>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            signOut();
            toast('Signed out');
            onSignedOut();
          }}
        >
          Sign out
        </button>
      </div>
    </section>
  );
}
