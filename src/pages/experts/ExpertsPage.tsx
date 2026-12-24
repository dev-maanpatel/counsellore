import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { SplitText } from '@/components/motion/SplitText';
import { Icon } from '@/components/ui/Icon';
import { isRole, PROFESSIONS, ROLES } from '@/data/professions';
import { useGridFiller } from '@/hooks/useGridFiller';
import { usePage } from '@/hooks/usePage';
import { useSettings } from '@/hooks/useSettings';
import { useStored } from '@/hooks/useStore';
import { useVisitKey } from '@/hooks/useVisitKey';
import { addDays, today } from '@/lib/dates';
import { matches } from '@/lib/format';
import { allAreas, getExpertsByAvailability } from '@/services/experts';
import type { Role } from '@/types';
import { ExpertCard } from './ExpertCard';

export function Component() {
  usePage('experts');
  const { feeText } = useSettings();
  return (
    <>
      <section className="dir-hero phero">
        <div className="wrap">
          <div>
            <span className="eyebrow">Our experts</span>
            <SplitText as="h1">Find the right expert for your question.</SplitText>
            <p className="rv">
              Every professional below is verified against their registration body. Pick one, choose a time, and they
              call you directly.
            </p>
          </div>
          <div className="facts">
            <span>
              <i>
                <Icon name="shieldCheck" />
              </i>
              Verified with ICAI, ICSI &amp; Bar Council
            </span>
            <span>
              <i>
                <Icon name="card" />
              </i>
              {feeText} per consultation, incl. GST
            </span>
            <span>
              <i>
                <Icon name="phone" />
              </i>
              The expert calls you
            </span>
          </div>
        </div>
      </section>
      <Directory key={useVisitKey()} />
    </>
  );
}

/** Search and filters, kept in the URL so a filtered list can be shared. */
function Directory() {
  const experts = useStored(getExpertsByAvailability);
  const topics = [...new Set(experts.flatMap((e) => e.specialisations))].sort();
  const [params, setParams] = useSearchParams();
  const askedRole = params.get('role');
  const [role, setRole] = useState<Role | 'all'>(isRole(askedRole) ? askedRole : 'all');
  const [topic, setTopic] = useState(params.get('topic') ?? '');
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [thisWeek, setThisWeek] = useState(params.get('free') === '1');

  useEffect(() => {
    const timer = setTimeout(() => {
      setParams(
        (current) => {
          const next = new URLSearchParams();
          if (role !== 'all') next.set('role', role);
          if (topic) next.set('topic', topic);
          if (query.trim()) next.set('q', query.trim());
          if (thisWeek) next.set('free', '1');
          const book = current.get('book');
          if (book) next.set('book', book);
          return next;
        },
        { replace: true, preventScrollReset: true },
      );
    }, 250);
    return () => clearTimeout(timer);
  }, [role, topic, query, thisWeek, setParams]);

  const weekEnd = addDays(today(), 7);
  const activeTopic = topics.includes(topic) ? topic : '';
  const list = experts.filter(
    (e) =>
      (role === 'all' || e.role === role) &&
      (!activeTopic || e.specialisations.includes(activeTopic)) &&
      (!thisWeek || (e.next && e.next.date <= weekEnd)) &&
      matches(query.trim(), e.name, ...e.specialisations, ...allAreas(e.subs), e.bio, PROFESSIONS[e.role].label),
  );
  const { gridRef, free, partial, style } = useGridFiller(list.length);

  return (
    <>
      <div className="toolbar">
        <div className="wrap">
          <div className="tb-inner">
            <div className="tb-row">
              <label className="search">
                <Icon name="search" strokeWidth={2} />
                <input
                  type="search"
                  aria-label="Search experts"
                  placeholder="Search by name or topic, e.g. GST, trademark, ROC"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <div className="seg" id="roles">
                {(['all', ...ROLES] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={role === r ? 'on' : undefined}
                    aria-pressed={role === r}
                    onClick={() => setRole(r)}
                  >
                    {r === 'all' ? 'All' : PROFESSIONS[r].shortPlural}
                    <span className="n">
                      {r === 'all' ? experts.length : experts.filter((e) => e.role === r).length}
                    </span>
                  </button>
                ))}
              </div>
              <label className="toggle">
                <input type="checkbox" checked={thisWeek} onChange={(e) => setThisWeek(e.target.checked)} />
                <span className="sw" />
                Available this week
              </label>
            </div>
            <div className="topics" id="topics">
              {topics.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={activeTopic === t ? 'topic on' : 'topic'}
                  aria-pressed={activeTopic === t}
                  onClick={() => setTopic(activeTopic === t ? '' : t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <main className="wrap" id="results">
        <div className="results-head">
          <div id="count">
            <b>{list.length}</b> verified expert{list.length === 1 ? '' : 's'}
          </div>
          <div>Sorted by earliest availability</div>
        </div>
        <div className="grid" id="grid" ref={gridRef}>
          {list.map((e) => (
            <ExpertCard key={e.id} expert={e} />
          ))}
          {!list.length && (
            <div className="empty">
              <h3>No experts match that yet</h3>
              <p className="muted">Try a different topic, or clear your filters.</p>
            </div>
          )}
          <div className={partial && free === 1 ? 'help compact' : 'help'} style={style}>
            <div>
              <h3>Not sure who to pick?</h3>
              <p>Tell us your question and we'll match you with the right expert.</p>
            </div>
            <Link to="/contact" className="btn">
              Help me choose →
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
