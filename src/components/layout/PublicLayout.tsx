import { Outlet, useLocation } from 'react-router';
import { Icon } from '@/components/ui/Icon';
import { WhatsAppLink } from '@/components/ui/WhatsAppLink';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

/** Header, footer and floating WhatsApp button around every public page. */
export function PublicLayout() {
  const { pathname } = useLocation();
  return (
    <>
      <SiteHeader />
      <Outlet />
      <SiteFooter />
      <WhatsAppLink className="wa-float" aria-label="Chat with Counsellore on WhatsApp">
        <Icon name="whatsapp" className="wa-ic" />
        <span>{pathname === '/services' ? 'Get a quote' : 'Chat with us'}</span>
      </WhatsAppLink>
    </>
  );
}
