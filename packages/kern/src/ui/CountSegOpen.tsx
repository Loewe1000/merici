// Anzahl wählen als Segment („3 · 5 · 10“), optional mit einem weiteren Knopf ohne Zahl („bis ich sicher bin“, Runde mit offenem
// Ende). Gleiches Aussehen wie CountSeg der Apps (Klassen „seg kid-seg count“); ist `open` gewählt, steht keine Zahl auf „an“.
import "./goal.css";

export interface OpenCount {
  label: string;
  /** gewählt (dann ist keine Zahl gewählt) */
  on: boolean;
  onPick: () => void;
}

export function CountSegOpen({ counts, value, onChange, open, label = "Wie viele?" }: { counts: readonly number[]; value: number; onChange: (count: number) => void; open?: OpenCount; label?: string }) {
  return (
    <span className="seg kid-seg count" role="radiogroup" aria-label={label}>
      {counts.map((count) => {
        const on = value === count && !open?.on;
        return <button key={count} type="button" role="radio" aria-checked={on} className={on ? "on" : ""} onClick={() => onChange(count)}>{count}</button>;
      })}
      {open && <button type="button" role="radio" aria-checked={open.on} className={"count-open" + (open.on ? " on" : "")} onClick={open.onPick}>{open.label}</button>}
    </span>
  );
}
