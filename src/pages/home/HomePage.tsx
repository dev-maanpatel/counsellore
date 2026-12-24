import { Link } from 'react-router';
import { SplitText } from '@/components/motion/SplitText';
import { usePage } from '@/hooks/usePage';
import { useSettings } from '@/hooks/useSettings';
import { DeadlineSection } from './DeadlineSection';
import { ExpertStrip } from './ExpertStrip';
import { FaqSection } from './FaqSection';
import { Hero } from './Hero';
import { ProblemSection } from './ProblemSection';
import { ServiceStack } from './ServiceStack';
import { TrustRibbon } from './TrustRibbon';

export function Component() {
  usePage('home');
  const { feeText } = useSettings();
  return (
    <>
      <Hero />
      <TrustRibbon />
      <ProblemSection />
      <ServiceStack />
      <ExpertStrip />
      <DeadlineSection />
      <FaqSection />
      <div className="cta">
        <div className="wrap">
          <SplitText>Stop guessing. Talk to someone who knows.</SplitText>
          <p className="rv">Verified CAs, CSs and Lawyers, one call away.</p>
          <div className="row rv">
            <Link to="/experts" className="btn btn-white btn-lg">
              Book a consultation · {feeText} →
            </Link>
            <Link to="/services" className="btn btn-outline-white btn-lg">
              Get it done for you
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
