import { Link } from 'react-router';
import { Globe } from '@/components/motion/Globe';
import { SplitText } from '@/components/motion/SplitText';
import { usePage } from '@/hooks/usePage';

export function Component() {
  usePage('notFound');
  return (
    <section className="nf">
      <div className="wrap">
        <div className="nf-stage">
          <Globe />
          <div className="big">404</div>
        </div>
        <SplitText as="h1">This page has gone missing.</SplitText>
        <p>Unlike your tax deadlines, this one isn't urgent. Let's get you back on track.</p>
        <div className="row">
          <Link to="/" className="btn btn-primary btn-lg">
            Go to the homepage
          </Link>
          <Link to="/experts" className="btn btn-ghost btn-lg">
            Find an expert
          </Link>
        </div>
        <div className="links">
          <Link to="/chartered-accountants" className="chip line">
            Chartered Accountants
          </Link>
          <Link to="/company-secretaries" className="chip line">
            Company Secretaries
          </Link>
          <Link to="/lawyers" className="chip line">
            Lawyers
          </Link>
          <Link to="/contact" className="chip line">
            Contact
          </Link>
        </div>
      </div>
    </section>
  );
}
