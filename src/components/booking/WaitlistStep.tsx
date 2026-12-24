import { useState } from 'react';
import { Avatar } from '@/components/experts/Avatar';
import { TextField } from '@/components/forms/Field';
import { Form } from '@/components/forms/Form';
import { DialogBody, DialogFoot } from '@/components/ui/Dialog';
import { Icon } from '@/components/ui/Icon';
import { useForm } from '@/hooks/useForm';
import { formatTime, relativeDay } from '@/lib/dates';
import { firstName, normalisePhone } from '@/lib/format';
import { phone, required } from '@/lib/validation';
import { getExpertsByAvailability } from '@/services/experts';
import { joinWaitlist } from '@/services/inbox';
import { getSession } from '@/services/session';
import type { Expert } from '@/types';

interface Props {
  expert: Expert;
  onSwitch: (expertId: string) => void;
  onClose: () => void;
}

/** Shown when an expert has no free slot: leave a number, or book someone else. */
export function WaitlistStep({ expert, onSwitch, onClose }: Props) {
  const [joined, setJoined] = useState('');
  const name = firstName(expert.name);
  const form = useForm({
    id: 'bk-waitlist',
    initial: { phone: getSession()?.phone ?? '' },
    rules: { phone: [required('Enter your WhatsApp number'), phone()] },
    onSubmit: (v) => {
      const number = normalisePhone(v.phone);
      joinWaitlist(expert.id, number);
      setJoined(number);
    },
  });
  const others = getExpertsByAvailability()
    .filter((e) => e.role === expert.role && e.id !== expert.id && e.next)
    .slice(0, 3);

  if (joined) {
    return (
      <>
        <DialogBody className="bk-done">
          <span className="bk-done__icon">
            <Icon name="check" strokeWidth={2.4} />
          </span>
          <h3>You are on the list</h3>
          <p>
            We will message {joined} on WhatsApp as soon as {name} opens new slots.
          </p>
        </DialogBody>
        <DialogFoot>
          <span />
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </DialogFoot>
      </>
    );
  }
  return (
    <DialogBody>
      <Form form={form}>
        <p style={{ marginBottom: 18 }}>We will message you on WhatsApp when {name} opens new slots.</p>
        <TextField
          form={form}
          name="phone"
          label="WhatsApp number"
          wrapper="field"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
        />
        <button className="btn btn-primary" type="submit">
          Notify me
        </button>
      </Form>
      {others.length > 0 && (
        <>
          <h3 className="bk-label" style={{ marginTop: 28 }}>
            Or book someone free sooner
          </h3>
          <ul className="bk-alt">
            {others.map((e) => (
              <li key={e.id}>
                <Avatar person={e} size="sm" />
                <div>
                  <b>{e.name}</b>
                  <span>
                    {e.specialisations.join(', ')}. Next: {e.next && relativeDay(e.next.date)},{' '}
                    {e.next && formatTime(e.next.time)}
                  </span>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => onSwitch(e.id)}>
                  Book
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </DialogBody>
  );
}
