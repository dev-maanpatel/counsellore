import { TextField } from '@/components/forms/Field';
import { Form, SubmitButton } from '@/components/forms/Form';
import { useForm } from '@/hooks/useForm';
import { email, required } from '@/lib/validation';
import { useToast } from '@/providers/toast';
import { getAccount, isBlocked } from '@/services/accounts';
import { getSettings } from '@/services/settings';

export function ForgotPasswordForm({ onFound }: { onFound: (email: string, phone: string) => void }) {
  const toast = useToast();
  const form = useForm({
    id: 'forgot',
    initial: { email: '' },
    rules: { email: [required('Enter your email'), email()] },
    onSubmit: (v) => {
      const address = v.email.toLowerCase();
      const phone = getAccount(address)?.phone;
      if (isBlocked(address)) {
        toast(`This account has been suspended. Write to ${getSettings().supportEmail} for help.`, 'error');
      } else if (!phone) {
        toast(`There is no account for ${address}. Check the email, or create an account.`, 'error');
      } else {
        onFound(address, phone);
      }
    },
  });
  return (
    <Form form={form}>
      <TextField form={form} name="email" label="Email" type="email" autoComplete="email" />
      <SubmitButton busy={form.busy} className="btn btn-primary btn-block">
        Send code on WhatsApp
      </SubmitButton>
    </Form>
  );
}
