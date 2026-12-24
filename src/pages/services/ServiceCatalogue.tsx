import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { quoteMessage, ServiceCard } from '@/components/services/ServiceCard';
import { ServiceModal } from '@/components/services/ServiceModal';
import { SplitText } from '@/components/motion/SplitText';
import { Icon } from '@/components/ui/Icon';
import { WhatsAppButton } from '@/components/ui/WhatsAppButton';
import { WhatsAppLink } from '@/components/ui/WhatsAppLink';
import { OTHER_SERVICES, SERVICE_CATEGORIES } from '@/data/services';
import { useGridFiller } from '@/hooks/useGridFiller';
import { useStored } from '@/hooks/useStore';
import { matches } from '@/lib/format';
import { getServices } from '@/services/catalogue';
import type { Service } from '@/types';

const TABS = [{ id: 'all', label: 'All' }, ...SERVICE_CATEGORIES];

/** Services by category. The category is in the URL hash, so /services#brand opens Trademarks. */
export function ServiceCatalogue() {
  const services = useStored(getServices);
  const navigate = useNavigate();
  const { hash } = useLocation();
  const linked = SERVICE_CATEGORIES.some((c) => c.id === hash.slice(1)) ? hash.slice(1) : '';
  const [category, setCategory] = useState(linked || 'all');
  const [query, setQuery] = useState('');
  const [details, setDetails] = useState<Service | null>(null);
  const closeDetails = useCallback(() => setDetails(null), []);
  const section = useRef<HTMLElement>(null);

  /* Arriving on a link to a category goes straight to the list. */
  const [arrivedOnCategory] = useState(!!linked);
  useEffect(() => {
    if (arrivedOnCategory) section.current?.scrollIntoView();
  }, [arrivedOnCategory]);

  const choose = (id: string) => {
    setCategory(id);
    void navigate({ hash: id === 'all' ? '' : id }, { replace: true, preventScrollReset: true });
  };
  const list = services.filter(
    (s) => (category === 'all' || s.category === category) && matches(query.trim(), s.name, s.summary, ...s.included),
  );
  const { gridRef, free, partial, style } = useGridFiller(list.length);

  return (
    <>
      <section className="s flush-top" id="catalogue" ref={section}>
        <div className="wrap">
          <div className="s-head rv">
            <div>
              <span className="eyebrow">Our services</span>
              <SplitText>What we can handle for you.</SplitText>
            </div>
            <p>
              Each service is handled by a qualified professional on our team. Fees depend on your state, capital and
              scope, so we quote every job before we start.
            </p>
          </div>
          <div className="cat-bar">
            <div className="tabs" id="tabs">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={category === t.id ? 'on' : undefined}
                  aria-pressed={category === t.id}
                  onClick={() => choose(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <label className="search">
              <Icon name="search" strokeWidth={2} />
              <input
                type="search"
                aria-label="Search services"
                placeholder="Search, e.g. FSSAI, trademark"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
          <div className="grid-3" id="grid" ref={gridRef}>
            {list.map((s) => (
              <ServiceCard key={s.id} service={s} onDetails={() => setDetails(s)} />
            ))}
            {!list.length && (
              <div className="empty">
                <h3>Not listed here?</h3>
                <p className="muted" style={{ margin: '6px 0 16px' }}>
                  We may still be able to help.
                </p>
                <WhatsAppButton message={`Hi Counsellore, I need help with: ${query}`}>Ask on WhatsApp</WhatsAppButton>
              </div>
            )}
            <div className={partial && free < 3 ? 'others compact' : 'others'} style={style}>
              <b>Also available:</b>
              <div className="chips" id="others">
                {OTHER_SERVICES.map((name) => (
                  <WhatsAppLink key={name} className="chip line" message={quoteMessage(name)}>
                    {name}
                  </WhatsAppLink>
                ))}
              </div>
              <WhatsAppLink
                className="btn btn-ghost btn-sm"
                message="Hi Counsellore, I need help with a service that is not listed on your website."
              >
                Ask about another service
              </WhatsAppLink>
            </div>
          </div>
        </div>
      </section>
      <ServiceModal service={details} onClose={closeDetails} />
    </>
  );
}
