import { useRef, useState, type CSSProperties, type SyntheticEvent } from 'react';
import { EMAIL_PATTERN } from '@/lib/validation';
import { useToast } from '@/providers/toast';
import { subscribe } from '@/services/inbox';

/** Newsletter sign-up. Subscribers appear in the admin portal under Inbox. */
export function SubscribePanel({ compact, style }: { compact: boolean; style: CSSProperties }) {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const address = email.trim().toLowerCase();

  const submit = (e: SyntheticEvent) => {
    e.preventDefault();
    if (!EMAIL_PATTERN.test(address)) {
      toast('Enter an email address like name@example.com', 'error');
      input.current?.focus();
      return;
    }
    subscribe(address, 'Insights');
    setDone(true);
  };

  return (
    <div className={compact ? 'panel-teal newsbox compact' : 'panel-teal newsbox'} style={style}>
      <div className="news">
        <div>
          <span className="eyebrow" style={{ color: '#bfe5df' }}>
            Compliance alerts
          </span>
          <h2 style={{ marginTop: 12 }}>Get the deadlines before they get you.</h2>
        </div>
        <div>
          <form method="post" noValidate onSubmit={submit}>
            {done ? (
              <span style={{ padding: '12px 18px', display: 'block' }} role="status">
                You're subscribed. The next email goes to {address}.
              </span>
            ) : (
              <>
                <label htmlFor="sub-email" className="sr-only">
                  Email address
                </label>
                <input
                  ref={input}
                  type="email"
                  id="sub-email"
                  name="email"
                  autoComplete="email"
                  placeholder="Your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <button className="btn btn-white" type="submit">
                  Subscribe
                </button>
              </>
            )}
          </form>
          <small>New guides and upcoming due dates, about twice a month. Unsubscribe any time.</small>
        </div>
      </div>
    </div>
  );
}
