import type { ComponentProps, ReactNode } from 'react';
import type { FormApi } from '@/hooks/useForm';

type Values = Record<string, string | boolean>;

interface Props<V extends Values> extends Omit<ComponentProps<'form'>, 'children'> {
  form: FormApi<V>;
  children: ReactNode;
}

/** Shows a summary of problems above the fields. Submits the form unless given its own onSubmit. */
export function Form<V extends Values>({ form, children, ...rest }: Props<V>) {
  const { summary, summaryRef, submit, fieldId } = form;
  return (
    <form method="post" noValidate onSubmit={submit} {...rest}>
      {summary.length > 0 && (
        <div className="error-summary" tabIndex={-1} role="alert" ref={summaryRef}>
          <h2>Check these and try again</h2>
          <ul>
            {summary.map(([name, message]) => (
              <li key={name}>
                <a
                  href={`#${fieldId(name)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(fieldId(name))?.focus();
                  }}
                >
                  {message}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      {children}
    </form>
  );
}

interface SubmitProps extends ComponentProps<'button'> {
  busy: boolean;
}
export function SubmitButton({ busy, className = 'btn btn-primary', ...rest }: SubmitProps) {
  return <button type="submit" className={className} aria-busy={busy || undefined} {...rest} />;
}
