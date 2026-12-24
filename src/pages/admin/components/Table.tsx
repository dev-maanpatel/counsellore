import type { ReactNode } from 'react';

interface TableProps {
  /** Column headings. Those in `numeric` are right-aligned. */
  columns: string[];
  numeric?: string[];
  /** Adds an unlabelled last column for buttons. */
  actions?: boolean;
  children: ReactNode;
}

export function Table({ columns, numeric = [], actions = true, children }: TableProps) {
  return (
    <div className="tbl-wrap">
      <table className="tbl tbl--stack">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c} scope="col" className={numeric.includes(c) ? 'num' : undefined}>
                {c}
              </th>
            ))}
            {actions && (
              <th scope="col">
                <span className="sr-only">Actions</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

/** Opens its record when clicked anywhere, except on a link. A button inside needs no handler of its own. */
export function ClickableRow({ onOpen, children }: { onOpen: () => void; children: ReactNode }) {
  return (
    <tr
      className="clickable"
      onClick={(e) => {
        if (!(e.target as Element).closest('a')) onOpen();
      }}
    >
      {children}
    </tr>
  );
}

/** Label and value pairs. Entries that are false are left out. */
export function Details({ items }: { items: ([string, ReactNode] | false | undefined | '')[] }) {
  return (
    <dl className="kv">
      {items.map((item) => item && [<dt key={`${item[0]}-t`}>{item[0]}</dt>, <dd key={item[0]}>{item[1]}</dd>])}
    </dl>
  );
}
