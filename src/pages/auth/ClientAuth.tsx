import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { OtpForm } from '@/components/forms/OtpForm';
import { loginPath, safeNext } from '@/config/links';
import { hashPassword } from '@/lib/password';
import { useToast } from '@/providers/toast';
import { getAccount, saveAccount } from '@/services/accounts';
import { getSession, signInClient } from '@/services/session';
import { ForgotPasswordForm } from './ForgotPasswordForm';
import { SignedIn } from './SignedIn';
import { SignInForm } from './SignInForm';
import { SignUpForm } from './SignUpForm';

type View =
  | { name: 'signedIn' | 'signUp' | 'signIn' | 'forgot' }
  /** Enter the code sent to WhatsApp, to finish signing up or to set a new password. */
  | { name: 'verify'; phone: string; reason: 'new' | 'unverified' | 'reset' };

const VERIFY_COPY = {
  new: 'Last step: enter the code we send to your WhatsApp. Your account works once the number is verified.',
  unverified: 'Your account is not verified yet. Enter the code we send to your WhatsApp to finish.',
  reset: 'Enter the code we send to the WhatsApp number on your account, then choose a new password.',
};

export function ClientAuth() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const { hash } = useLocation();
  const next = params.get('next');
  const [current] = useState(getSession);
  const [view, setView] = useState<View>({
    name: current ? 'signedIn' : hash === '#signup' ? 'signUp' : 'signIn',
  });
  /** Carried between the forms so it is typed once. */
  const [email, setEmail] = useState('');
  const show = (name: 'signUp' | 'signIn' | 'forgot') => setView({ name });

  const finish = async (address: string, justVerified: boolean) => {
    const now = new Date().toISOString();
    saveAccount(address, { lastSignIn: now, ...(justVerified && { verified: true, verifiedAt: now }) });
    const account = getAccount(address);
    if (!account) return;
    signInClient({ name: account.name, email: address, phone: account.phone });
    if (justVerified) toast('Number verified. Your account is ready.');
    await navigate(safeNext(next, '/account'));
  };
  const onCodeVerified = async (reason: 'new' | 'unverified' | 'reset', password: string) => {
    if (reason === 'reset') {
      const pw = await hashPassword(password);
      if (pw) saveAccount(email, { pw });
      toast('Password changed');
    }
    await finish(email, !getAccount(email)?.verified);
  };

  const backToSignIn = (
    <p className="alt">
      <button type="button" className="btn btn-link btn-sm" onClick={() => show('signIn')}>
        Back to sign in
      </button>
    </p>
  );
  const tab = (name: 'signIn' | 'signUp', label: string) => (
    <button
      type="button"
      role="tab"
      id={`tab-${name}`}
      aria-controls="auth-panel"
      aria-selected={view.name === name}
      onClick={() => show(name)}
    >
      {label}
    </button>
  );

  return (
    <>
      {(view.name === 'signIn' || view.name === 'signUp') && (
        <div className="tabs" role="tablist" aria-label="Account">
          {tab('signIn', 'Sign in')}
          {tab('signUp', 'Create account')}
        </div>
      )}

      {view.name === 'signedIn' && current && <SignedIn session={current} onSignedOut={() => show('signIn')} />}

      {view.name === 'signIn' && (
        <section id="auth-panel" role="tabpanel" aria-labelledby="tab-signIn">
          <h1>Welcome back.</h1>
          <p className="sub">Sign in to see your consultations and invoices.</p>
          <SignInForm
            email={email}
            onForgot={() => show('forgot')}
            onNoAccount={(address) => {
              setEmail(address);
              show('signUp');
            }}
            onUnverified={(address, phone) => {
              setEmail(address);
              setView({ name: 'verify', phone, reason: 'unverified' });
            }}
            onSignedIn={(address) => finish(address, false)}
          />
        </section>
      )}

      {view.name === 'signUp' && (
        <section id="auth-panel" role="tabpanel" aria-labelledby="tab-signUp">
          <h1>Create your account.</h1>
          <p className="sub">It takes a minute. You only pay when you book a consultation.</p>
          <SignUpForm
            email={email}
            onExisting={(address) => {
              setEmail(address);
              show('signIn');
            }}
            onCreated={(address, phone) => {
              setEmail(address);
              setView({ name: 'verify', phone, reason: 'new' });
            }}
          />
        </section>
      )}

      {view.name === 'verify' && (
        <section>
          <h1>{view.reason === 'reset' ? 'Set a new password' : 'Verify your WhatsApp number'}</h1>
          <p className="sub">{VERIFY_COPY[view.reason]}</p>
          <OtpForm
            id="login-otp"
            to={view.phone}
            submitLabel={view.reason === 'reset' ? 'Save password and sign in' : 'Verify and sign in'}
            passwordLabel={view.reason === 'reset' ? 'New password' : undefined}
            onVerified={(password) => onCodeVerified(view.reason, password)}
            onChangeAddress={view.reason === 'reset' ? undefined : () => show('signUp')}
          />
          {backToSignIn}
        </section>
      )}

      {view.name === 'forgot' && (
        <section>
          <h1>Reset your password</h1>
          <p className="sub">
            Enter the email you signed up with. We'll send a code to your WhatsApp so you can set a new password.
          </p>
          <ForgotPasswordForm
            onFound={(address, phone) => {
              setEmail(address);
              setView({ name: 'verify', phone, reason: 'reset' });
            }}
          />
          {backToSignIn}
        </section>
      )}

      <Link className="pro" to={loginPath(undefined, true)}>
        <div>
          <b>Are you a CA, CS or Lawyer?</b>
          <span>Sign in to your professional account</span>
        </div>
        <span className="btn btn-ghost btn-sm">Professional login</span>
      </Link>
    </>
  );
}
