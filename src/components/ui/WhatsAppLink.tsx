import type { ComponentProps } from 'react';
import { useStoreVersion } from '@/hooks/useStore';
import { whatsappLink } from '@/services/settings';

/** Opens a WhatsApp chat with the team, with the message filled in. */
export function WhatsAppLink({ message, ...rest }: { message?: string } & Omit<ComponentProps<'a'>, 'href'>) {
  useStoreVersion();
  return <a href={whatsappLink(message)} target="_blank" rel="noopener noreferrer" {...rest} />;
}
