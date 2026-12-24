import { useId } from 'react';
import { SPECIALISATIONS } from '@/data/specialisations';
import type { Role, SubAreas } from '@/types';

export interface SpecialisationChoice {
  heads: string[];
  subs: SubAreas;
}

/** Head that still needs at least one area, if any. */
const incompleteHead = ({ heads, subs }: SpecialisationChoice) => heads.find((h) => !subs[h]?.length);

export function specialisationProblem(choice: SpecialisationChoice): string {
  if (!choice.heads.length) return 'Choose at least one specialisation';
  const missing = incompleteHead(choice);
  return missing ? `Choose what you handle under ${missing}` : '';
}

interface Props {
  role: Role;
  value: SpecialisationChoice;
  onChange: (value: SpecialisationChoice) => void;
  /** Point out the head that still needs an area. */
  showProblem?: boolean;
}

/** Main heads, each opening the areas under it. */
export function SpecialisationPicker({ role, value, onChange, showProblem }: Props) {
  const id = useId();
  const list = SPECIALISATIONS[role];
  const missing = showProblem ? incompleteHead(value) : undefined;

  const setAreas = (head: string, areas: string[]) => onChange({ ...value, subs: { ...value.subs, [head]: areas } });
  const toggleHead = (head: string, on: boolean) => {
    const heads = list.map((s) => s.name).filter((n) => (n === head ? on : value.heads.includes(n)));
    const subs = { ...value.subs };
    if (!on) delete subs[head];
    onChange({ heads, subs });
  };

  return (
    <div className="sp">
      {list.map(({ name, areas }, i) => {
        const on = value.heads.includes(name);
        const chosen = value.subs[name] ?? [];
        const count = !on
          ? `${areas.length} areas`
          : chosen.length
            ? `${chosen.length} of ${areas.length}`
            : 'Choose what you handle';
        const all = chosen.length === areas.length;
        return (
          <div
            key={name}
            className={['sp-group', on && 'on', missing === name && 'sp-missing'].filter(Boolean).join(' ')}
          >
            <label className="sp-major">
              <input
                type="checkbox"
                checked={on}
                aria-controls={`${id}-${i}`}
                aria-expanded={on}
                onChange={(e) => toggleHead(name, e.target.checked)}
              />
              <span className="sp-box" aria-hidden="true" />
              <span className="sp-name">{name}</span>
              <span className="sp-count">{count}</span>
            </label>
            <div className="sp-minors" id={`${id}-${i}`} hidden={!on}>
              <div className="sp-chips" role="group" aria-label={`${name}: what you handle`}>
                {areas.map((area) => (
                  <label key={area}>
                    <input
                      type="checkbox"
                      checked={chosen.includes(area)}
                      onChange={(e) =>
                        setAreas(
                          name,
                          areas.filter((a) => (a === area ? e.target.checked : chosen.includes(a))),
                        )
                      }
                    />
                    <span>{area}</span>
                  </label>
                ))}
              </div>
              <button type="button" className="sp-all" onClick={() => setAreas(name, all ? [] : areas)}>
                {all ? 'Clear all' : 'Select all'}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
