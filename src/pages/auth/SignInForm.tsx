import { TextField } from '@/components/forms/Field';
import { Form, SubmitButton } from '@/components/forms/Form';
import { PasswordField } from '@/components/forms/PasswordField';
import { useForm } from '@/hooks/useForm';
import { checkPassword, hashPassword } from '@/lib/password';
import { email as emailRule, required } from '@/lib/validation';
import { useToast } from '@/providers/toast';
import { getAccount, isBlocked, saveAccount } from '@/services/accounts';
import { getSettings } from '@/services/settings';

interface Props {
  email: string;
  onForgot: () => void;
  onNoAccount: (email: string) => void;
  onUnverified: (email: string, phone: string) => void;
  onSignedIn: (email: string) => Promise<void>;
}

export function SignInForm({ email, onForgot, onNoAccount, onUnverified, onSignedIn }: Props) {
  const toast = useToast();
  const form = useForm({
    id: 'in',
    initial: { email, password: '' },
    rules: {
      email: [required('Enter your email'), emailRule()],
      password: [required('Enter your password')],
    },
    onSubmit: async (v) => {
      const address = v.email.toLowerCase();
      /* Not trimmed: spaces count in a password. */
      const { password } = form.values;
      const { supportEmail } = getSettings();
      if (isBlocked(address)) {
        toast(`This account has been suspended. Write to ${supportEmail} for help.`, 'error');
        return;
      }
      const account = getAccount(address);
      if (!account) {
        toast(`There is no account for ${address}. Create one below, or check the email.`, 'error');
        onNoAccount(address);
        return;
      }
      if (account.pw) {
        if (!(await checkPassword(password, account.pw))) {
          toast('The email or password is not right. Use Forgot password to set a new one.', 'error');
          return;
        }
      } else {
        /* An account without a password keeps the one typed now. */
        const pw = await hashPassword(password);
        if (pw) saveAccount(address, { pw });
      }
      if (account.verified) await onSignedIn(address);
      else if (account.phone) onUnverified(address, account.phone);
      else toast(`This account has no WhatsApp number. Write to ${supportEmail} for help.`, 'error');
    },
  });

  return (
    <Form form={form}>
      <TextField form={form} name="email" label="Email" type="email" autoComplete="email" />
      <PasswordField form={form} name="password" label="Password" autoComplete="current-password" />
      <div className="row">
        <label className="check">
          <input type="checkbox" name="remember" defaultChecked /> Keep me signed in
        </label>
        <button type="button" className="btn btn-link btn-sm" onClick={onForgot}>
          Forgot password?
        </button>
      </div>
      <SubmitButton busy={form.busy} className="btn btn-primary btn-lg btn-block">
        Sign in
      </SubmitButton>
    </Form>
  );
}
