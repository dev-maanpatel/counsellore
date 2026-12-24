import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { SelectField, TextField } from '@/components/forms/Field';
import { Form, SubmitButton } from '@/components/forms/Form';
import { PasswordField } from '@/components/forms/PasswordField';
import { safeNext } from '@/config/links';
import { PROFESSIONS } from '@/data/professions';
import { useForm } from '@/hooks/useForm';
import { email, required } from '@/lib/validation';
import { useToast } from '@/providers/toast';
import { getAllExperts, getExpert } from '@/services/experts';
import { getSession, signInPro } from '@/services/session';
import { getSettings } from '@/services/settings';
import { SignedIn } from './SignedIn';

/**
 * INTEGRATION POINT: this build has no server, so the password is not checked and the professional
 * picks their profile. On the live site the profile comes from the account.
 */
export function ProSignIn() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const toast = useToast();
  const [current, setCurrent] = useState(() => {
    const session = getSession();
    return session?.role === 'pro' ? session : null;
  });
  const form = useForm({
    id: 'pro',
    initial: { expertId: '', email: '', password: '' },
    rules: {
      expertId: [required('Choose your profile')],
      email: [required('Enter your email'), email()],
      password: [required('Enter your password')],
    },
    onSubmit: async (v) => {
      const expert = getExpert(v.expertId);
      if (!expert) return;
      if (expert.status === 'suspended') {
        toast(`This profile is suspended. Write to ${getSettings().supportEmail} for help.`, 'error');
        return;
      }
      signInPro(expert, v.email);
      await navigate(safeNext(params.get('next'), '/pro-dashboard'));
    },
  });

  if (current) return <SignedIn session={current} onSignedOut={() => setCurrent(null)} />;
  const profiles = getAllExperts()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((e) => ({
      value: e.id,
      label: `${e.name} (${PROFESSIONS[e.role].short})${e.status === 'suspended' ? ', suspended' : ''}`,
    }));
  return (
    <>
      <section>
        <h1>Professional sign in.</h1>
        <p className="sub">Manage your schedule, see your bookings and update your profile.</p>
        <Form form={form}>
          <SelectField
            form={form}
            name="expertId"
            label="Your Counsellore profile"
            options={[{ value: '', label: 'Choose your profile' }, ...profiles]}
            hint="On the live site this is linked to your account automatically."
          />
          <TextField form={form} name="email" label="Email" type="email" autoComplete="email" />
          <PasswordField form={form} name="password" label="Password" autoComplete="current-password" />
          <div className="row">
            <label className="check">
              <input type="checkbox" name="remember" defaultChecked /> Keep me signed in
            </label>
            <button
              type="button"
              className="btn btn-link btn-sm"
              onClick={() => toast(`Write to ${getSettings().supportEmail} to set a new password.`)}
            >
              Forgot password?
            </button>
          </div>
          <SubmitButton busy={form.busy} className="btn btn-primary btn-lg btn-block">
            Sign in
          </SubmitButton>
        </Form>
      </section>
      <Link className="pro" to="/for-professionals#apply">
        <div>
          <b>Not on Counsellore yet?</b>
          <span>Apply to join as a CA, CS or Lawyer</span>
        </div>
        <span className="btn btn-ghost btn-sm">Apply</span>
      </Link>
    </>
  );
}
