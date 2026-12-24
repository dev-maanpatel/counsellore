import { useState, type ReactNode } from 'react';
import { Form } from '@/components/forms/Form';
import { TextAreaField } from '@/components/forms/Field';
import { Dialog, DialogBody, DialogFoot } from '@/components/ui/Dialog';
import { useForm } from '@/hooks/useForm';
import { required } from '@/lib/validation';
import { ConfirmContext, type ConfirmOptions } from './confirm';

function ConfirmDialog({ options, onDone }: { options: ConfirmOptions; onDone: () => void }) {
  const { title, message, yes, no = 'Go back', danger, reason, reasonHint, onYes, onNo } = options;
  const onClose = () => {
    onDone();
    onNo?.();
  };
  const accept = (text: string) => {
    onDone();
    onYes(text);
  };
  const form = useForm({
    id: 'confirm',
    initial: { reason: '' },
    rules: { reason: [required('Add a reason')] },
    onSubmit: (v) => accept(v.reason),
  });

  return (
    <Dialog title={title} onClose={onClose}>
      <DialogBody>
        <p>{message}</p>
        {reason && (
          <Form form={form} id="confirm-form" style={{ marginTop: 16 }}>
            <TextAreaField form={form} name="reason" label={reason} hint={reasonHint} rows={3} autoFocus />
          </Form>
        )}
      </DialogBody>
      <DialogFoot>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          {no}
        </button>
        <button
          type="button"
          className={danger ? 'btn btn-danger' : 'btn btn-primary'}
          autoFocus={!reason}
          onClick={() => (reason ? void form.submit() : accept(''))}
        >
          {yes}
        </button>
      </DialogFoot>
    </Dialog>
  );
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  return (
    <ConfirmContext value={setOptions}>
      {children}
      {options && <ConfirmDialog options={options} onDone={() => setOptions(null)} />}
    </ConfirmContext>
  );
}
