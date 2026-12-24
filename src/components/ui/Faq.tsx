import type { ReactNode } from 'react';

interface Props {
  question: ReactNode;
  children: ReactNode;
  open?: boolean;
}

export function Faq({ question, children, open }: Props) {
  return (
    <details className="q" open={open}>
      <summary>
        {question} <span className="pm">+</span>
      </summary>
      <p>{children}</p>
    </details>
  );
}
