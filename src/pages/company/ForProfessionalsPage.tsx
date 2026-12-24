import { Link } from 'react-router';
import { Crumbs } from '@/components/layout/Crumbs';
import { SplitText } from '@/components/motion/SplitText';
import { Faq } from '@/components/ui/Faq';
import { Icon } from '@/components/ui/Icon';
import { Steps } from '@/components/ui/Steps';
import { loginPath } from '@/config/links';
import { usePage } from '@/hooks/usePage';
import { useVisitKey } from '@/hooks/useVisitKey';
import { JoinForm } from './JoinForm';

const SAMPLE_DAY = [
  { time: '11:00', topic: 'GST notice reply', client: 'Client in Pune · GSTR-3B mismatch' },
  { time: '2:30', topic: 'Old vs new tax regime', client: 'Client in Surat · Salaried + rental income' },
  { time: '5:00', topic: 'Advance tax for freelancer', client: 'Client in Bengaluru · Design consultant', isNew: true },
];

const BENEFITS = [
  {
    icon: 'userCheck',
    title: 'Clients come to you',
    text: 'People across India find you by specialisation and book a slot directly. No cold outreach.',
  },
  {
    icon: 'calendar',
    title: 'Your schedule',
    text: "Open the slots that suit you. Block days off. You're never booked outside the hours you set.",
  },
  {
    icon: 'document',
    title: 'Prepared clients',
    text: "Every booking comes with the client's question, so you walk into the call knowing what it's about.",
  },
  {
    icon: 'cardSmall',
    title: 'Paid before the call',
    text: 'Clients pay when they book. No invoicing, no follow-ups for payment.',
  },
  {
    icon: 'shieldCheck',
    title: 'A verified profile',
    text: "Your profile shows that you're verified with ICAI, ICSI or the Bar Council, which builds trust before the first call.",
  },
] as const;

const STEPS = [
  ['Apply', 'Share your profession, membership number, specialisations and documents.'],
  ['Get verified', 'We check your details against ICAI, ICSI or Bar Council records.'],
  ['Open your slots', "Set the days and times you're available for calls."],
  ['Take calls', 'Clients book, pay and share their question. You call them at the slot.'],
] as const;

const NEEDED = [
  ['Membership number', 'ICAI, ICSI or Bar Council'],
  ['Membership certificate', 'PDF or image'],
  ['PAN card', 'As government ID'],
  ['Bank account details', 'Cancelled cheque or bank letter, for payouts'],
  ['Certificate of practice', 'If you hold one'],
  ['GST certificate', "Only if you're GST-registered"],
] as const;

export function Component() {
  usePage('forProfessionals');
  return (
    <>
      <section className="pro-hero">
        <div className="wrap">
          <div>
            <Crumbs trail={[['/', 'Home']]} current="For professionals" />
            <SplitText as="h1" style={{ marginTop: 16 }}>
              Clients who need you, <em>on your schedule.</em>
            </SplitText>
            <p className="lead">
              Join Counsellore's network of verified Chartered Accountants, Company Secretaries and Lawyers. Set your
              availability, and clients from across India book paid consultations with you.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <a href="#apply" className="btn btn-white btn-lg">
                Apply to join →
              </a>
              <Link to={loginPath(undefined, true)} className="btn btn-outline-white btn-lg">
                Professional sign in
              </Link>
            </div>
          </div>
          <div className="prev rv rv-r" data-tilt="4">
            <small>Your day on Counsellore</small>
            {SAMPLE_DAY.map((call) => (
              <div className="call" key={call.time}>
                <div className="t">{call.time}</div>
                <div>
                  <b>{call.topic}</b>
                  <span>{call.client}</span>
                </div>
                <span className={call.isNew ? 'chip gold' : 'chip'}>{call.isNew ? 'New' : 'Confirmed'}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="s">
        <div className="wrap">
          <div className="s-head rv">
            <div>
              <span className="eyebrow">Why join</span>
              <SplitText>
                Spend your time advising,
                <br />
                not chasing clients.
              </SplitText>
            </div>
            <p>
              Counsellore brings you people who already know they need a professional, with their question written down
              before the call.
            </p>
          </div>
          <div className="grid-3 benefits">
            {BENEFITS.map((b) => (
              <div className="card rv" key={b.title}>
                <div className="ic">
                  <Icon name={b.icon} />
                </div>
                <h3>{b.title}</h3>
                <p>{b.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="panel-dark">
        <div className="wrap">
          <div className="s-head rv">
            <div>
              <span className="eyebrow">How joining works</span>
              <SplitText>From application to first call.</SplitText>
            </div>
            <p>
              We verify every professional before their profile goes live. It protects clients, and it protects your
              reputation.
            </p>
          </div>
          <Steps steps={STEPS} />
        </div>
      </div>

      <section className="s tight">
        <div className="wrap">
          <div className="s-head rv">
            <div>
              <span className="eyebrow">Keep these ready</span>
              <SplitText>What you'll need to apply.</SplitText>
            </div>
            <p>It takes about 10 minutes if you have these at hand. PDFs or clear photos are fine.</p>
          </div>
          <div className="need rv">
            {NEEDED.map(([title, text]) => (
              <div key={title}>
                <b>{title}</b>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <JoinForm key={useVisitKey()} />

      <section className="s">
        <div className="wrap faq-cols">
          <div className="s-head">
            <div>
              <span className="eyebrow">FAQ</span>
              <SplitText>Questions from professionals</SplitText>
            </div>
          </div>
          <div>
            <Faq question="How long does verification take?">
              We check your membership details against the registration body and review your documents. We'll email you
              as soon as you're approved.
            </Faq>
            <Faq question="How and when do I get paid?">
              Clients pay when they book. Payouts go to the bank account you register, on the schedule set out in the{' '}
              <span className="ph">[professional terms: payout amount per consultation and payout cycle]</span>.
            </Faq>
            <Faq question="Do I have to take a minimum number of calls?">
              No. You decide which slots to open. If you open none, you won't be booked.
            </Faq>
            <Faq question="Can clients engage me beyond the consultation?">
              Yes. The consultation is a call. Any further engagement, such as filing or drafting, is agreed directly
              between you and the client.
            </Faq>
          </div>
        </div>
      </section>
    </>
  );
}
