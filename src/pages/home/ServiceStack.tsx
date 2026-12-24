import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { SplitText } from '@/components/motion/SplitText';
import { clamp01, REDUCED_MOTION } from '@/lib/motion/env';

/** Each card rises into place, then shrinks back as the next one slides over it. */
function stackCards(container: HTMLElement): (() => void) | undefined {
  if (REDUCED_MOTION) return undefined;
  const cards = [...container.children] as HTMLElement[];
  let frame = 0;

  const update = () => {
    frame = 0;
    const wide = window.innerWidth > 1000;
    cards.forEach((card, i) => {
      if (!wide) {
        card.style.transform = card.style.filter = '';
        return;
      }
      const box = card.getBoundingClientRect();
      const next = cards[i + 1];
      const risen = 1 - (1 - clamp01((window.innerHeight - box.top) / (window.innerHeight * 0.6))) ** 3;
      const covered = next ? clamp01(1 - (next.getBoundingClientRect().top - box.top) / box.height) : 0;
      const y = ((1 - risen) * 90 - covered * 26).toFixed(1);
      const angle = ((1 - risen) * 24 - covered * 7).toFixed(2);
      card.style.transform = `perspective(1800px) translate3d(0,${y}px,${(-covered * 120).toFixed(1)}px) rotateX(${angle}deg)`;
      card.style.filter = covered > 0 ? `brightness(${(1 - covered * 0.3).toFixed(3)})` : '';
    });
  };
  const request = () => {
    frame ||= requestAnimationFrame(update);
  };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  update();
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('scroll', request);
    window.removeEventListener('resize', request);
  };
}

const CARDS = [
  {
    to: '/chartered-accountants',
    className: 's1',
    mark: 'CHARTERED ACCOUNTANTS',
    title: 'Tax, GST & your finances, made clear.',
    text: 'From your first ITR to a GST notice or a funding plan.',
    points: ['Income tax & ITR', 'GST registration & returns', 'Tax notices & audits', 'Startup CFO & valuation'],
    glyph: '₹',
    go: 'Talk to a CA',
  },
  {
    to: '/company-secretaries',
    className: 's2',
    mark: 'COMPANY SECRETARIES',
    title: 'Company law & ROC compliance, handled right.',
    text: 'Set up right, stay compliant, stay investor-ready.',
    points: [
      'Pvt Ltd, LLP & OPC setup',
      'ROC annual filings',
      'Director & capital changes',
      'ESOPs, cap tables & strike-off',
    ],
    glyph: '§',
    go: 'Talk to a CS',
  },
  {
    to: '/lawyers',
    className: 's3',
    mark: 'LAWYERS',
    title: 'Legal advice, before it becomes a dispute.',
    text: 'Understand your rights and your options.',
    points: ['Contracts & agreements', 'Legal notices & recovery', 'Property & family matters', 'Trademarks & IP'],
    glyph: '&',
    go: 'Talk to a lawyer',
  },
];

export function ServiceStack() {
  const cards = useRef<HTMLDivElement>(null);
  useEffect(() => (cards.current ? stackCards(cards.current) : undefined), []);

  return (
    <section className="s flush-top" id="services">
      <div className="wrap">
        <div className="s-head">
          <div>
            <span className="eyebrow">Our experts</span>
            <SplitText>
              Three kinds of expertise.
              <br />
              One place to find them.
            </SplitText>
          </div>
          <p className="rv">
            Every professional is verified against their registration body before they can take a single call.
          </p>
        </div>
        <div className="svc" data-norv ref={cards}>
          {CARDS.map((c) => {
            const light = c.className === 's2';
            return (
              <Link key={c.to} to={c.to} className={c.className} data-notilt>
                <div className="txt">
                  <span className="mark" style={light ? { color: 'var(--gold-ink)' } : undefined}>
                    {c.mark}
                  </span>
                  <h3>{c.title}</h3>
                  <p className={light ? 'muted' : undefined} style={light ? { opacity: 1 } : undefined}>
                    {c.text}
                  </p>
                </div>
                <ul>
                  {c.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                <div className="end">
                  <span className="glyph" aria-hidden="true">
                    {c.glyph}
                  </span>
                  <div className="go">
                    {c.go} <span>→</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
