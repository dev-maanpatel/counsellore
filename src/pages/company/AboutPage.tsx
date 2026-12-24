import { Link } from 'react-router';
import { BookExpertLink } from '@/components/experts/BookExpertLink';
import { Crumbs } from '@/components/layout/Crumbs';
import { CountUp } from '@/components/motion/CountUp';
import { SplitText } from '@/components/motion/SplitText';
import { PROFESSIONS } from '@/data/professions';
import { usePage } from '@/hooks/usePage';
import { useSettings } from '@/hooks/useSettings';
import { useStored } from '@/hooks/useStore';
import { getExperts } from '@/services/experts';

const VALUES = [
  ['Excellence', 'The highest standards of professional service, on every call.'],
  ['Integrity', 'Ethical practice and transparency, including on price.'],
  ['Collaboration', 'CAs, CSs and Lawyers in one place, for problems that cross disciplines.'],
  ['Client first', 'Your situation, your timing, your questions.'],
] as const;

const CHECKS = [
  [
    'Membership number',
    'Each applicant gives their ICAI, ICSI or Bar Council registration number, which we check with the body.',
  ],
  ['Membership certificate', 'A copy of the membership certificate, plus a certificate of practice where it applies.'],
  ['Identity', 'A government ID that matches the name on the membership records.'],
  ['Approval', 'Only after these checks is the profile approved and opened for bookings.'],
] as const;

export function Component() {
  usePage('about');
  const { fee, feeText } = useSettings();
  const experts = useStored(getExperts).sort((a, b) => a.role.localeCompare(b.role));
  return (
    <>
      <section className="phero ab-hero">
        <div className="wrap">
          <Crumbs trail={[['/', 'Home']]} current="About" />
          <SplitText as="h1">
            Built for people who don't know what applies to them, <em>but know they need to get it right.</em>
          </SplitText>
        </div>
      </section>

      <section className="s tight" style={{ paddingTop: 8 }}>
        <div className="wrap story">
          <blockquote className="rv">
            Most people don't struggle with compliance because it's difficult. They struggle because they don't know
            what applies to them.
          </blockquote>
          <div className="txt rv">
            <p>
              A notice arrives. A deadline is coming. A business needs registering, a contract needs signing, a return
              needs filing. And the first question is always the same: who do I even ask?
            </p>
            <p>
              Searching online gives you a hundred generic answers and none about your situation. Walking into an office
              means appointments, waiting and fees you can't predict. So people put it off, guess, or ask someone who
              isn't qualified.
            </p>
            <p>
              Counsellore was built to remove that confusion. Instead of searching endlessly or relying on generic
              advice, you get connected to the right professional for your exact situation: a verified Chartered
              Accountant, Company Secretary or Lawyer, on a call, at a time you choose.
            </p>
            <p>Simple, direct, and built for clarity.</p>
          </div>
        </div>
      </section>

      <section className="s tight flush-top">
        <div className="wrap">
          <div className="nums rv">
            <div>
              <CountUp value={experts.length} />
              <span>Verified experts on the platform</span>
            </div>
            <div>
              <CountUp value={3} />
              <span>Professions: CAs, CSs and Lawyers</span>
            </div>
            <div>
              <CountUp value={fee} prefix="₹" />
              <span>One clear price per consultation</span>
            </div>
          </div>
        </div>
      </section>

      <div className="panel-dark">
        <div className="wrap mission">
          <div className="rv">
            <span className="eyebrow">What we stand for</span>
            <h2 style={{ margin: '16px 0 18px' }}>
              To make professional advice simple, accessible and easy to act on.
            </h2>
            <p style={{ fontSize: 17 }}>
              So individuals and businesses can move forward with clarity, without second-guessing or delays.
            </p>
          </div>
          <div className="vals rv">
            {VALUES.map(([title, text]) => (
              <div key={title}>
                <b>{title}</b>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <section className="s">
        <div className="wrap">
          <div className="s-head rv">
            <div>
              <span className="eyebrow">How we verify</span>
              <SplitText>
                No one takes a call
                <br />
                until they've been checked.
              </SplitText>
            </div>
            <p>
              Every professional applies with documents, and we check them against their registration body before their
              profile goes live.
            </p>
          </div>
          <div className="verify">
            {CHECKS.map(([title, text]) => (
              <div className="card rv" key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
          <div className="bodies rv">
            <span className="chip">CAs · ICAI</span>
            <span className="chip gold">CSs · ICSI</span>
            <span className="chip ink">Lawyers · Bar Council</span>
          </div>
        </div>
      </section>

      <section className="s flush-top">
        <div className="wrap">
          <div className="s-head rv">
            <div>
              <span className="eyebrow">The network</span>
              <SplitText>The professionals behind Counsellore.</SplitText>
            </div>
            <Link to="/experts" className="btn btn-ghost">
              Book one of them →
            </Link>
          </div>
          <div className="wall rv">
            {experts.map((e) => (
              <BookExpertLink key={e.id} expert={e}>
                <span>{PROFESSIONS[e.role].short}</span>
              </BookExpertLink>
            ))}
          </div>
        </div>
      </section>

      <div className="cta">
        <div className="wrap">
          <SplitText>Have a question that's been sitting on your mind?</SplitText>
          <p>Get it answered by someone qualified. Today.</p>
          <div className="row">
            <Link to="/experts" className="btn btn-white btn-lg">
              Book a consultation · {feeText} →
            </Link>
            <Link to="/for-professionals" className="btn btn-outline-white btn-lg">
              Join as a professional
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
