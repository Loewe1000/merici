// Größe mit Einheit (t: "groesse"): Maßzahl und Einheit in zwei Feldern, darunter die Einheitenleiste zum Antippen (gap.units).
// Einheiten stehen als Formel (MathLive, Bruch statt Schrägstrich): Einheitenfeld und Leiste aus packages/luecken unitMath.tsx.
// Geprüft wird nie hier, sondern mit „Prüfen“ (content/physik/groessecheck.ts). Lösung: Maßzahl und Einheit der Musterlösung.
import { useId } from "react";
import type { GapInput, GroesseContent } from "../../content";
import { groesseSolution } from "../../content/physik/groessecheck";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import { UnitField, UnitMath } from "@schule/luecken/src/ui/content/unitMath";
import { RichText } from "./richText";
import "./physik.css";

type GroesseInput = Extract<GapInput, { kind: "groesse" }>;

const FELD = { type: "text", autoComplete: "off", autoCorrect: "off", autoCapitalize: "off", spellCheck: false, enterKeyHint: "done" } as const;

export function GroesseView({ node }: { node: GroesseContent }) {
  const gap = node.draw;
  const view = useGap(gap, { kind: "groesse", value: "", unit: "" } as GroesseInput);
  const id = useId();
  const loesung = view.mode === "solution" && !view.ownCorrect;
  const shown = loesung ? groesseSolution(gap) : view.input;
  const set = (patch: Partial<GroesseInput>) => view.set({ kind: "groesse", value: view.input.value, unit: view.input.unit, ...patch });
  const enter = (event: React.KeyboardEvent) => { if (event.key === "Enter" && view.editable) { event.preventDefault(); view.submit?.(); } };
  // „v =“ → „v“ für die Beschriftung der Felder („v: Maßzahl“)
  const label = gap.label?.replace(/\$/g, "").replace(/\s*=\s*$/, "") || "Ergebnis";
  return (
    <div className={"ct-groesse" + markClass(view)} data-gap={view.index >= 0 ? view.index : undefined}>
      <div className="gr-row">
        {gap.label && <label className="gr-label" htmlFor={`${id}-wert`}><RichText text={gap.label} /></label>}
        <input
          {...FELD}
          id={`${id}-wert`}
          className="gr-input gr-wert"
          inputMode="decimal"
          maxLength={24}
          placeholder={view.editable ? "Zahl" : undefined}
          aria-label={`${label}: Maßzahl`}
          value={shown.value}
          readOnly={!view.editable}
          onChange={(event) => set({ value: event.target.value })}
          onKeyDown={enter}
        />
        <UnitField unit={shown.unit} readOnly={!view.editable} label={`${label}: Einheit`} onUnit={(unit) => set({ unit })} onEnter={() => view.submit?.()} />
        <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} className="corner" />
      </div>
      {view.editable && gap.units && gap.units.length > 0 && (
        <div className="gr-leiste" role="group" aria-label="Einheit wählen">
          {gap.units.map((unit) => (
            <button key={unit} type="button" className={"gr-chip" + (view.input.unit === unit ? " selected" : "")} aria-pressed={view.input.unit === unit} aria-label={unit} onClick={() => set({ unit })}><UnitMath unit={unit} /></button>
          ))}
        </div>
      )}
    </div>
  );
}
