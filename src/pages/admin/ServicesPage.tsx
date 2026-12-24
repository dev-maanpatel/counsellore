import { useState } from 'react';
import { CheckField, TextAreaField, TextField } from '@/components/forms/Field';
import { Form } from '@/components/forms/Form';
import { Dialog, DialogBody, DialogFoot } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Switch } from '@/components/ui/Switch';
import { SERVICE_CATEGORIES } from '@/data/services';
import { useForm } from '@/hooks/useForm';
import { useStored } from '@/hooks/useStore';
import { matches } from '@/lib/format';
import { required } from '@/lib/validation';
import { useToast } from '@/providers/toast';
import { logAction } from '@/services/audit';
import { editService, getAllServices, getServiceEdits, resetService } from '@/services/catalogue';
import type { Service } from '@/types';
import { AdminPage } from './components/AdminPage';
import { SearchBox } from './components/filters';
import { Table } from './components/Table';

export function Component() {
  const all = useStored(getAllServices);
  const edits = getServiceEdits();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Service | null>(null);
  const found = all.filter((s) => matches(query, s.name, s.summary));

  const show = (service: Service, on: boolean) => {
    editService(service.id, { hidden: !on });
    logAction(on ? 'Showed service' : 'Hid service', service.name);
    toast(on ? 'Shown on the website' : 'Hidden from the website');
  };

  return (
    <AdminPage
      title="Services"
      sub="The done-for-you services listed on the Services page. Clients ask for a quote on WhatsApp."
      actions={
        <a className="btn btn-ghost" href="/services" target="_blank" rel="noopener">
          Open Services
        </a>
      }
    >
      <div className="toolbar">
        <SearchBox label="Search services" value={query} onChange={setQuery} />
        <span className="count">
          {all.filter((s) => !s.hidden).length} of {all.length} shown on the website
        </span>
      </div>
      {!found.length && <EmptyState title="No services match" text="Try a different search." />}
      {SERVICE_CATEGORIES.map((category) => {
        const rows = found.filter((s) => s.category === category.id);
        if (!rows.length) return null;
        return (
          <section className="svc-cat" key={category.id}>
            <h2>{category.label}</h2>
            <Table columns={['Service', 'Timeline', 'Shown']}>
              {rows.map((s) => (
                <tr key={s.id} className={s.hidden ? 'svc-row is-hidden' : 'svc-row'}>
                  <td data-label="Service">
                    <b>{s.name}</b> {s.popular && <span className="tag tag--gold">Popular</span>}{' '}
                    {edits[s.id] && <span className="tag">Edited</span>}
                    <span className="sub clip">{s.summary}</span>
                  </td>
                  <td data-label="Timeline">{s.timeline}</td>
                  <td data-label="Shown on the website">
                    <Switch
                      checked={!s.hidden}
                      aria-label={`Show ${s.name} on the website`}
                      onChange={(on) => show(s, on)}
                    />
                  </td>
                  <td className="acts">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(s)}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </Table>
          </section>
        );
      })}
      {editing && <ServiceEditor service={editing} edited={!!edits[editing.id]} onClose={() => setEditing(null)} />}
    </AdminPage>
  );
}

function ServiceEditor({ service, edited, onClose }: { service: Service; edited: boolean; onClose: () => void }) {
  const toast = useToast();
  const { id, name, summary, timeline, popular = false, hidden = false } = service;
  const form = useForm({
    id: 'service',
    initial: { name, summary, timeline, popular, hidden },
    rules: {
      name: [required('Give the service a name')],
      summary: [required('Describe the service')],
      timeline: [required('Add a timeline, for example 7–10 working days')],
    },
    onSubmit: (v) => {
      editService(id, v);
      logAction('Edited service', v.name);
      toast('Service saved');
      onClose();
    },
  });
  const restore = () => {
    resetService(id);
    logAction('Restored service', name);
    toast('Original restored');
    onClose();
  };
  return (
    <Dialog
      title="Edit service"
      sub={SERVICE_CATEGORIES.find((c) => c.id === service.category)?.label}
      onClose={onClose}
    >
      <DialogBody>
        <Form form={form}>
          <TextField form={form} name="name" label="Name" maxLength={80} />
          <TextAreaField form={form} name="summary" label="Description" rows={3} maxLength={240} />
          <TextField form={form} name="timeline" label="Timeline" maxLength={60} />
          <CheckField form={form} name="popular" style={{ marginBottom: 10 }}>
            Mark as popular
          </CheckField>
          <br />
          <CheckField form={form} name="hidden">
            Hide from the website
          </CheckField>
        </Form>
      </DialogBody>
      <DialogFoot>
        {edited ? (
          <button type="button" className="btn btn-link" onClick={restore}>
            Restore the original
          </button>
        ) : (
          <span />
        )}
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={() => void form.submit()}>
            Save
          </button>
        </div>
      </DialogFoot>
    </Dialog>
  );
}
