import { initials } from '@/lib/format';
import type { Role } from '@/types';

interface Props {
  person: { name: string; role?: Role; photo?: string };
  size?: 'sm' | 'lg' | 'xl';
}

/** Photo, or initials in the colour of the profession. */
export function Avatar({ person, size }: Props) {
  return (
    <span className={['av', person.role, size && `av--${size}`].filter(Boolean).join(' ')} aria-hidden="true">
      {initials(person.name)}
      {person.photo && <img src={person.photo} alt="" />}
    </span>
  );
}
