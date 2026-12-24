import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { TextField } from '@/components/forms/Field';
import { Form, SubmitButton } from '@/components/forms/Form';
import { OtpForm } from '@/components/forms/OtpForm';
import { Globe } from '@/components/motion/Globe';
import { useForm } from '@/hooks/useForm';
import { usePage } from '@/hooks/usePage';
import { useStored } from '@/hooks/useStore';
import { email, minLength, required } from '@/lib/validation';
import { useToast } from '@/providers/toast';
import { logAction } from '@/services/audit';
import { getAdminSession, signInAdmin } from '@/services/session';
import { getSettings } from '@/services/settings';
import type { Admin } from '@/types';

/**
 * INTEGRATION POINT: this build has no server, so any password of 8 or more characters is accepted
 * for an email on the admin list. On the live site both steps are checked on the server.
 */
export function Component() {
  usePage('adminLogin');
  const session = useStored(getAdminSession);
  const [params] = useSearchParams();
  const toast = useToast();
  /** Passed the password step, waiting for the emailed code. */
  const [pending, setPending] = useState<Admin | null>(null);
  const form = useForm({
    id: 'admin',
    initial: { email: '', password: '' },
    rules: {
      email: [required('Enter your admin email'), email()],
      password: [required('Enter your password'), minLength(8, 'Passwords are at least 8 characters')],
    },
    onSubmit: (v) => {
      const admin = getSettings().admins.find((a) => a.email === v.email.toLowerCase());
      if (admin) setPending(admin);
      else toast('That email is not on the admin list', 'error');
    },
  });

  if (session) {
    const next = params.get('next');
    return <Navigate to={next && /^\/admin(\/[\w/-]*)?$/.test(next) ? next : '/admin'} replace />;
  }
  return (
    <>
      <Globe dark className="bg-globe" />
      <main id="main">
        <div className="card">
          <img src="/assets/logo.png" alt="Counsellore. Your Business. Our Expertise." />
          <h1>Admin sign in</h1>
          {pending ? (
            <section aria-labelledby="otp-h">
              <h2 id="otp-h" style={{ fontSize: 20, marginBottom: 6 }}>
                Check your email
              </h2>
              <p className="sub" style={{ marginBottom: 16 }}>
                For extra security, enter the code we send to your admin email.
              </p>
              <OtpForm
                id="admin-otp"
                channel="email"
                to={pending.email}
                submitLabel="Verify and sign in"
                onChangeAddress={() => setPending(null)}
                onVerified={() => {
                  signInAdmin(pending);
                  logAction('Signed in', 'password and email code');
                }}
              />
            </section>
          ) : (
            <>
              <p className="sub">Manage bookings, professionals, clients and content.</p>
              <Form form={form}>
                <TextField form={form} name="email" label="Admin email" type="email" autoComplete="username" />
                <TextField
                  form={form}
                  name="password"
                  label="Password"
                  type="password"
                  autoComplete="current-password"
                />
                <SubmitButton busy={form.busy} className="btn btn-primary btn-lg btn-block">
                  Continue
                </SubmitButton>
              </Form>
            </>
          )}
          <p className="note">
            Sign-in takes two steps: your password, then a 6-digit code sent to your admin email. This static build has
            no server, so it accepts any password of 8 or more characters for an email on the admin list (Settings,
            Admin team) and shows the code on screen. The first admin is <b>admin@counsellore.com</b>. On the live site,
            both steps are checked on the server.
          </p>
        </div>
        <Link className="back" to="/">
          ← Back to counsellore.com
        </Link>
      </main>
    </>
  );
}
