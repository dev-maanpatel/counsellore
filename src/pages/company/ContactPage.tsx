import { Link } from 'react-router';
import { Crumbs } from '@/components/layout/Crumbs';
import { SplitText } from '@/components/motion/SplitText';
import { Faq } from '@/components/ui/Faq';
import { Icon } from '@/components/ui/Icon';
import { WhatsAppLink } from '@/components/ui/WhatsAppLink';
import { usePage } from '@/hooks/usePage';
import { useSettings } from '@/hooks/useSettings';
import { telHref } from '@/lib/format';
import { ContactForm } from './ContactForm';

const UNDERLINE = { textDecoration: 'underline' };

export function Component() {
  usePage('contact');
  const { feeText, waDisplay, supportPhone, supportEmail } = useSettings();
  return (
    <>
      <section className="phero">
        <div className="wrap hero-split">
          <Crumbs trail={[['/', 'Home']]} current="Contact" />
          <SplitText as="h1">
            We're here to <em>help.</em>
          </SplitText>
          <p className="lead rv">
            Questions about a booking, a payment, your account or joining as a professional? Reach us any way you like.
          </p>
        </div>
      </section>

      <section className="s flush-top">
        <div className="wrap ct">
          <div>
            <div className="ways rv">
              <WhatsAppLink className="way">
                <div className="ic" style={{ background: '#E3F6EA', color: '#1FAF54' }}>
                  <Icon name="whatsapp" />
                </div>
                <div>
                  <b>{waDisplay}</b>
                  <span>WhatsApp us for a service quote</span>
                </div>
              </WhatsAppLink>
              <a className="way" href={telHref(supportPhone)}>
                <div className="ic">
                  <Icon name="phone" strokeWidth={2} />
                </div>
                <div>
                  <b>{supportPhone}</b>
                  <span>Call us</span>
                </div>
              </a>
              <a className="way" href={`mailto:${supportEmail}`}>
                <div className="ic">
                  <Icon name="mail" strokeWidth={2} />
                </div>
                <div>
                  <b>{supportEmail}</b>
                  <span>We usually reply within 24 hours</span>
                </div>
              </a>
              <a className="way" href="https://www.instagram.com/counsellore_">
                <div className="ic">
                  <Icon name="instagram" strokeWidth={2} />
                </div>
                <div>
                  <b>@counsellore_</b>
                  <span>Follow us on Instagram</span>
                </div>
              </a>
            </div>
            <div className="redirect rv">
              <b>Need advice on your own matter?</b>
              <p>Our support team can't give tax or legal advice, but a verified expert can, on a call today.</p>
              <Link to="/experts" className="btn btn-white">
                Book an expert · {feeText}
              </Link>
            </div>
          </div>
          <ContactForm />
        </div>
      </section>

      <section className="s">
        <div className="wrap faq-cols">
          <div className="s-head">
            <div>
              <span className="eyebrow">Quick answers</span>
              <SplitText>Before you write in</SplitText>
            </div>
          </div>
          <div>
            <Faq question="How do I reschedule a consultation?">
              Go to your account, open the upcoming consultation and choose Reschedule. If you can't find a suitable
              slot, write to us and we'll help.
            </Faq>
            <Faq question="When can I get a refund?">
              Refunds are given if the expert doesn't attend, if a professional can't be assigned, or for a duplicate
              payment. Write to {supportEmail} within 48 hours. Full details are in our{' '}
              <Link to="/refund" style={UNDERLINE}>
                refund policy
              </Link>
              .
            </Faq>
            <Faq question="Where do I find my invoice?">
              Every invoice is in your account under Invoices, ready to view or download as a PDF.
            </Faq>
            <Faq question="How do I join as a professional?">
              Apply on our{' '}
              <Link to="/for-professionals" style={UNDERLINE}>
                For professionals
              </Link>{' '}
              page with your membership details. We verify them before your profile goes live.
            </Faq>
          </div>
        </div>
      </section>
    </>
  );
}
