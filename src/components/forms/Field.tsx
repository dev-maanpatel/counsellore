import type { ComponentProps, ReactNode } from 'react';
import type { FormApi, KeysOf } from '@/hooks/useForm';

type Values = Record<string, string | boolean>;

interface Common<V extends Values> {
  form: FormApi<V>;
  name: KeysOf<V, string> & string;
  label: ReactNode;
  hint?: ReactNode;
  /** Hide the label visually, keeping it for screen readers. */
  hideLabel?: boolean;
  /** Wrapper class. */
  wrapper?: string;
  /** Rendered beside the control, inside the same box (for example a Show button). */
  children?: ReactNode;
}
type Own = 'form' | 'name' | 'value' | 'onChange' | 'onBlur' | 'id' | 'children';

function useControl<V extends Values>(form: FormApi<V>, name: KeysOf<V, string> & string, hint: ReactNode) {
  const id = form.fieldId(name);
  const error = form.errors[name];
  return {
    id,
    error,
    control: {
      id,
      name,
      className: 'input',
      value: form.values[name] as string,
      onChange: (e: { target: { value: string } }) => form.set(name, e.target.value as V[typeof name]),
      onBlur: () => form.blur(name),
      'aria-invalid': !!error,
      'aria-describedby': [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined,
    },
  };
}

function Shell({
  id,
  label,
  hideLabel,
  hint,
  error,
  wrapper = 'f',
  children,
}: {
  id: string;
  label: ReactNode;
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: string;
  wrapper?: string;
  children: ReactNode;
}) {
  return (
    <div className={wrapper}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : undefined}>
        {label}
      </label>
      {children}
      {hint && (
        <div className="hint" id={`${id}-hint`}>
          {hint}
        </div>
      )}
      {error && (
        <p className="error-text" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField<V extends Values>({
  form,
  name,
  label,
  hint,
  hideLabel,
  wrapper,
  children,
  ...rest
}: Common<V> & Omit<ComponentProps<'input'>, Own>) {
  const { id, error, control } = useControl(form, name, hint);
  const input = <input {...control} {...rest} />;
  return (
    <Shell {...{ id, label, hideLabel, hint, error, wrapper }}>
      {children ? (
        <div className="pw">
          {input}
          {children}
        </div>
      ) : (
        input
      )}
    </Shell>
  );
}

export function TextAreaField<V extends Values>({
  form,
  name,
  label,
  hint,
  hideLabel,
  wrapper,
  className = 'input',
  ...rest
}: Omit<Common<V>, 'children'> & Omit<ComponentProps<'textarea'>, Own>) {
  const { id, error, control } = useControl(form, name, hint);
  return (
    <Shell {...{ id, label, hideLabel, hint, error, wrapper }}>
      <textarea {...control} className={className} {...rest} />
    </Shell>
  );
}

export type Option = string | { value: string; label: string };

export function SelectField<V extends Values>({
  form,
  name,
  label,
  hint,
  hideLabel,
  wrapper,
  options,
  ...rest
}: Omit<Common<V>, 'children'> & { options: Option[] } & Omit<ComponentProps<'select'>, Own>) {
  const { id, error, control } = useControl(form, name, hint);
  return (
    <Shell {...{ id, label, hideLabel, hint, error, wrapper }}>
      <select {...control} {...rest}>
        {options.map((o) => {
          const { value, label: text } = typeof o === 'string' ? { value: o, label: o } : o;
          return (
            <option key={value} value={value}>
              {text}
            </option>
          );
        })}
      </select>
    </Shell>
  );
}

interface CheckProps<V extends Values> extends Pick<ComponentProps<'label'>, 'style'> {
  form: FormApi<V>;
  name: KeysOf<V, boolean> & string;
  children: ReactNode;
}
export function CheckField<V extends Values>({ form, name, children, style }: CheckProps<V>) {
  const id = form.fieldId(name);
  const error = form.errors[name];
  return (
    <label className="check" style={style}>
      <input
        type="checkbox"
        id={id}
        name={name}
        checked={form.values[name] as boolean}
        onChange={(e) => form.set(name, e.target.checked as V[typeof name])}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
      />{' '}
      <span>{children}</span>
      {error && (
        <p className="error-text" id={`${id}-error`}>
          {error}
        </p>
      )}
    </label>
  );
}
