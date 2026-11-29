// The two steps of a question with code lines (design 2026-11-29): step 1 sits above the code so
// the player knows to click a line before reading it; step 2 is the legend of the choices.

export function StepBadge({ n }: { n: number }) {
  return (
    <span className="k" aria-hidden="true">
      {n}
    </span>
  );
}

export function LineStep({ line }: { line: number | null }) {
  return (
    <p className={`step${line === null ? "" : " done"}`}>
      <StepBadge n={1} />
      {line === null ? "Click the line that looks wrong." : `Line ${line} picked. Now say what is wrong.`}
    </p>
  );
}

/** Next to Check while the line is missing. */
export function MissingLine() {
  return <span className="hint missing">Click a line first</span>;
}
