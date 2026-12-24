import type { ReactNode } from 'react';
import { usePageMeta } from '@/hooks/usePage';

interface Props {
  title: string;
  sub?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

export function AdminPage({ title, sub, actions, children }: Props) {
  usePageMeta({ title: `${title} | Counsellore admin`, noindex: true });
  return (
    <section className="view on">
      <div className="page-head">
        <div>
          <h1>{title}</h1>
          {sub && <p>{sub}</p>}
        </div>
        {actions && <div className="actions">{actions}</div>}
      </div>
      {children}
    </section>
  );
}
