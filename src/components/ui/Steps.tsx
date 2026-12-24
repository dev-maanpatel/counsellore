interface Props {
  /** [title, text] pairs. */
  steps: readonly (readonly [string, string])[];
  light?: boolean;
}

/** Numbered steps that light up as they scroll into view. */
export function Steps({ steps, light }: Props) {
  return (
    <div className={light ? 'steps light' : 'steps'}>
      {steps.map(([title, text], i) => (
        <div className="step rv" key={title}>
          <span className="n">0{i + 1}</span>
          <h3>{title}</h3>
          <p>{text}</p>
        </div>
      ))}
    </div>
  );
}
