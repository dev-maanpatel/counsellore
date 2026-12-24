import { useState } from 'react';
import { Link } from 'react-router';
import { CheckField, SelectField, TextAreaField, TextField } from '@/components/forms/Field';
import { Form, SubmitButton } from '@/components/forms/Form';
import { Icon } from '@/components/ui/Icon';
import { useForm } from '@/hooks/useForm';
import { firstName, normalisePhone } from '@/lib/format';
import { checked, email, minLength, phone, required } from '@/lib/validation';
import { sendMessage } from '@/services/inbox';
import { getSession } from '@/services/session';

const WHO = [
  ['Client', 'A client'],
  ['Professional', 'A professional'],
  ['Other', 'Something else'],
] as const;
const TOPICS = [
  'A booking or consultation',
  'A quote for a service (registration, filing)',
  'Payment or refund',
  'My account',
  'Joining as a professional',
  'Partnerships or media',
  'Something else',
];

/** Messages go to the admin portal's inbox. */
export function ContactForm() {
  const session = getSession();
  const [sent, setSent] = useState('');
  const form = useForm({
    id: 'contact',
    initial: {
      who: 'Client',
      name: session?.name ?? '',
      phone: session?.phone ?? '',
      email: session?.email ?? '',
      topic: TOPICS[0] ?? '',
      message: '',
      consent: false,
    },
    rules: {
      name: [required('Enter your name')],
      phone: [phone()],
      email: [required('Enter your email so we can reply'), email()],
      message: [required('Write your message'), minLength(10, 'Add a little more detail so we can help')],
      consent: [checked('Agree so we can use these details to reply')],
    },
    onSubmit: (v) => {
      const ref = sendMessage({
        who: v.who,
        name: v.name,
        email: v.email.toLowerCase(),
        phone: v.phone && normalisePhone(v.phone),
        topic: v.topic,
        message: v.message,
      });
      setSent(
        `Thanks, ${firstName(v.name)}. Your reference is ${ref}. We will reply to ${v.email}, usually within 24 hours.`,
      );
    },
  });

  return (
    <div className={sent ? 'form rv done' : 'form rv'} id="form">
      <h2>Send us a message</h2>
      <p>Tell us what you need and we'll get back to you.</p>
      <Form form={form}>
        <div className="f">
          <label id="contact-who">I am</label>
          <div className="seg" role="radiogroup" aria-labelledby="contact-who">
            {WHO.map(([value, label]) => (
              <label key={value}>
                <input
                  type="radio"
                  name="who"
                  value={value}
                  checked={form.values.who === value}
                  onChange={() => form.set('who', value)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="two">
          <TextField form={form} name="name" label="Full name" autoComplete="name" placeholder="Your name" />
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
        <TextField
          form={form}
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
        />
        <SelectField form={form} name="topic" label="What's it about?" options={TOPICS} />
        <TextAreaField form={form} name="message" label="Message" placeholder="How can we help?" />
        <CheckField form={form} name="consent" style={{ marginBottom: 22 }}>
          I agree to Counsellore using these details to reply to me, as described in the{' '}
          <Link to="/privacy" style={{ textDecoration: 'underline' }}>
            privacy policy
          </Link>
          .
        </CheckField>
        <SubmitButton busy={form.busy} className="btn btn-primary btn-lg btn-block">
          Send message
        </SubmitButton>
      </Form>
      <div className="sent" role="status">
        <div className="ok">
          <Icon name="check" strokeWidth={2.5} width={28} height={28} />
        </div>
        <h3>Message sent</h3>
        <p className="muted">{sent}</p>
      </div>
    </div>
  );
}
