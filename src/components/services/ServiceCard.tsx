import { Icon } from '@/components/ui/Icon';
import { WhatsAppButton } from '@/components/ui/WhatsAppButton';
import type { Service } from '@/types';

export const quoteMessage = (what: string) => `Hi Counsellore, I would like a quote for ${what}.`;

export function ServiceCard({ service, onDetails }: { service: Service; onDetails: () => void }) {
  return (
    <article className="svc-card rv">
      {service.popular && <span className="chip gold pop">Popular</span>}
      <h3>{service.name}</h3>
      <p className="x">{service.summary}</p>
      <ul className="inc">
        {service.included.slice(0, 4).map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <div className="meta">
        <span className="chip line">
          <Icon name="clock" strokeWidth={2} />
          {service.timeline}
        </span>
        <button type="button" className="more" onClick={onDetails}>
          What you'll need
        </button>
      </div>
      <WhatsAppButton className="btn-block" message={quoteMessage(service.name)}>
        Get a quote on WhatsApp
      </WhatsAppButton>
    </article>
  );
}
