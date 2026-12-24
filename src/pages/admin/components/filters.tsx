import { useId } from 'react';
import type { Option } from '@/components/forms/Field';
import { Icon } from '@/components/ui/Icon';

interface ControlProps {
  /** Read by screen readers, and the placeholder of the search box. */
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function SearchBox({ label, value, onChange }: ControlProps) {
  const id = useId();
  return (
    <div className="search">
      <Icon name="search" strokeWidth={2} />
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <input
        className="input"
        type="search"
        id={id}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export function FilterSelect({ label, value, onChange, options }: ControlProps & { options: Option[] }) {
  return (
    <select className="input" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => {
        const { value: v, label: text } = typeof o === 'string' ? { value: o, label: o } : o;
        return (
          <option key={v} value={v}>
            {text}
          </option>
        );
      })}
    </select>
  );
}

interface TabsProps<T extends string> {
  label: string;
  active: T;
  tabs: { id: T; label: string; count: string | number }[];
  onSelect: (id: T) => void;
}
export function Tabs<T extends string>({ label, active, tabs, onSelect }: TabsProps<T>) {
  return (
    <div className="tabs-row" role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={active === t.id} onClick={() => onSelect(t.id)}>
          {t.label}
          <span className="n">{t.count}</span>
        </button>
      ))}
    </div>
  );
}
