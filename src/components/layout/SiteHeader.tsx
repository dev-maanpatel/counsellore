import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Icon } from '@/components/ui/Icon';
import { WhatsAppLink } from '@/components/ui/WhatsAppLink';
import { PROFESSIONS } from '@/data/professions';
import { useSettings } from '@/hooks/useSettings';
import { useStored } from '@/hooks/useStore';
import { getSession } from '@/services/session';

const { ca, cs, lawyer } = PROFESSIONS;
const EXPERT_PATHS = ['/experts', ca.path, cs.path, lawyer.path];

const MENU = [
  { to: '/services', label: 'Services', isNew: true },
  { to: '/#how', label: 'How it works' },
  { to: '/insights', label: 'Insights' },
  { to: '/about', label: 'About' },
];
const MOBILE_MENU = [
  { to: '/experts', label: 'Consult an expert' },
  { to: ca.path, label: ca.plural, sub: true },
  { to: cs.path, label: cs.plural, sub: true },
  { to: lawyer.path, label: lawyer.plural, sub: true },
  ...MENU,
  { to: '/contact', label: 'Contact' },
];

function AccountLink({ className, onClick }: { className: string; onClick?: () => void }) {
  const session = useStored(getSession);
  const pro = session?.role === 'pro';
  return (
    <Link
      to={!session ? '/login' : pro ? '/pro-dashboard' : '/account'}
      className={className}
      data-account
      onClick={onClick}
    >
      {!session ? 'Sign in' : pro ? 'My dashboard' : 'My account'}
    </Link>
  );
}

/** Announcement set in the admin portal, or a notice while bookings are paused. */
function Announcement() {
  const { announcement, bookingsOpen } = useSettings();
  const note =
    announcement || (bookingsOpen ? '' : 'New bookings are paused for now. Message us on WhatsApp and we will help.');
  return note ? (
    <div className="announce" role="status">
      {note}
    </div>
  ) : null;
}

export function SiteHeader() {
  const { pathname } = useLocation();
  const { feeText, waDisplay, waNumber, supportEmail } = useSettings();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('mnav-open', open);
    return () => document.body.classList.remove('mnav-open');
  }, [open]);

  return (
    <>
      <Announcement />
      <div className="topbar">
        <div className="wrap">
          <div>
            <span className="pulse" />
            Verified CAs, CSs &amp; Lawyers
            <span className="hide-m"> · Consultations by phone, anywhere in India</span>
          </div>
          <div className="hide-m">
            <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noopener noreferrer">
              WhatsApp {waDisplay}
            </a>{' '}
            &nbsp;·&nbsp; <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
          </div>
        </div>
      </div>

      <header className={scrolled ? 'nav scrolled' : 'nav'} id="nav">
        <div className="wrap">
          <Link to="/" className="logo">
            <img src="/assets/logo.png" alt="Counsellore — Your Business. Our Expertise." />
          </Link>
          <ul className="menu">
            <li className="dd">
              <Link to="/experts" className={EXPERT_PATHS.includes(pathname) ? 'on' : undefined}>
                Consult an expert <Icon name="chevronDown" strokeWidth={2.4} />
              </Link>
              <div className="dd-panel">
                <div className="dd-box">
                  <Link to="/experts">
                    <div className="ic av ca" style={{ fontFamily: 'var(--sans)', fontSize: 12 }}>
                      All
                    </div>
                    <div>
                      <b>All experts</b>
                      <span>See who's available this week · {feeText} a call</span>
                    </div>
                  </Link>
                  <Link to={ca.path}>
                    <div className="ic av ca">CA</div>
                    <div>
                      <b>{ca.plural}</b>
                      <span>Income tax, GST, audit, startup finance</span>
                    </div>
                  </Link>
                  <Link to={cs.path}>
                    <div className="ic av cs">CS</div>
                    <div>
                      <b>{cs.plural}</b>
                      <span>Incorporation, ROC filings, governance</span>
                    </div>
                  </Link>
                  <Link to={lawyer.path}>
                    <div className="ic av lawyer">§</div>
                    <div>
                      <b>{lawyer.plural}</b>
                      <span>Contracts, notices, property, family, IP</span>
                    </div>
                  </Link>
                </div>
              </div>
            </li>
            {MENU.map(({ to, label, isNew }) => (
              <li key={to}>
                <Link
                  to={to}
                  className={
                    pathname === to || (to === '/insights' && pathname.startsWith('/articles/')) ? 'on' : undefined
                  }
                >
                  {label}
                  {isNew && (
                    <>
                      {' '}
                      <span
                        className="chip"
                        style={{ fontSize: 10.5, padding: '2px 7px', marginLeft: 2, verticalAlign: 2 }}
                      >
                        New
                      </span>
                    </>
                  )}
                </Link>
              </li>
            ))}
          </ul>
          <div className="actions">
            <AccountLink className="signin" />
            <Link to="/experts" className="btn btn-primary">
              Book a call
            </Link>
            <button className="burger" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
              <Icon name="menu" />
            </button>
          </div>
        </div>
      </header>

      <div className="mnav" aria-hidden={!open} inert={!open}>
        <div className="mhead">
          <img src="/assets/logo.png" alt="Counsellore" />
          <button className="burger" style={{ display: 'grid' }} aria-label="Close menu" onClick={close}>
            <Icon name="close" strokeWidth={2} />
          </button>
        </div>
        <nav>
          {MOBILE_MENU.map((item) => (
            <Link key={item.to} to={item.to} className={'sub' in item ? 'sub' : undefined} onClick={close}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="mfoot">
          <Link to="/experts" className="btn btn-primary btn-lg" onClick={close}>
            Book a consultation · {feeText}
          </Link>
          <WhatsAppLink className="btn btn-wa btn-lg" onClick={close}>
            Chat on WhatsApp
          </WhatsAppLink>
          <AccountLink className="btn btn-ghost btn-lg" onClick={close} />
        </div>
      </div>
    </>
  );
}
