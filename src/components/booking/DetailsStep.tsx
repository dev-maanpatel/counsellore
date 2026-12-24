import { Link, useLocation } from 'react-router';
import { CheckField, TextAreaField, TextField } from '@/components/forms/Field';
import { Form } from '@/components/forms/Form';
import { DialogBody, DialogFoot } from '@/components/ui/Dialog';
import { loginPath } from '@/config/links';
import { useForm } from '@/hooks/useForm';
import { useSettings } from '@/hooks/useSettings';
import { firstName, normalisePhone } from '@/lib/format';
import { checked, email, minLength, phone, required } from '@/lib/validation';
import { useToast } from '@/providers/toast';
import { isBlocked } from '@/services/accounts';
import { getSession } from '@/services/session';
import type { ClientDetails, Expert } from '@/types';

export interface BookingDetails extends ClientDetails {
  question: string;
}

interface Props {
  expert: Expert;
  /** Entered earlier, when coming back to edit. */
  details: BookingDetails | null;
  onBack: () => void;
  onNext: (details: BookingDetails) => void;
  onClose: () => void;
}

export function DetailsStep({ expert, details, onBack, onNext, onClose }: Props) {
  const session = getSession();
  const toast = useToast();
  const { supportEmail } = useSettings();
  const { pathname, search } = useLocation();
  const form = useForm({
    id: 'bk',
    initial: {
      question: details?.question ?? '',
      name: details?.name ?? session?.name ?? '',
      phone: details?.phone ?? session?.phone ?? '',
      email: details?.email ?? session?.email ?? '',
      terms: !!details,
    },
    rules: {
      question: [required('Tell the expert briefly what your question is'), minLength(20)],
      name: [required('Enter your full name')],
      phone: [required('Enter the number the expert should call'), phone()],
      email: [required('Enter your email for the invoice'), email()],
      terms: [checked('Agree to the terms to continue')],
    },
    onSubmit: (v) => {
      const address = v.email.toLowerCase();
      if (isBlocked(address)) {
        toast(`This account has been suspended. Write to ${supportEmail} for help.`, 'error');
        return;
      }
      onNext({ question: v.question, name: v.name, phone: normalisePhone(v.phone), email: address });
    },
  });

  return (
    <Form form={form}>
      <DialogBody>
        <TextAreaField
          form={form}
          name="question"
          label="What do you need help with?"
          wrapper="field"
          rows={4}
          placeholder="For example: I received an intimation under section 143(1) for FY 2025-26 showing a demand. Is it correct?"
          hint={`Only ${firstName(expert.name)} sees this, so they can prepare for your call.`}
        />
        <TextField form={form} name="name" label="Full name" wrapper="field" autoComplete="name" />
        <div className="grid-2">
          <TextField
            form={form}
            name="phone"
            label="Phone for the call"
            wrapper="field"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
          />
          <TextField
            form={form}
            name="email"
            label="Email"
            wrapper="field"
            type="email"
            autoComplete="email"
            readOnly={!!session}
            hint={
              !session && (
                <>
                  Have an account?{' '}
                  <Link to={loginPath(pathname + search)} onClick={onClose}>
                    Sign in first
                  </Link>{' '}
                  to see this booking with your others.
                </>
              )
            }
          />
        </div>
        <CheckField form={form} name="terms">
          I agree to the{' '}
          <Link to="/terms" target="_blank">
            terms of use
          </Link>{' '}
          and{' '}
          <Link to="/refund" target="_blank">
            refund policy
          </Link>
          .
        </CheckField>
      </DialogBody>
      <DialogFoot>
        <button type="button" className="btn btn-link" onClick={onBack}>
          Change time
        </button>
        <button type="submit" className="btn btn-primary">
          Review and pay
        </button>
      </DialogFoot>
    </Form>
  );
}
