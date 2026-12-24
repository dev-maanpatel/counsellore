import type { CSSProperties, ReactNode } from 'react';

interface Props {
  title: string;
  style?: CSSProperties;
  text: ReactNode;
  /** A button or link. */
  children?: ReactNode;
}

export function EmptyState({ title, text, style, children }: Props) {
  return (
    <div className="empty-state" style={style}>
      <h3>{title}</h3>
      <p>{text}</p>
      {children}
    </div>
  );
}
