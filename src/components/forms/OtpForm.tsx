import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { normalisePhone } from '@/lib/format';
import { passwordProblem } from '@/lib/validation';
import { sendOtp, verifyOtp } from '@/services/otp';

const CHANNELS = {
  whatsapp: {
    to: 'on WhatsApp to',
    label: 'Code from WhatsApp',
    from: 'from WhatsApp',
    change: 'Change number',
    demo: 'Demo build: no WhatsApp message is sent yet.',
  },
  email: {
    to: 'by email to',
    label: 'Code from your email',
    from: 'from your email',
    change: 'Use a different email',
    demo: 'Demo build: no email is sent yet.',
  },
};
const RESEND_AFTER = 30;

interface Props {
  id: string;
  channel?: keyof typeof CHANNELS;
  /** Phone number or email address the code goes to. */
  to: string;
  submitLabel: string;
  /** Also ask for a new password, with this label. */
  passwordLabel?: string;
  onVerified: (password: string) => void | Promise<void>;
  onChangeAddress?: () => void;
}

/** Sends a 6-digit code, checks it, and allows a resend after 30 seconds. */
export function OtpForm({
  id,
  channel = 'whatsapp',
  to,
  submitLabel,
  passwordLabel,
  onVerified,
  onChangeAddress,
}: Props) {
  const via = CHANNELS[channel];
  const address = channel === 'email' ? to : normalisePhone(to);
  const [sent, setSent] = useState<{ ref: string; demoCode?: string } | null>(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [spent, setSpent] = useState(false);
  const [wait, setWait] = useState(RESEND_AFTER);
  const input = useRef<HTMLInputElement>(null);
  /** Ignores a reply that arrives after a newer code was asked for. */
  const request = useRef(0);

  const send = useCallback(async () => {
    const current = ++request.current;
    const result = await sendOtp();
    if (current !== request.current) return;
    setSent(result);
    setSpent(false);
    setCode('');
    setWait(RESEND_AFTER);
    input.current?.focus();
  }, []);

  useEffect(() => {
    void send();
    return () => {
      // A counter, not a DOM node: the latest value is the one to raise.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      request.current++;
    };
  }, [send]);

  useEffect(() => {
    if (!sent || wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [sent, wait]);

  const resend = () => {
    setSent(null);
    setError('');
    void send();
  };

  const submit = async (e: SyntheticEvent) => {
    e.preventDefault();
    if (!sent || busy) return;
    if (code.length !== 6) {
      setError(`Enter the 6-digit code ${via.from}`);
      input.current?.focus();
      return;
    }
    const problem = passwordLabel ? passwordProblem(password, confirm) : '';
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    try {
      const result = await verifyOtp(sent.ref, code);
      if (result.ok) {
        await onVerified(password);
        return;
      }
      setError(
        result.reason === 'expired'
          ? 'This code has expired. Send a new one.'
          : result.reason === 'locked'
            ? 'Too many wrong tries. Send a new code.'
            : `That code is not right. ${result.left} ${result.left === 1 ? 'try' : 'tries'} left.`,
      );
      if (result.reason !== 'wrong') setSpent(true);
      input.current?.select();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="otp">
      <p className="otp-lead" aria-live="polite">
        {sent ? 'We sent' : 'Sending'} a 6-digit code {via.to} <b>{address}</b>
        {sent ? '. It works for 10 minutes.' : '…'}
      </p>
      {sent?.demoCode && (
        <p className="otp-demo">
          {via.demo} Your code is <b>{sent.demoCode}</b>.
        </p>
      )}
      <form method="post" noValidate onSubmit={submit}>
        <div className="field">
          <label htmlFor={`${id}-code`}>{via.label}</label>
          <input
            ref={input}
            className="input otp-input"
            id={`${id}-code`}
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            aria-describedby={`${id}-err`}
            aria-invalid={!!error}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
              setError('');
            }}
          />
        </div>
        {passwordLabel && (
          <div className="grid-2 pw-fields">
            <div className="field">
              <label htmlFor={`${id}-pw`}>{passwordLabel}</label>
              <input
                className="input"
                id={`${id}-pw`}
                name="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <p className="hint">At least 8 characters.</p>
            </div>
            <div className="field">
              <label htmlFor={`${id}-pw2`}>Confirm password</label>
              <input
                className="input"
                id={`${id}-pw2`}
                name="password2"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
          </div>
        )}
        <p className="error-text" id={`${id}-err`} role="alert" hidden={!error}>
          {error}
        </p>
        <div className="otp-actions">
          <button className="btn btn-primary" type="submit" disabled={!sent || spent} aria-busy={busy || undefined}>
            {submitLabel}
          </button>
          <button
            type="button"
            className="btn btn-link btn-sm"
            disabled={!sent || (wait > 0 && !spent)}
            onClick={resend}
          >
            {spent ? 'Send a new code' : sent && wait > 0 ? `Resend code in ${wait}s` : 'Resend code'}
          </button>
          {onChangeAddress && (
            <button type="button" className="btn btn-link btn-sm" onClick={onChangeAddress}>
              {via.change}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
