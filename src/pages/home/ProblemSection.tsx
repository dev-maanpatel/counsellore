import { Link } from 'react-router';
import { SplitText } from '@/components/motion/SplitText';

const ca = { to: '/chartered-accountants', go: 'Talk to a CA' };
const cs = { to: '/company-secretaries', go: 'Talk to a CS' };
const lawyer = { to: '/lawyers', go: 'Talk to a lawyer' };

const PROBLEMS = [
  {
    ...ca,
    title: 'I got an income tax notice',
    text: 'Understand what it means, the deadline to reply, and exactly what to submit.',
    tag: 'INCOME TAX · CA',
  },
  {
    ...ca,
    title: 'Do I need GST registration?',
    text: 'Thresholds, returns, input tax credit and notices, explained for your business.',
    tag: 'GST · CA',
  },
  {
    ...cs,
    title: 'I want to start a company',
    text: 'Pvt Ltd, LLP, OPC or partnership? Choose the right structure and get it registered.',
    tag: 'COMPANY LAW · CS',
  },
  {
    ...lawyer,
    title: 'I received a legal notice',
    text: 'Know your position, your options and how to respond before the deadline passes.',
    tag: 'LEGAL · LAWYER',
  },
  {
    ...lawyer,
    title: 'I need a contract checked',
    text: 'Agreements, NDAs, rental deeds and founder agreements reviewed before you sign.',
    tag: 'CONTRACTS · LAWYER',
  },
  {
    ...cs,
    title: 'My company filings are pending',
    text: 'Annual returns, DIR-3 KYC, director changes and strike-off, sorted on time.',
    tag: 'ROC · CS',
  },
];

export function ProblemSection() {
  return (
    <section className="s">
      <div className="wrap">
        <div className="prob-head">
          <div>
            <span className="eyebrow">Start with your problem</span>
            <SplitText>Not sure who to ask? Start with what's worrying you.</SplitText>
          </div>
          <div className="side">
            <p className="rv">
              Most people don't struggle because compliance is hard. They struggle because they don't know what applies
              to them. Pick the closest match.
            </p>
            <Link to="/experts" className="btn btn-ghost rv">
              Browse all experts →
            </Link>
          </div>
        </div>
        <div className="prob-grid">
          {PROBLEMS.map((p, i) => (
            <Link key={p.title} to={p.to} className="prob" data-scrub=".5" data-start="1.02">
              <span className="ix" aria-hidden="true">
                0{i + 1}
              </span>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
              <div className="tag">{p.tag}</div>
              <div className="go">
                {p.go}
                <i aria-hidden="true">→</i>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
