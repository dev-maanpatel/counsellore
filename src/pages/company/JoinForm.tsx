import { useRef, useState, type SyntheticEvent } from 'react';
import { Link } from 'react-router';
import {
  SpecialisationPicker,
  specialisationProblem,
  type SpecialisationChoice,
} from '@/components/experts/SpecialisationPicker';
import { CheckField, SelectField, TextAreaField, TextField } from '@/components/forms/Field';
import { Form } from '@/components/forms/Form';
import { PasswordField } from '@/components/forms/PasswordField';
import { Icon } from '@/components/ui/Icon';
import { PROFESSIONS, ROLES } from '@/data/professions';
import { useForm } from '@/hooks/useForm';
import { firstName, normalisePhone } from '@/lib/format';
import { checked, email, gstin, minLength, phone, required } from '@/lib/validation';
import { useToast } from '@/providers/toast';
import { submitApplication } from '@/services/applications';
import type { Role } from '@/types';
import { FileDrop } from './FileDrop';

const STEPS = ['About you', 'Expertise', 'Documents', 'Account'];
const DONE = STEPS.length;
const NO_SPECIALISATIONS: SpecialisationChoice = { heads: [], subs: {} };

const DOCUMENTS = [
  { type: 'Membership certificate', note: 'PDF or image · required', required: true },
  { type: 'PAN card', note: 'PDF or image · required', required: true },
  {
    type: 'Bank account proof',
    label: 'Bank account details',
    note: 'Cancelled cheque or bank letter · required',
    required: true,
  },
  { type: 'Certificate of practice', note: 'Optional' },
];

