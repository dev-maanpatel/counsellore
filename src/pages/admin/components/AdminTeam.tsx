import { Avatar } from '@/components/experts/Avatar';
import { TextField } from '@/components/forms/Field';
import { Form } from '@/components/forms/Form';
import { useForm } from '@/hooks/useForm';
import { useSettings } from '@/hooks/useSettings';
import { email, required } from '@/lib/validation';
import { useConfirm } from '@/providers/confirm';
import { useToast } from '@/providers/toast';
import { logAction } from '@/services/audit';
import { saveSettings } from '@/services/settings';
import { useAdmin } from '../AdminLayout';

export function AdminTeam() {
  const me = useAdmin();
  const { admins } = useSettings();
  const confirm = useConfirm();
  const toast = useToast();
  const form = useForm({
    id: 'team',
    initial: { name: '', email: '' },
    rules: {
      name: [required('Enter their name')],
      email: [required('Enter their email'), email()],
    },
    onSubmit: (v) => {
      const address = v.email.toLowerCase();
      if (admins.some((a) => a.email === address)) {
        toast('That email is already an admin', 'error');
        return;
      }
      saveSettings({ admins: [...admins, { email: address, name: v.name }] });
      logAction('Added admin', address);
      form.reset();
      toast(`${v.name} can now sign in`);
    },
  });
  const remove = (address: string) =>
    confirm({
      title: `Remove ${address}?`,
      message: 'They can no longer sign in to the admin portal.',
      yes: 'Remove admin',
      danger: true,
      onYes: () => {
        saveSettings({ admins: admins.filter((a) => a.email !== address) });
        logAction('Removed admin', address);
      },
    });
  return (
    <div className="panel" style={{ marginTop: 28 }}>
      <h3>Admin team</h3>
      <p className="muted">People who can sign in to this portal.</p>
      <ul className="mini">
        {admins.map((a) => (
          <li key={a.email}>
            <Avatar person={a} />
            <div className="grow">
              <b>
                {a.name}
                {a.email === me.email && ' (you)'}
              </b>
              <span>{a.email}</span>
            </div>
            {a.email !== me.email && (
              <button type="button" className="btn btn-link btn-sm" onClick={() => remove(a.email)}>
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
      <Form form={form} style={{ marginTop: 16 }}>
        <div className="form-grid">
          <TextField form={form} name="name" label="Name" />
          <TextField form={form} name="email" label="Email" type="email" />
          <div className="full">
            <button type="submit" className="btn btn-ghost">
              Add admin
            </button>
          </div>
        </div>
      </Form>
    </div>
  );
}
