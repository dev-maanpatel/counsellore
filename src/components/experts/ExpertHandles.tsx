import { Fragment } from 'react';
import { allAreas } from '@/services/experts';
import type { SubAreas } from '@/types';

const shorten = (area: string) => area.replace(/\s*\(.*?\)\s*/g, '').replace(/ under Companies Act, 2013$/, '');

/** A quiet "Handles ..." line that opens to the full grouped list. Nothing when no areas are chosen. */
export function ExpertHandles({ subs }: { subs: SubAreas }) {
  const areas = allAreas(subs);
  if (!areas.length) return null;
  const more = areas.length - 2;
  return (
    <details className="handles">
      <summary>
        <span className="h-k">Handles</span> {areas.slice(0, 2).map(shorten).join(', ')}
        {more > 0 && <span className="h-more"> +{more} more</span>}
      </summary>
      <dl>
        {Object.entries(subs).map(([head, list]) => (
          <Fragment key={head}>
            <dt>{head}</dt>
            <dd>{list.join(' · ')}</dd>
          </Fragment>
        ))}
      </dl>
    </details>
  );
}
