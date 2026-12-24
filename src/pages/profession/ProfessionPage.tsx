import { Link } from 'react-router';
import { InlineMarkdown } from '@/components/content/Markdown';
import { Crumbs } from '@/components/layout/Crumbs';
import { SplitText } from '@/components/motion/SplitText';
import { Faq } from '@/components/ui/Faq';
import { Steps } from '@/components/ui/Steps';
import { WhatsAppButton } from '@/components/ui/WhatsAppButton';
import { PROFESSION_PAGES } from '@/data/professionPages';
import { PROFESSIONS } from '@/data/professions';
import { usePage } from '@/hooks/usePage';
import { useSettings } from '@/hooks/useSettings';
import { useStored } from '@/hooks/useStore';
import { getServices } from '@/services/catalogue';
import type { Role } from '@/types';
import { AvailableExperts } from './AvailableExperts';
import { WhenToCall } from './WhenToCall';

/** Chartered Accountants, Company Secretaries and Lawyers share this page. Copy is in src/data/professionPages.ts. */
export function ProfessionPage({ role }: { role: Role }) {
  usePage(role);
  const { feeText, waDisplay } = useSettings();
  const services = useStored(getServices);
  const page = PROFESSION_PAGES[role];
  const { plural, short, shortPlural, body } = PROFESSIONS[role];
  const expertsPath = `/experts?role=${role}`;
  const noun = role === 'lawyer' ? 'lawyer' : short;
  const nouns = role === 'lawyer' ? 'lawyers' : shortPlural;
  const steps: [string, string][] = [
    [`Pick your ${noun}`, 'Filter by specialisation and see who is free this week.'],
    ['Share the context', 'Describe your situation in a few lines so they come prepared.'],
    ['Get the call', `Your ${noun} calls you at your slot and walks you through it.`],
    ['Act with confidence', 'Know what applies, what to do and by when. Book again any time.'],
  ];
  const fill = (text: string) => text.replace('{fee}', feeText).replace('{whatsapp}', waDisplay);

  return (
    <>
      <section className="phero svc-hero">
        <div className="wrap">
          <div>
            <Crumbs
              trail={[
                ['/', 'Home'],
                ['/experts', 'Experts'],
              ]}
              current={plural}
            />
            <SplitText as="h1">
              {page.hero.lead} <em>{page.hero.emphasis}</em>
            </SplitText>
            <p className="lead">{page.hero.text}</p>
            <div className="ctas">
              <Link to={expertsPath} className="btn btn-primary btn-lg">
                See available {nouns} →
              </Link>
              <a href="#areas" className="btn btn-ghost btn-lg">
                What you can ask
              </a>
            </div>
          </div>
          <div className="avail rv">
            <div className="top">
              <b>Available {nouns}</b>
              <span className="chip">{body} verified</span>
            </div>
            <AvailableExperts role={role} />
            <div className="bot">
              <div className="p">
                {feeText}
                <small>per call, incl. GST</small>
              </div>
              <Link to={expertsPath} className="btn btn-primary btn-sm">
                View all
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="s tight" id="areas" style={{ paddingTop: 40 }}>
        <div className="wrap">
          <div className="s-head rv">
            <div>
              <span className="eyebrow">What you can ask</span>
              <SplitText>{page.areas.heading}</SplitText>
            </div>
            <p>{page.areas.intro}</p>
          </div>
          <div className="grid-3">
            {page.areas.items.map((area, i) => (
              <div className="card area rv" key={area.title}>
                <span className="num">0{i + 1}</span>
                <h3>{area.title}</h3>
                <p>{area.summary}</p>
                <ul>
                  {area.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="s tight flush-top">
        <div className="wrap">
          <div className="s-head rv">
            <div>
              <span className="eyebrow">Questions people bring</span>
              <SplitText>Sound familiar?</SplitText>
            </div>
            <p>{page.questions.intro}</p>
          </div>
          <div className="qs rv">
            {page.questions.items.map((q) => (
              <Link key={q} to={expertsPath}>
                {q}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <WhenToCall content={page.when} />

      <section className="s tight flush-top">
        <div className="wrap">
          <div className="dfy rv">
            <div>
              <span className="eyebrow" style={{ color: '#bfe5df' }}>
                New · Counsellore Services
              </span>
              <h2>Want us to handle the filing?</h2>
              <p>Beyond the call, our team can do the work for you, with a written quote first.</p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 22 }}>
                <WhatsAppButton message={page.service.message}>Get a quote on WhatsApp</WhatsAppButton>
                <Link to={`/services#${page.service.anchor}`} className="btn btn-outline-white">
                  See services
                </Link>
              </div>
            </div>
            <div className="dfy-list">
              {page.service.ids
                .flatMap((id) => services.find((s) => s.id === id) ?? [])
                .map((s) => (
                  <Link key={s.id} to={`/services#${s.category}`}>
                    <b>{s.name}</b>
                    <span>{s.timeline}</span>
                  </Link>
                ))}
            </div>
          </div>
        </div>
      </section>

      <div className="panel-dark">
        <div className="wrap">
          <div className="s-head rv">
            <div>
              <span className="eyebrow">How a consultation works</span>
              <SplitText>One call. A clear next step.</SplitText>
            </div>
            <p>{page.process}</p>
          </div>
          <Steps steps={steps} />
        </div>
      </div>

      <section className="s flush-top">
        <div className="wrap narrow">
          <div className="s-head center rv">
            <span className="eyebrow">FAQ</span>
            <SplitText>{page.faqHeading}</SplitText>
          </div>
          <div className="rv">
            {page.faqs.map((faq) => (
              <Faq key={faq.question} question={faq.question}>
                <InlineMarkdown text={fill(faq.answer)} underline />
              </Faq>
            ))}
          </div>
        </div>
      </section>

      <div className="cta">
        <div className="wrap">
          <SplitText>{page.cta.heading}</SplitText>
          <p>{fill(page.cta.text)}</p>
          <div className="row">
            <Link to={expertsPath} className="btn btn-white btn-lg">
              Book a {noun} →
            </Link>
            <Link to="/contact" className="btn btn-outline-white btn-lg">
              Ask us a question
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
