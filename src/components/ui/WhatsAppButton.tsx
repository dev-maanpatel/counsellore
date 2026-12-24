import type { ComponentProps } from 'react';
import { Icon } from '@/components/ui/Icon';
import { WhatsAppLink } from '@/components/ui/WhatsAppLink';

/** Green button with the WhatsApp mark. */
export function WhatsAppButton({ className = '', children, ...rest }: ComponentProps<typeof WhatsAppLink>) {
  return (
    <WhatsAppLink className={`btn btn-wa ${className}`.trim()} {...rest}>
      <Icon name="whatsapp" className="wa-ic" />
      {children}
    </WhatsAppLink>
  );
}
