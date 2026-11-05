/** Fortschrittsbalken (120 × 6 px) mit Text daneben: „6/10 erledigt“, nur die Zahl fett. */
export function Meter({ value, total, unit = "erledigt", showText = true }: {
  value: number;
  total: number;
  /** Wort hinter der Zahl; leer = nur „6/10“ */
  unit?: string;
  showText?: boolean;
}) {
  const percent = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
  return (
    <span className="ui-meter-wrap">
      <span className="ui-meter" role="meter" aria-valuemin={0} aria-valuemax={total} aria-valuenow={value} aria-label={`${value} von ${total} ${unit}`.trim()}>
        <span style={{ width: percent + "%" }} />
      </span>
      {showText && <span><strong>{value}</strong>/{total}{unit ? " " + unit : ""}</span>}
    </span>
  );
}
