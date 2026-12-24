import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { useSettings } from '@/hooks/useSettings';
import { animateBook } from './animateBook';

const STEPS = [
  ['Choose your expert', 'CA, CS or Lawyer. Browse verified profiles by specialisation.'],
  ['Describe your issue', 'A short summary so the expert comes prepared for your call.'],
  ['Book a slot', 'Pick a date and time that works for you and pay securely.'],
  ['Get the call', 'The professional calls you at your slot and walks you through it.'],
] as const;
const PROFESSIONS = [
  ['ca', 'CA', 'Chartered Accountants', 'Tax, GST & your finances'],
  ['cs', 'CS', 'Company Secretaries', 'Company law & ROC compliance'],
  ['lawyer', '§', 'Lawyers', 'Legal advice, contracts & notices'],
] as const;

const Logo = () => <img src="/assets/logo.png" alt="" width={1600} height={424} decoding="async" />;

/** "How it works", drawn as a ledger that opens by itself once it is on screen. */
export function ProcessBook() {
  const { feeText } = useSettings();
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => (stage.current ? animateBook(stage.current) : undefined), []);

  return (
    <div className="book-stage" ref={stage}>
      <div className="book-shadow" aria-hidden="true" />
      <div className="book-tilt">
        <div className="book" id="how" aria-labelledby="how-h">
          <div className="pg right">
            <div className="pghd" aria-hidden="true">
              <span>Steps</span>
              <span>1 – 4</span>
            </div>
            <ol className="flow">
              {STEPS.map(([title, text], i) => (
                <li key={title}>
                  <span className="dot" aria-hidden="true">
                    {i + 1}
                  </span>
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                  <svg
                    className="tick"
                    viewBox="0 0 26 26"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 14l5 5L21 7" />
                  </svg>
                </li>
              ))}
            </ol>
            <p className="rp-note">
              No retainers, no office visits.<span>Just a call that solves it.</span>
            </p>
          </div>
          <span className="leaf l1" aria-hidden="true" />
          <span className="leaf l2" aria-hidden="true" />
          <span className="leaf l3" aria-hidden="true" />
          <div className="cover">
            <div className="face front" aria-hidden="true">
              <div className="emb">
                <span className="plate">
                  <Logo />
                </span>
                <small>CA · CS · LAW</small>
              </div>
            </div>
            <div className="face back">
              <div className="pghd" aria-hidden="true" style={{ paddingLeft: 0 }}>
                <span className="pglogo">
                  <Logo />
                </span>
                <span>₹ · § · ⚖</span>
              </div>
              <h2 className="process-h" id="how-h">
                From confused to clear in <em>four steps</em>
              </h2>
              <div className="lp-label">
                <div>
                  <b>Verified CAs, CSs &amp; Lawyers</b>
                  <span>ICAI, ICSI &amp; Bar Council checked</span>
                </div>
                <div className="stamp" aria-hidden="true">
                  VERIFIED
                  <br />
                  ICAI · ICSI
                  <br />
                  BAR
                </div>
              </div>
              <ul className="ledger">
                {PROFESSIONS.map(([role, badge, name, text]) => (
                  <li key={role}>
                    <span className={`av ${role}`} aria-hidden="true">
                      {badge}
                    </span>
                    <div>
                      <b>{name}</b>
                      <small>{text}</small>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="process-foot">
                <span>
                  <b>{feeText}</b> per call, incl. GST
                </span>
                <Link to="/experts" className="btn btn-primary">
                  Find your expert
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
