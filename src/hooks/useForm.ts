import { useRef, useState, type SyntheticEvent } from 'react';
import type { Rule } from '@/lib/validation';

type Values = Record<string, string | boolean>;
type Rules<V> = { [K in keyof V]?: Rule<V[K]>[] };
type Errors<V> = Partial<Record<keyof V, string>>;

interface Options<V> {
  /** Prefix for field ids, unique on the page. */
  id: string;
  initial: V;
  rules?: Rules<V>;
  onSubmit: (values: V) => void | Promise<void>;
}

/** Controlled form with inline errors and an error summary. Pair with <Form> and the *Field components. */
export function useForm<V extends Values>({ id, initial, rules = {}, onSubmit }: Options<V>) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Errors<V>>({});
  /** Problems found on the last submit. Stays put while they are being fixed, so the page does not jump. */
  const [summary, setSummary] = useState<[keyof V & string, string][]>([]);
  const [busy, setBusy] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);

  const problem = (name: keyof V, all: V): string => {
    for (const rule of rules[name] ?? []) {
      const message = rule(all[name], all);
      if (message) return message;
    }
    return '';
  };

  const set = <K extends keyof V>(name: K, value: V[K]) => {
    const next = { ...values, [name]: value };
    setValues((v) => ({ ...v, [name]: value }));
    /* An error already on show goes away as soon as it is fixed. */
    if (errors[name]) setErrors((e) => ({ ...e, [name]: problem(name, next) }));
  };

  const validate = (name: keyof V) => setErrors((e) => ({ ...e, [name]: problem(name, values) }));

  /** Check these fields, show any problems, and say whether all are fine. For forms split into steps. */
  const check = (names = Object.keys(values) as (keyof V)[]): boolean => {
    const found: Errors<V> = {};
    names.forEach((name) => {
      const message = problem(name, values);
      if (message) found[name] = message;
    });
    const valid = Object.keys(found).length === 0;
    setErrors(found);
    setSummary(Object.entries(found) as [keyof V & string, string][]);
    if (!valid) requestAnimationFrame(() => summaryRef.current?.focus());
    return valid;
  };

  const submit = async (e?: SyntheticEvent) => {
    e?.preventDefault();
    if (busy || !check()) return;
    const trimmed = Object.fromEntries(
      Object.entries(values).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]),
    ) as V;
    setBusy(true);
    try {
      await onSubmit(trimmed);
    } finally {
      setBusy(false);
    }
  };

  const reset = (next: V = initial) => {
    setValues(next);
    setErrors({});
    setSummary([]);
  };

  return {
    values,
    errors,
    busy,
    summary,
    summaryRef,
    set,
    /** Check a field when the visitor leaves it, once they have typed something. */
    blur: (name: keyof V) => {
      if (values[name] || errors[name]) validate(name);
    },
    check,
    submit,
    reset,
    fieldId: (name: keyof V) => `${id}-${String(name)}`,
  };
}

export type FormApi<V extends Values> = ReturnType<typeof useForm<V>>;
/** Names of the fields holding text, or tick boxes. */
export type KeysOf<V, T> = { [K in keyof V]: V[K] extends T ? K : never }[keyof V];
