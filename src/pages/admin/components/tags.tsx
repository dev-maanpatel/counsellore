import { bookingState, isRefunded } from '@/services/bookings';
import type { ClientRecord } from '@/services/clients';
import type { Application, Booking, Expert, Message, PostStatus } from '@/types';

export function BookingTag({ booking }: { booking: Booking }) {
  const state = bookingState(booking);
  const refunded = isRefunded(booking) && ', refunded';
  if (state === 'cancelled') return <span className="tag tag--red">Cancelled{refunded}</span>;
  if (state === 'completed') return <span className="tag">Completed{refunded}</span>;
  return <span className="tag tag--teal">Upcoming</span>;
}

export const ExpertTag = ({ status }: Pick<Expert, 'status'>) =>
  status === 'active' ? <span className="tag tag--teal">Listed</span> : <span className="tag tag--red">Suspended</span>;

export const DecisionTag = ({ status }: Pick<Application, 'status'>) =>
  status === 'approved' ? (
    <span className="tag tag--teal">Approved</span>
  ) : (
    <span className="tag tag--red">Rejected</span>
  );

export function ClientTag({ client }: { client: ClientRecord }) {
  if (client.flag?.blocked) return <span className="tag tag--red">Blocked</span>;
  if (!client.hasAccount) return <span className="tag">No account</span>;
  if (client.verified) return <span className="tag tag--teal">Verified</span>;
  return <span className="tag tag--gold">Not verified</span>;
}

export function PostTag({ status }: { status: PostStatus }) {
  if (status === 'published') return <span className="tag tag--teal">Published</span>;
  if (status === 'draft') return <span className="tag tag--gold">Draft</span>;
  return <span className="tag">Hidden</span>;
}

export function MessageTag({ status }: Pick<Message, 'status'>) {
  if (status === 'new') return <span className="tag tag--gold">New</span>;
  if (status === 'replied') return <span className="tag tag--teal">Replied</span>;
  return <span className="tag">Archived</span>;
}
