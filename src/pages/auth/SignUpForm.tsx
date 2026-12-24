import { Link } from 'react-router';
import { CheckField, TextField } from '@/components/forms/Field';
import { Form, SubmitButton } from '@/components/forms/Form';
import { PasswordField } from '@/components/forms/PasswordField';
import { useForm } from '@/hooks/useForm';
import { normalisePhone } from '@/lib/format';
import { hashPassword } from '@/lib/password';
import { checked, email as emailRule, minLength, phone, required } from '@/lib/validation';
import { useToast } from '@/providers/toast';
import { getAccount, isBlocked, saveAccount } from '@/services/accounts';
import { getSettings } from '@/services/settings';

interface Props {
  email: string;
  onExisting: (email: string) => void;
  /** Saved but not usable yet: the WhatsApp number still has to be verified. */
  onCreated: (email: string, phone: string) => void;
}

const UNDERLINE = { textDecoration: 'underline' };

export function SignUpForm({ email, onExisting, onCreated }: Props) {
  const toast = useToast();
  const form = useForm({
    id: 'up',
    initial: { name: '', email, phone: '', password: '', terms: false },
    rules: {
      name: [required('Enter your full name')],
      email: [required('Enter your email'), emailRule()],
      phone: [required('Enter your mobile number'), phone()],
      password: [required('Create a password'), minLength(8, 'Use at least 8 characters')],
      terms: [checked('Agree to the terms to create an account')],
    },
    onSubmit: async (v) => {
      const address = v.email.toLowerCase();
      if (isBlocked(address)) {
        toast(`This email cannot be used. Write to ${getSettings().supportEmail} for help.`, 'error');
        return;
      }
      if (getAccount(address)?.verified) {
        toast(`There is already an account for ${address}. Sign in instead.`, 'error');
        onExisting(address);
        return;
      }
      /* Not trimmed: spaces count in a password. */
      const pw = await hashPassword(form.values.password);
      saveAccount(address, {
        name: v.name,
        phone: normalisePhone(v.phone),
        verified: false,
        ...(pw && { pw }),
      });
      onCreated(address, v.phone);
    },
  });

  return (
    <Form form={form}>
      <TextField form={form} name="name" label="Full name" autoComplete="name" />
      <div className="grid-2">
        <TextField form={form} name="email" label="Email" type="email" autoComplete="email" />
        <TextField
          form={form}
          name="phone"
          label="Phone (WhatsApp)"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+91"
        />
      </div>
      <PasswordField
        form={form}
        name="password"
        label="Password"
        autoComplete="new-password"
        hint="At least 8 characters."
      />
      <CheckField form={form} name="terms" style={{ marginBottom: 22 }}>
        I agree to the{' '}
        <Link to="/terms" target="_blank" style={UNDERLINE}>
          terms of use
        </Link>{' '}
        and{' '}
        <Link to="/privacy" target="_blank" style={UNDERLINE}>
          privacy policy
        </Link>
        .
      </CheckField>
      <SubmitButton busy={form.busy} className="btn btn-primary btn-lg btn-block">
        Create account
      </SubmitButton>
    </Form>
  );
}
