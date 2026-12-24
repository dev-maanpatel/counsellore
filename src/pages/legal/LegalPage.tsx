import { useMemo } from 'react';
import { Link } from 'react-router';
import { Markdown } from '@/components/content/Markdown';
import { Crumbs } from '@/components/layout/Crumbs';
import { SplitText } from '@/components/motion/SplitText';
import { PAGES } from '@/config/pages';
import privacy from '@/content/legal/privacy.md?raw';
import refund from '@/content/legal/refund.md?raw';
import terms from '@/content/legal/terms.md?raw';
import { usePage } from '@/hooks/usePage';
import { parseMarkdown, plainText } from '@/lib/markdown';

const POLICIES = {
  terms: { title: 'Terms of use', text: terms },
  privacy: { title: 'Privacy policy', text: privacy },
  refund: { title: 'Refund policy', text: refund },
};
type Policy = keyof typeof POLICIES;

export function LegalPage({ policy }: { policy: Policy }) {
  usePage(policy);
  const { title, text } = POLICIES[policy];
  const headings = useMemo(
    () => parseMarkdown(text).flatMap((b) => (b.type === 'heading' && b.level === 2 ? [b] : [])),
    [text],
  );
  return (
    <>
      <section className="phero">
        <div className="wrap hero-split">
          <Crumbs trail={[['/', 'Home']]} current="Policies" />
          <SplitText as="h1" key={policy}>
            {title}
          </SplitText>
          <div className="side-box">
            <p className="lead">{PAGES[policy].description}</p>
            <div className="ltabs">
              {(Object.keys(POLICIES) as Policy[]).map((key) => (
                <Link key={key} to={PAGES[key].path} className={key === policy ? 'on' : undefined}>
                  {POLICIES[key].title}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="wrap legal">
        <nav className="toc">
          <b>On this page</b>
          {headings.map((h) => (
            <a key={h.id} href={`#${h.id}`}>
              {plainText(h.text).replace(/^\d+\.\s*/, '')}
            </a>
          ))}
        </nav>
        <article className="doc" key={policy}>
          <div className="meta">Effective Date: 26th september 2025 · Last Updated: 26th september 2025</div>
          <Markdown source={text} />
          <div className="help">
            <div>
              <b>Questions about this policy?</b>
              <span className="muted">We usually reply within 24 hours.</span>
            </div>
            <Link to="/contact" className="btn btn-primary">
              Contact us
            </Link>
          </div>
        </article>
      </section>
    </>
  );
}
