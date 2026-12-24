import { useEffect, useRef, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { Avatar } from '@/components/experts/Avatar';
import { Icon, type IconName } from '@/components/ui/Icon';

export interface AppNavItem {
  to: string;
  label: string;
  icon: IconName;
  /** Small count beside the label. */
  badge?: string;
  alert?: boolean;
  /** Match this path only, not the pages under it. */
  end?: boolean;
}

interface Props {
  label: string;
  tag: string;
  ink?: boolean;
  nav: AppNavItem[];
  /** Main button under the menu. */
  action: ReactNode;
  user: { name: string; detail: string; photo?: string };
  /** Defaults to leaving for the home page and signing out there. */
  onSignOut?: () => void;
  children: ReactNode;
}

/** Sidebar layout shared by the client account, the professional dashboard and the admin portal. */
export function AppShell({ label, tag, ink, nav, action, user, onSignOut, children }: Props) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  /** Second part of the path: the item chosen in the menu. */
  const section = pathname.split('/')[2];
  const lastSection = useRef(section);

  useEffect(() => {
    if (lastSection.current === section) return;
    lastSection.current = section;
    main.current?.focus({ preventScroll: true });
  }, [section]);

  /* RootLayout signs out once the home page is reached, so this page's guard does not step in. */
  const signOut = onSignOut ?? (() => void navigate('/', { state: { signOut: true } }));

  return (
    <>
      <a className="sr-only" href="#main">
        Skip to content
      </a>
      <div className="shell">
        <aside className={ink ? 'side ink' : 'side'}>
          <Link to="/" className="logo">
            <img src="/assets/logo-white.png" alt="Counsellore. Your Business. Our Expertise." />
          </Link>
          <p className="tag">{tag}</p>
          <nav aria-label={label}>
            {nav.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => (isActive ? 'on' : '')}>
                <Icon name={item.icon} />
                {item.label}
                {item.badge && <span className={item.alert ? 'c c--alert' : 'c'}>{item.badge}</span>}
              </NavLink>
            ))}
          </nav>
          {action}
          <div className="me">
            <Avatar person={user} />
            <div>
              <b>{user.name}</b>
              <span>{user.detail}</span>
            </div>
            <a
              href="/"
              title="Sign out"
              aria-label="Sign out"
              onClick={(e) => {
                e.preventDefault();
                signOut();
              }}
            >
              <Icon name="signOut" width={18} height={18} />
            </a>
          </div>
        </aside>
        <main className="app-main" id="main" tabIndex={-1} ref={main} style={{ outline: 'none' }}>
          {children}
        </main>
      </div>
    </>
  );
}

interface PageHeadProps {
  title: ReactNode;
  sub?: ReactNode;
  /** Buttons on the right. */
  children?: ReactNode;
}
export function PageHead({ title, sub, children }: PageHeadProps) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children}
    </div>
  );
}
