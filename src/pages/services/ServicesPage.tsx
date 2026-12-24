import { Link } from 'react-router';
import { Crumbs } from '@/components/layout/Crumbs';
import { SplitText } from '@/components/motion/SplitText';
import { Faq } from '@/components/ui/Faq';
import { Icon } from '@/components/ui/Icon';
import { Steps } from '@/components/ui/Steps';
import { WhatsAppButton } from '@/components/ui/WhatsAppButton';
import { WhatsAppLink } from '@/components/ui/WhatsAppLink';
import { BUNDLES } from '@/data/services';
import { usePage } from '@/hooks/usePage';
import { useSettings } from '@/hooks/useSettings';
import { useVisitKey } from '@/hooks/useVisitKey';
import { SampleChat } from './SampleChat';
import { ServiceCatalogue } from './ServiceCatalogue';

const STEPS = [
  ['Message us', "Tell us on WhatsApp what you need. We'll ask a few questions to understand the job."],
  ['Get your quote', "A written quote with fees, what's included, timelines and the documents we need."],
  ['Share documents', 'Send the checklist items as PDFs or clear photos. We tell you if anything is missing.'],
  ['We file it', 'We prepare, file and follow up, and handle any department queries along the way.'],
] as const;

const PROMISES = [
  {
    icon: 'user',
    title: 'One point of contact',
    text: 'The same professional from your first message to the final certificate.',
  },
  {
    icon: 'document',
    title: 'A written quote first',
    text: 'Fees, scope and timelines in writing, inclusive of GST, before any work starts.',
  },
  {
    icon: 'refresh',
    title: 'Queries handled',
    text: 'Department queries and resubmissions at no extra professional fee.',
  },
  {
    icon: 'calendar',
    title: 'Deadlines tracked',
    text: 'For returns and annual filings, we track every due date and remind you.',
  },
] as const;

