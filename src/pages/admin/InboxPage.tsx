import { useNavigate, useParams } from 'react-router';
import { useStored } from '@/hooks/useStore';
import { getMessages, getSubscribers, getWaitlist } from '@/services/inbox';
import { AdminPage } from './components/AdminPage';
import { Tabs } from './components/filters';
import { MessageList } from './components/MessageList';
import { SubscriberList } from './components/SubscriberList';
import { WaitlistList } from './components/WaitlistList';

const TABS = ['messages', 'waitlists', 'subscribers'] as const;

export function Component() {
  const { tab: tabParam } = useParams();
  const tab = TABS.find((t) => t === tabParam) ?? 'messages';
  const navigate = useNavigate();
  const messages = useStored(getMessages);
  return (
    <AdminPage
      title="Inbox"
      sub="Messages from the Contact page, people waiting for a fully booked expert, and newsletter subscribers."
    >
      <Tabs
        label="Inbox"
        active={tab}
        onSelect={(id) => void navigate(`/admin/inbox/${id}`)}
        tabs={[
          { id: 'messages', label: 'Messages', count: `${messages.filter((m) => m.status === 'new').length} new` },
          { id: 'waitlists', label: 'Waitlists', count: getWaitlist().length },
          { id: 'subscribers', label: 'Subscribers', count: getSubscribers().length },
        ]}
      />
      {tab === 'messages' && <MessageList />}
      {tab === 'waitlists' && <WaitlistList />}
      {tab === 'subscribers' && <SubscriberList />}
    </AdminPage>
  );
}
