import type { SubAreas } from '@/types';

/** Specialisations with the areas handled under each. */
export function SubAreaList({ heads, subs }: { heads: string[]; subs: SubAreas }) {
  if (!heads.length) return <span className="muted">None chosen</span>;
  return heads.map((head) => (
    <div key={head} style={{ marginBottom: 8 }}>
      <span className="tag tag--teal">{head}</span>
      {!!subs[head]?.length && (
        <div style={{ marginTop: 4, fontSize: 13, color: 'var(--muted)' }}>{subs[head].join(' · ')}</div>
      )}
    </div>
  ));
}
