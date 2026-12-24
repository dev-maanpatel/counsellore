import { Link } from 'react-router';
import { Icon } from '@/components/ui/Icon';
import { SOCIAL_LINKS } from '@/config/links';

const COLUMNS = [
  {
    title: 'Consult',
    links: [
      ['/chartered-accountants', 'Chartered Accountants'],
      ['/company-secretaries', 'Company Secretaries'],
      ['/lawyers', 'Lawyers'],
      ['/experts', 'All experts'],
    ],
  },
  {
    title: 'Services',
    links: [
      ['/services#start', 'Company registration'],
      ['/services#register', 'GST & FSSAI registration'],
      ['/services#brand', 'Trademark filing'],
      ['/services#compliance', 'GST returns & ROC compliance'],
    ],
  },
  {
    title: 'Company',
    links: [
      ['/about', 'About us'],
      ['/insights', 'Insights'],
      ['/contact', 'Contact'],
      ['/for-professionals', 'Join as a professional'],
    ],
  },
  {
    title: 'Policies',
    links: [
      ['/terms', 'Terms of use'],
      ['/privacy', 'Privacy policy'],
      ['/refund', 'Refund policy'],
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="site">
      <div className="wrap">
        <div className="f-top">
          <div className="brand">
            <img src="/assets/logo-white.png" alt="Counsellore — Your Business. Our Expertise." />
            <p>
              An online marketplace connecting individuals and businesses in India with verified Chartered Accountants,
              Company Secretaries and Lawyers.
            </p>
            <div className="socials">
              {SOCIAL_LINKS.map(({ name, icon, href }) => (
                <a key={name} href={href} aria-label={name}>
                  <Icon name={icon} strokeWidth={2} />
                </a>
              ))}
            </div>
          </div>
          {COLUMNS.map(({ title, links }) => (
            <div key={title}>
              <h6>{title}</h6>
              <ul>
                {links.map(([to, label]) => (
                  <li key={to}>
                    <Link to={to}>{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="f-bot">
          <span>
            © {new Date().getFullYear()} Counsellore. All rights reserved. ·{' '}
            <Link to="/admin/login" style={{ color: 'inherit' }}>
              Admin
            </Link>
          </span>
          <span className="disc">
            Counsellore is a technology platform that connects users with independent professionals. Advice is given by
            the professional you consult.
          </span>
        </div>
      </div>
    </footer>
  );
}
