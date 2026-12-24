import { useState, type ComponentProps } from 'react';
import { TextField } from '@/components/forms/Field';

type Values = Record<string, string | boolean>;

/** Password input with a Show / Hide button. */
export function PasswordField<V extends Values>(props: ComponentProps<typeof TextField<V>>) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField {...props} type={visible ? 'text' : 'password'}>
      <button type="button" aria-pressed={visible} onClick={() => setVisible(!visible)}>
        {visible ? 'Hide' : 'Show'}
      </button>
    </TextField>
  );
}
