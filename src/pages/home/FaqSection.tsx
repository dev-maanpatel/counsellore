import { Link } from 'react-router';
import { SplitText } from '@/components/motion/SplitText';
import { Faq } from '@/components/ui/Faq';
import { useSettings } from '@/hooks/useSettings';
import { telHref } from '@/lib/format';

export function FaqSection() {
  const { feeText, waDisplay, supportPhone, supportEmail } = useSettings();
  return (
    <section className="s flush-top" id="faq">
      <div className="wrap faq-grid">
        <div className="faq-side">
          <span className="eyebrow">Questions</span>
          <SplitText style={{ marginTop: 14 }}>Everything you need to know.</SplitText>
          <div className="help-card rv">
            <h4>Still have a question?</h4>
            <p>Our support team usually replies within 24 hours.</p>
            <div className="row">
              <a href={telHref(supportPhone)} className="link">
                {supportPhone}
              </a>
              <a href={`mailto:${supportEmail}`} className="link">
                {supportEmail}
              </a>
              <Link to="/contact" className="link">
                Send us a message →
              </Link>
            </div>
          </div>
        </div>
        <div className="faq-list" data-scrub=".8" data-start="1">
          <Faq question="What is Counsellore?" open>
            Counsellore connects individuals and businesses in India with verified Chartered Accountants, Company
            Secretaries and Lawyers for direct consultation on tax, legal and compliance matters. Our team also handles
            the work itself, such as company, GST, FSSAI and trademark registrations and yearly compliance.
          </Faq>
          <Faq question="What's the difference between a consultation and a service?">
            A consultation is a {feeText} call where an expert advises you on your situation. A service is work we do
            for you, like registering your company or filing your GST returns, quoted separately. Message us on WhatsApp
            at {waDisplay} for a quote.
          </Faq>
          <Faq question="How are the professionals verified?">
            CAs are verified against ICAI membership, CSs against ICSI, and Lawyers against Bar Council registration,
            before they can take any consultation.
          </Faq>
          <Faq question="How much does a consultation cost?">
            Browsing professionals is free. Each consultation costs {feeText} including GST. There are no subscriptions,
            retainers or long-term commitments.
          </Faq>
          <Faq question="How does the call happen?">
            Once you book a slot and pay, the professional calls you directly at the time you chose. You can see and
            manage your bookings from your account.
          </Faq>
          <Faq question="Can I consult a CA online for GST or ITR?">
            Yes. Verified CAs on Counsellore help with GST registration and filing, ITC reconciliation, GST notices, ITR
            filing, TDS and advance tax.
          </Faq>
          <Faq question="Is Counsellore available across India?">
            Yes. Every consultation happens over a phone call, so you can talk to an expert wherever you are in India.
          </Faq>
        </div>
      </div>
    </section>
  );
}