export function Component() {
  usePage('services');
  const { feeText, waDisplay, callMinutes } = useSettings();
  return (
    <>
      <section className="phero sv-hero">
        <div className="wrap">
          <div>
            <Crumbs trail={[['/', 'Home']]} current="Services" />
            <span className="chip" style={{ marginTop: 18 }}>
              New at Counsellore
            </span>
            <SplitText as="h1">
              Don't just get advice. <em>Get it done.</em>
            </SplitText>
            <p className="lead">
              Our team now handles the work itself: company registration, GST, FSSAI, trademarks and your yearly
              compliance. Tell us what you need on WhatsApp and get a clear quote before anything starts.
            </p>
            <div className="ctas">
              <WhatsAppButton className="btn-lg">Chat on WhatsApp</WhatsAppButton>
              <a href="#catalogue" className="btn btn-ghost btn-lg">
                Browse services
              </a>
            </div>
            <p className="num">
              WhatsApp: <b>{waDisplay}</b>
            </p>
          </div>
          <SampleChat />
        </div>
      </section>

      <section className="s tight flush-top">
        <div className="wrap compare">
          <div className="cmp a rv">
            <span className="k" style={{ color: 'var(--teal)', opacity: 1 }}>
              Consult an expert
            </span>
            <h3>Need advice?</h3>
            <p className="muted" style={{ opacity: 1 }}>
              Talk to a verified CA, CS or Lawyer about your situation.
            </p>
            <ul>
              <li>A {callMinutes}-minute phone call</li>
              <li>{feeText}, booked online</li>
              <li>Clear answers and your next step</li>
            </ul>
            <Link to="/experts" className="btn btn-primary">
              Book a consultation
            </Link>
          </div>
          <div className="cmp b rv">
            <span className="k">Counsellore Services</span>
            <h3>Want it done for you?</h3>
            <p>We prepare, file and follow up until you have the certificate in hand.</p>
            <ul>
              <li>One point of contact, start to finish</li>
              <li>A clear quote before work begins</li>
              <li>Updates and documents on WhatsApp</li>
            </ul>
            <WhatsAppLink className="btn btn-white">Get a quote on WhatsApp</WhatsAppLink>
          </div>
        </div>
      </section>

      <ServiceCatalogue key={useVisitKey()} />

      <div className="panel-dark">
        <div className="wrap">
          <div className="s-head rv">
            <div>
              <span className="eyebrow">Popular combinations</span>
              <SplitText>
                Starting something new?
                <br />
                Get it all done together.
              </SplitText>
            </div>
            <p>
              Most new businesses need more than one registration. We handle them in one go, with one quote and one
              point of contact.
            </p>
          </div>
          <div className="grid-3" id="bundles">
            {BUNDLES.map((b) => (
              <div className="bundle rv" key={b.name}>
                <h3>{b.name}</h3>
                <p>{b.summary}</p>
                <ul>
                  {b.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <WhatsAppButton message={`Hi Counsellore, I would like a quote for the ${b.name} package.`}>
                  Get a quote
                </WhatsAppButton>
              </div>
            ))}
          </div>
        </div>
      </div>

      <section className="s">
        <div className="wrap">
          <div className="s-head rv">
            <div>
              <span className="eyebrow">How it works</span>
              <SplitText>
                From WhatsApp message
                <br />
                to certificate in hand.
              </SplitText>
            </div>
            <p>Timelines run from when we receive your complete documents and depend on government processing.</p>
          </div>
          <Steps steps={STEPS} light />
        </div>
      </section>

      <section className="s flush-top">
        <div className="wrap">
          <div className="s-head rv">
            <div>
              <span className="eyebrow">Every engagement</span>
              <SplitText>What you can count on.</SplitText>
            </div>
          </div>
          <div className="grid-4 promise">
            {PROMISES.map((p) => (
              <div className="card rv" key={p.title}>
                <div className="ic">
                  <Icon name={p.icon} />
                </div>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="s flush-top">
        <div className="wrap faq-cols">
          <div className="s-head">
            <div>
              <span className="eyebrow">FAQ</span>
              <SplitText>Questions about our services</SplitText>
              <p style={{ marginTop: 14 }}>
                Anything else?{' '}
                <Link to="/contact" className="link">
                  Write to us →
                </Link>
              </p>
            </div>
          </div>
          <div>
            <Faq question="Why don't you list fixed prices?">
              Government fees and stamp duty change with your state and your company's authorised capital, and scope
              varies from job to job. So we send a written quote for your exact case, with every fee itemised.
            </Faq>
            <Faq question="How do I pay?">
              Typically, government fees and half the professional fee are paid in advance, and the balance when your
              certificates are delivered. Your quote sets out the exact terms.
            </Faq>
            <Faq question="Can you work with me if I'm in another city?">
              Yes. Everything is done online, with documents shared on WhatsApp or email, so we work with businesses
              across India.
            </Faq>
            <Faq question="How long will it take?">
              Each service shows a typical timeline, such as 10–12 working days for a company or 5–7 for GST. Timelines
              start once we have your complete documents and depend on government processing.
            </Faq>
            <Faq question="What if the department raises a query?">
              We respond to department queries and resubmit at no extra professional fee. Anything outside the quoted
              scope, such as a trademark objection, is quoted separately before we start.
            </Faq>
            <Faq question="Is my data safe?">
              Your documents are used only for the work you've asked us to do. See our{' '}
              <Link to="/privacy" style={{ textDecoration: 'underline' }}>
                privacy policy
              </Link>
              .
            </Faq>
          </div>
        </div>
      </section>

      <div className="cta">
        <div className="wrap">
          <SplitText>Tell us what you need. We'll take it from there.</SplitText>
          <p>WhatsApp {waDisplay} for a quote on any service.</p>
          <div className="row">
            <WhatsAppLink className="btn btn-white btn-lg">
              <Icon name="whatsapp" className="wa-ic" />
              Chat on WhatsApp
            </WhatsAppLink>
            <Link to="/experts" className="btn btn-outline-white btn-lg">
              Or book a {feeText} consultation
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
