import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Avatar } from '@/components/experts/Avatar';
import { useBooking } from '@/providers/booking';
import type { Expert } from '@/types';

interface Props {
  expert: Expert;
  children: ReactNode;
}

/** Small expert tile that opens their booking dialog. Opened in a new tab, the link does the same there. */
export function BookExpertLink({ expert, children }: Props) {
  const openBooking = useBooking();
  return (
    <Link
      to={`/experts?book=${expert.id}`}
      aria-label={`Book ${expert.name}`}
      onClick={(e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        openBooking({ expertId: expert.id });
      }}
    >
      <Avatar person={expert} />
      <b>{expert.name}</b>
      {children}
    </Link>
  );
}
