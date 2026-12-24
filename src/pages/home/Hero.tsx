import { Link } from 'react-router';
import { SplitText } from '@/components/motion/SplitText';
import { Icon } from '@/components/ui/Icon';
import { useSettings } from '@/hooks/useSettings';
import { ProcessBook } from './ProcessBook';

const QUESTIONS = [
  ['/chartered-accountants', 'Got an income tax notice'],
  ['/chartered-accountants', 'Do I need GST?'],
  ['/company-secretaries', 'Register my company'],
  ['/lawyers', 'Reply to a legal notice'],
] as const;

export function Hero() {
  const { feeText } = useSettings();
  return (
    <section className="hero">
      <span className="orb o1" data-parallax=".08" aria-hidden="true" />
      <span className="orb o2" data-parallax="-.05" aria-hidden="true" />
      <div className="wrap hero-top">
        <div className="hero-copy">
          <Link className="pill rv" to="/services">
            <b>New</b> We now handle registrations and filings too <span style={{ color: 'var(--teal)' }}>→</span>
          </Link>
          <SplitText as="h1">
            Clear answers on tax, law &amp; compliance, <em>from a real expert.</em>
          </SplitText>
          <p className="lead rv">
            Talk directly to a verified Chartered Accountant, Company Secretary or Lawyer. Pick your expert, choose a
            time, and get a call that solves it. No retainers, no office visits.
          </p>
          <div className="ctas rv">
            <Link to="/experts" className="btn btn-primary btn-lg">
              Book a consultation · {feeText} <Icon name="arrowRight" strokeWidth={2} />
            </Link>
            <Link to="/experts" className="btn btn-ghost btn-lg">
              Browse our experts
            </Link>
          </div>
          <div className="asks rv">
            <span className="l">People ask us:</span>
            {QUESTIONS.map(([to, label]) => (
              <Link key={label} to={to}>
                {label}
              </Link>
            ))}
          </div>
        </div>
        <ProcessBook />
      </div>
    </section>
  );
}