/** Four-step application. It is reviewed in the admin portal under Professionals. */
export function JoinForm() {
  const toast = useToast();
  const section = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const [role, setRole] = useState<Role>('ca');
  const [choice, setChoice] = useState(NO_SPECIALISATIONS);
  const [showProblem, setShowProblem] = useState(false);
  const [files, setFiles] = useState<Record<string, File>>({});
  const [missingFile, setMissingFile] = useState('');
  const [reference, setReference] = useState('');

  const form = useForm({
    id: 'join',
    initial: {
      name: '',
      membership: '',
      email: '',
      phone: '',
      dob: '',
      bio: '',
      years: '0–2',
      languages: '',
      gstRegistered: false,
      gstin: '',
      password: '',
      confirm: '',
      terms: false,
    },
    rules: {
      name: [required('Enter your full name')],
      membership: [required('Enter your membership number')],
      email: [required('Enter your email'), email()],
      phone: [required('Enter your phone number'), phone()],
      dob: [required('Enter your date of birth')],
      bio: [required('Write a short bio'), minLength(40, 'Write at least 40 characters about your work')],
      languages: [required('Enter the languages you take calls in')],
      gstin: [(v, all) => (all.gstRegistered && !v.trim() ? 'Enter your GSTIN' : ''), gstin()],
      password: [required('Choose a password'), minLength(8, 'Choose a password of at least 8 characters')],
      confirm: [(v, all) => (v === all.password ? '' : 'The two passwords do not match')],
      terms: [checked('Agree to the professional terms to continue')],
    },
    onSubmit: (v) => {
      const documents = Object.entries(files)
        .filter(([type]) => type !== 'GST certificate' || v.gstRegistered)
        .map(([type, file]) => ({ type, name: file.name, size: file.size }));
      setReference(
        submitApplication({
          profession: role,
          name: v.name,
          membership: v.membership,
          email: v.email.toLowerCase(),
          phone: normalisePhone(v.phone),
          dob: v.dob,
          bio: v.bio,
          years: v.years,
          languages: v.languages,
          specialisations: choice.heads,
          subs: choice.subs,
          gstin: v.gstRegistered ? v.gstin.toUpperCase() : '',
          documents,
        }),
      );
      goTo(DONE);
    },
  });

  const goTo = (next: number) => {
    setStep(next);
    section.current?.scrollIntoView({ behavior: 'smooth' });
  };

  /** Problems on the current step stop the applicant from moving on. */
  const stepIsValid = (): boolean => {
    if (step === 0) return form.check(['name', 'membership', 'email', 'phone', 'dob']);
    if (step === 1) {
      const problem = specialisationProblem(choice);
      setShowProblem(!!problem);
      if (problem) toast(problem, 'error');
      return !problem && form.check(['bio', 'languages']);
    }
    if (step === 2) {
      const missing = DOCUMENTS.find((d) => d.required && !files[d.type])?.type ?? '';
      setMissingFile(missing);
      if (missing) toast(`Upload your ${missing.toLowerCase()}`, 'error');
      return !missing && form.check(form.values.gstRegistered ? ['gstin'] : []);
    }
    return true;
  };

  const next = (e: SyntheticEvent) => {
    e.preventDefault();
    if (step === STEPS.length - 1) void form.submit();
    else if (stepIsValid()) goTo(step + 1);
  };
  const addFile = (type: string) => (file: File) => {
    setFiles((f) => ({ ...f, [type]: file }));
    if (missingFile === type) setMissingFile('');
  };

  return (
    <section className="s flush-top" id="apply" ref={section}>
      <div className="wrap">
        <div className="apply rv">
          <div className="rail">
            <h3>Apply to join</h3>
            <ol>
              {STEPS.map((name, i) => (
                <li key={name} className={i === step ? 'on' : i < step ? 'done' : undefined}>
                  {name}
                </li>
              ))}
            </ol>
            <p>
              Your documents are used only for verification and stored securely. See our{' '}
              <Link to="/privacy" style={{ textDecoration: 'underline' }}>
                privacy policy
              </Link>
              .
            </p>
          </div>
          <div className="pane">
            <Form form={form} onSubmit={next}>
              {step === 0 && (
                <div className="stepv on">
                  <h4>About you</h4>
                  <p>Tell us who you are and how you're registered.</p>
                  <div className="f">
                    <label id="join-prof">Profession</label>
                    <div className="prof" role="radiogroup" aria-labelledby="join-prof">
                      {ROLES.map((r) => (
                        <label key={r}>
                          <input
                            type="radio"
                            name="profession"
                            checked={role === r}
                            onChange={() => {
                              setRole(r);
                              setChoice(NO_SPECIALISATIONS);
                            }}
                          />
                          <span>
                            {PROFESSIONS[r].short}
                            <small>{r === 'lawyer' ? 'Advocate' : PROFESSIONS[r].label}</small>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="two">
                    <TextField
                      form={form}
                      name="name"
                      label={
                        <>
                          Full name <span className="opt">(as on membership)</span>
                        </>
                      }
                      autoComplete="name"
                    />
                    <TextField form={form} name="membership" label="Membership number" placeholder="e.g. 123456" />
                  </div>
                  <div className="two">
                    <TextField form={form} name="email" label="Email" type="email" autoComplete="email" />
                    <TextField
                      form={form}
                      name="phone"
                      label="Phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="+91"
                    />
                  </div>
                  <div style={{ maxWidth: '50%' }}>
                    <TextField form={form} name="dob" label="Date of birth" type="date" />
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="stepv on">
                  <h4>Your expertise</h4>
                  <p>Pick the areas you want clients to find you for, and what you handle in each.</p>
                  <fieldset className="f" style={{ border: 0, padding: 0, marginInline: 0 }}>
                    <legend style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>Specialisations</legend>
                    <p className="hint" style={{ marginBottom: 12 }}>
                      Choose your main areas, then tick what you handle under each. Clients find you by these.
                    </p>
                    <SpecialisationPicker role={role} value={choice} onChange={setChoice} showProblem={showProblem} />
                  </fieldset>
                  <TextAreaField
                    form={form}
                    name="bio"
                    label={
                      <>
                        Short bio <span className="opt">(shown on your profile)</span>
                      </>
                    }
                    rows={4}
                    placeholder="e.g. Practising CA for 8 years, focused on income tax for salaried people and freelancers, and GST for small businesses."
                  />
                  <div className="two">
                    <SelectField
                      form={form}
                      name="years"
                      label="Years in practice"
                      options={['0–2', '3–5', '6–10', '10+']}
                    />
                    <TextField
                      form={form}
                      name="languages"
                      label="Languages for calls"
                      placeholder="English, Hindi, Gujarati"
                    />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="stepv on">
                  <h4>Verification documents</h4>
                  <p>We use these only to verify your registration and set up payouts.</p>
                  {DOCUMENTS.map((d) => (
                    <FileDrop
                      key={d.type}
                      label={d.label ?? d.type}
                      note={d.note}
                      file={files[d.type]}
                      missing={missingFile === d.type}
                      onFile={addFile(d.type)}
                    />
                  ))}
                  <CheckField form={form} name="gstRegistered" style={{ marginTop: 6 }}>
                    I'm registered for GST
                  </CheckField>
                  {form.values.gstRegistered && (
                    <div style={{ marginTop: 14 }}>
                      <TextField form={form} name="gstin" label="GSTIN" maxLength={15} placeholder="22AAAAA0000A1Z5" />
                      <FileDrop
                        label="GST certificate"
                        note="PDF or image"
                        file={files['GST certificate']}
                        onFile={addFile('GST certificate')}
                      />
                    </div>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="stepv on">
                  <h4>Create your account</h4>
                  <p>You'll use this to sign in, manage your slots and see your bookings.</p>
                  <div className="two">
                    <PasswordField form={form} name="password" label="Password" autoComplete="new-password" />
                    <PasswordField form={form} name="confirm" label="Confirm password" autoComplete="new-password" />
                  </div>
                  <CheckField form={form} name="terms">
                    I agree to the{' '}
                    <Link to="/terms" target="_blank" style={{ textDecoration: 'underline' }}>
                      professional terms
                    </Link>{' '}
                    and confirm the details I've given are accurate.
                  </CheckField>
                </div>
              )}

              {step === DONE ? (
                <div className="stepv on">
                  <div className="done-v">
                    <div className="ok">
                      <Icon name="check" strokeWidth={2.5} width={30} height={30} />
                    </div>
                    <h4>Application received</h4>
                    <p className="muted" style={{ maxWidth: 460, margin: '8px auto 24px' }}>
                      Thank you, {firstName(form.values.name)}. Your reference is {reference}. We will verify your
                      registration and email {form.values.email} as soon as your profile is approved. Then you can open
                      your first slots.
                    </p>
                    <Link to="/" className="btn btn-primary">
                      Back to Counsellore
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="nav-btns">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ visibility: step > 0 ? 'visible' : 'hidden' }}
                    onClick={() => goTo(step - 1)}
                  >
                    ← Back
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {step === STEPS.length - 1 ? 'Submit application' : 'Continue →'}
                  </button>
                </div>
              )}
            </Form>
          </div>
        </div>
      </div>
    </section>
  );
}
