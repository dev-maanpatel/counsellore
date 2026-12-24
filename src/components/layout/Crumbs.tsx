import { Fragment } from 'react';
import { Link } from 'react-router';

interface Props {
  /** [path, label] pairs before the current page. */
  trail: [string, string][];
  current: string;
}

export function Crumbs({ trail, current }: Props) {
  return (
    <div className="crumbs">
      {trail.map(([to, label]) => (
        <Fragment key={to}>
          <Link to={to}>{label}</Link>
          <span>/</span>
        </Fragment>
      ))}
      {current}
    </div>
  );
}
