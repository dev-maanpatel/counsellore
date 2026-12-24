import type { ComponentProps } from 'react';

export function Switch({
  onChange,
  ...rest
}: Omit<ComponentProps<'input'>, 'onChange' | 'type'> & { onChange: (on: boolean) => void }) {
  return (
    <span className="switch">
      <input type="checkbox" onChange={(e) => onChange(e.target.checked)} {...rest} />
      <span />
    </span>
  );
}
