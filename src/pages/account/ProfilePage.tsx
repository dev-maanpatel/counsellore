import { useState } from 'react';
import { useNavigate } from 'react-router';
import { TextField } from '@/components/forms/Field';
import { Form, SubmitButton } from '@/components/forms/Form';
import { OtpForm } from '@/components/forms/OtpForm';
import { PageHead } from '@/components/layout/AppShell';
import { Dialog, DialogBody } from '@/components/ui/Dialog';
import { Switch } from '@/components/ui/Switch';
import { useForm } from '@/hooks/useForm';
import { usePageMeta } from '@/hooks/usePage';
import { useSettings } from '@/hooks/useSettings';
import { useStored } from '@/hooks/useStore';
import { downloadFile } from '@/lib/files';
import { normalisePhone } from '@/lib/format';
import { phone, required } from '@/lib/validation';
import { useConfirm } from '@/providers/confirm';
import { useToast } from '@/providers/toast';
import { deleteAccount, getPrefs, saveAccount, savePrefs } from '@/services/accounts';
import { bookingsForEmail } from '@/services/bookings';
import { signOut, updateSession } from '@/services/session';
import type { NotificationPrefs } from '@/types';
import { useSession } from './AccountLayout';

const PANEL = { maxWidth: 760 };

export function Component() {
  usePageMeta({ title: 'Profile and settings | Counsellore', noindex: true });
  return (
    <section className="view on profile-panels">
      <PageHead title="Profile &amp; settings" sub="Your expert uses these details to reach you for your call." />
      <DetailsPanel />
      <NotificationsPanel />
      <DataPanel />
    </section>
  );
}

function DetailsPanel() {
  const session = useSession();
  const { supportEmail } = useSettings();
  const toast = useToast();
  /** Details waiting for the new number to be verified. */
  const [pending, setPending] = useState<{ name: string; phone: string } | null>(null);

  const save = (details: { name: string; phone: string }) => {
    updateSession(details);
    saveAccount(session.email, { ...details, verified: true });
    form.reset(details);
    setPending(null);
    toast('Changes saved');
  };
  const form = useForm({
    id: 'profile',
    initial: { name: session.name, phone: session.phone },
    rules: {
      name: [required('Enter your full name')],
      phone: [required('Enter your mobile number'), phone()],
    },
    onSubmit: (v) => {
      const details = { name: v.name, phone: normalisePhone(v.phone) };
      /* A new number is saved only once a code sent to it is entered. */
      if (details.phone === normalisePhone(session.phone)) save(details);
      else setPending(details);
    },
  });

  return (
    <div className="panel" style={PANEL}>
      <h3>Your details</h3>
      <p className="muted">Shared with your expert only after you book.</p>
      <Form form={form}>
        <div className="grid2">
          <TextField form={form} name="name" label="Full name" autoComplete="name" />
          <TextField
            form={form}
            name="phone"
            label="Phone (WhatsApp)"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            hint="Your expert calls this number."
          />
        </div>
        <div className="f">
          <label htmlFor="profile-email">Email</label>
          <input className="input" id="profile-email" type="email" value={session.email} readOnly disabled />
          <div className="hint">To change your email, contact {supportEmail}</div>
        </div>
        <SubmitButton busy={form.busy}>Save changes</SubmitButton>
      </Form>
      {pending && (
        <Dialog
          title="Verify your new number"
          sub="Your number is only changed once you enter the code."
          onClose={() => setPending(null)}
        >
          <DialogBody>
            <OtpForm id="phone-otp" to={pending.phone} submitLabel="Verify number" onVerified={() => save(pending)} />
          </DialogBody>
        </Dialog>
      )}
    </div>
  );
}

const PREFERENCES: { key: keyof NotificationPrefs; label: string; text: string }[] = [
  { key: 'remind', label: 'Call reminders on WhatsApp', text: 'An hour before every consultation' },
  { key: 'deadlines', label: 'Compliance deadline alerts', text: 'GST, TDS and ITR due dates' },
];

function NotificationsPanel() {
  const { email } = useSession();
  const toast = useToast();
  const prefs = useStored(() => getPrefs(email));
  return (
    <div className="panel" style={PANEL}>
      <h3>Notifications</h3>
      <p className="muted">Choose what we send you on WhatsApp and email.</p>
      {PREFERENCES.map(({ key, label, text }) => (
        <div className="pref" key={key}>
          <div>
            <label htmlFor={`pref-${key}`}>{label}</label>
            <span>{text}</span>
          </div>
          <Switch
            id={`pref-${key}`}
            checked={prefs[key]}
            onChange={(on) => {
              savePrefs(email, { ...prefs, [key]: on });
              toast(on ? 'Turned on' : 'Turned off');
            }}
          />
        </div>
      ))}
    </div>
  );
}

function DataPanel() {
  const session = useSession();
  const confirm = useConfirm();
  const navigate = useNavigate();

  const download = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      profile: session,
      notifications: getPrefs(session.email),
      consultations: bookingsForEmail(session.email),
    };
    downloadFile('counsellore-my-data.json', JSON.stringify(data, null, 2), 'application/json');
  };
  const askToDelete = () =>
    confirm({
      title: 'Delete your account?',
      message:
        'This deletes your sign-in, profile and preferences. Records of paid consultations and their invoices are kept, because tax law requires us to keep them. It cannot be undone. Download your data first if you want a copy.',
      yes: 'Delete my account',
      no: 'Keep my account',
      danger: true,
      onYes: () => {
        void Promise.resolve(navigate('/')).then(() => {
          deleteAccount(session.email);
          signOut();
        });
      },
    });

  return (
    <div className="panel" style={PANEL}>
      <h3>Your data</h3>
      <p className="muted">Under the DPDP Act you can get a copy of your data or ask us to delete it.</p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-ghost btn-sm" onClick={download}>
          Download my data
        </button>
        <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--red)' }} onClick={askToDelete}>
          Delete my account
        </button>
      </div>
    </div>
  );
}
