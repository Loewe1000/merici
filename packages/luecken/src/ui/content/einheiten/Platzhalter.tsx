// TEST: vorläufige Ansicht, bis eine Variante gebaut ist (Zahlfeld und die Einheiten der Aufgabe).
import { UnitMath } from "../unitMath";
import { GroesseAnzeige } from "./anzeige";
import type { EinheitVarianteProps } from "./typen";

export function Platzhalter({ id, value, unit, onChange, onEnter, editable, units, label, name }: EinheitVarianteProps & { id: string }) {
  if (!editable) return <GroesseAnzeige label={label} value={value} unit={unit} />;
  return (
    <div className="ct-groesse">
      <span className="gr-fest">Variante {id} wird noch gebaut.</span>
      <div className="gr-row">
        {label && <span className="gr-label">{label}</span>}
        <input className="gr-input gr-wert" inputMode="decimal" aria-label={`${name}: Maßzahl`} value={value} onChange={(e) => onChange({ value: e.target.value, unit })} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onEnter(); } }} />
      </div>
      <div className="gr-leiste" role="group" aria-label="Einheit wählen">
        {units.map((u) => <button key={u} type="button" className={"gr-chip" + (u === unit ? " selected" : "")} aria-pressed={u === unit} onClick={() => onChange({ value, unit: u })}><UnitMath unit={u} /></button>)}
      </div>
    </div>
  );
}
