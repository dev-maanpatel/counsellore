import { SelectField, TextAreaField, TextField } from '@/components/forms/Field';
import { Form, SubmitButton } from '@/components/forms/Form';
import { Switch } from '@/components/ui/Switch';
import { useForm } from '@/hooks/useForm';
import { formatMoney } from '@/lib/format';
import { email, gstin, required } from '@/lib/validation';
import { useToast } from '@/providers/toast';
import { logAction } from '@/services/audit';
import { getSettings, saveSettings } from '@/services/settings';
import type { Settings } from '@/types';

type Editable = Omit<Settings, 'admins'>;

function initialValues() {
  const { company, fee, callMinutes, bookingsOpen, announcement, waNumber, waDisplay, supportEmail, supportPhone } =
    getSettings();
  return {
    fee: String(fee),
    callMinutes: String(callMinutes),
    bookingsOpen,
    announcement,
    waNumber,
    waDisplay,
    supportEmail,
    supportPhone,
    companyName: company.name,
    companyGstin: company.gstin,
    companyAddress: company.address,
    companyHsn: company.hsn,
  };
}

/** What changed, for the activity log. */
function describeChanges(before: Settings, after: Editable): string {
  const contact = ['waNumber', 'waDisplay', 'supportEmail', 'supportPhone'] as const;
  return (
    [
      before.fee !== after.fee && `fee ${formatMoney(before.fee)} to ${formatMoney(after.fee)}`,
      before.bookingsOpen !== after.bookingsOpen && (after.bookingsOpen ? 'bookings opened' : 'bookings paused'),
      before.announcement !== after.announcement && (after.announcement ? 'announcement set' : 'announcement removed'),
      contact.some((k) => before[k] !== after[k]) && 'contact details',
      JSON.stringify(before.company) !== JSON.stringify(after.company) && 'invoice details',
      before.callMinutes !== after.callMinutes && `call length ${after.callMinutes} min`,
    ]
      .filter(Boolean)
      .join(', ') || 'no changes'
  );
}

export function SettingsForm() {
  const toast = useToast();
  const form = useForm({
    id: 'settings',
    initial: initialValues(),
    rules: {
      fee: [
        required('Enter the fee'),
        (v) => (Number(v) >= 1 && Number(v) <= 100_000 ? '' : 'Enter a fee between ₹1 and ₹1,00,000'),
      ],
      waNumber: [
        required('Enter the WhatsApp number'),
        (v) =>
          /^\d{11,15}$/.test(v.replace(/\D/g, ''))
            ? ''
            : 'Enter the WhatsApp number with its country code, for example 916354829011',
      ],
      waDisplay: [required('Enter how the number is shown')],
      supportEmail: [required('Enter the support email'), email()],
      supportPhone: [required('Enter the support phone')],
      companyGstin: [gstin()],
    },
    onSubmit: (v) => {
      const next: Editable = {
        fee: Math.round(Number(v.fee)),
        callMinutes: Number(v.callMinutes),
        bookingsOpen: v.bookingsOpen,
        announcement: v.announcement,
        waNumber: v.waNumber.replace(/\D/g, ''),
        waDisplay: v.waDisplay,
        supportEmail: v.supportEmail.toLowerCase(),
        supportPhone: v.supportPhone,
        company: {
          name: v.companyName,
          address: v.companyAddress,
          gstin: v.companyGstin.toUpperCase(),
          hsn: v.companyHsn,
        },
      };
      const before = getSettings();
      saveSettings(next);
      logAction('Changed settings', describeChanges(before, { ...next, company: getSettings().company }));
      /* Shows the registered details again where an invoice field was left empty. */
      form.reset(initialValues());
      toast('Settings saved');
    },
  });

  return (
    <Form form={form}>
      <div className="panel">
        <h3>Consultations</h3>
        <p className="muted">The fee is charged when a client books and is shown everywhere on the site.</p>
        <div className="form-grid">
          <TextField
            form={form}
            name="fee"
            label="Fee per call, including GST (₹)"
            type="number"
            min={1}
            max={100000}
            inputMode="numeric"
          />
          <SelectField
            form={form}
            name="callMinutes"
            label="Call length"
            options={['15', '20', '30', '45', '60'].map((m) => ({ value: m, label: `Up to ${m} minutes` }))}
          />
        </div>
        <div className="set-row">
          <div>
            <b>Take new bookings</b>
            <span>Turn off to pause all bookings, for example during a holiday. Existing calls are not affected.</span>
          </div>
          <Switch
            aria-label="Take new bookings"
            checked={form.values.bookingsOpen}
            onChange={(on) => form.set('bookingsOpen', on)}
          />
        </div>
      </div>

      <div className="panel">
        <h3>Announcement</h3>
        <p className="muted">A short line shown at the top of every page. Leave empty to hide it.</p>
        <TextField
          form={form}
          name="announcement"
          label="Announcement text"
          maxLength={140}
          placeholder="For example: Bookings are closed on 26 January for Republic Day."
        />
      </div>

      <div className="panel">
        <h3>Contact details</h3>
        <p className="muted">Used in the header, footer, WhatsApp buttons and emails.</p>
        <div className="form-grid">
          <TextField
            form={form}
            name="waNumber"
            label="WhatsApp number, with country code"
            inputMode="numeric"
            hint="Digits only, for example 916354829011."
          />
          <TextField form={form} name="waDisplay" label="WhatsApp number as shown" />
          <TextField form={form} name="supportEmail" label="Support email" type="email" />
          <TextField form={form} name="supportPhone" label="Support phone" />
        </div>
      </div>

      <div className="panel">
        <h3>Invoice details</h3>
        <p className="muted">Printed on every tax invoice. Invoices are issued to the individual client, by name.</p>
        <div className="form-grid">
          <TextField
            form={form}
            name="companyName"
            label="Name on invoices"
            placeholder="Counsellore LLP"
            hint="The legal name on the GST registration."
          />
          <TextField form={form} name="companyGstin" label="GSTIN" maxLength={15} />
          <TextAreaField form={form} name="companyAddress" label="Registered address" rows={2} wrapper="f full" />
          <TextField
            form={form}
            name="companyHsn"
            label="HSN code"
            maxLength={8}
            inputMode="numeric"
            hint="998311: management consultancy services."
          />
        </div>
      </div>

      <div className="save-bar">
        <SubmitButton busy={form.busy} className="btn btn-primary btn-lg">
          Save settings
        </SubmitButton>
      </div>
    </Form>
  );
}
