// Größe mit Einheit (t: "groesse"). Geprüft wird nie hier, sondern mit „Prüfen“ (content/physik/groessecheck.ts). Lösung: Maßzahl und
// Einheit der Musterlösung. Drei Eingaben; gespeichert wird immer { value, unit }, die Aufgabendaten bleiben unverändert:
// • Einheit fest (unitMode "exact"): Die Aufgabe nennt die Einheit („in h“, „mit dem Vorsatz Milli“, Skala in °C), also nur das Zahlfeld,
//   die Einheit steht gesetzt dahinter und wird mit gespeichert.
// • Auswahl (mit units, Übungen bis Jahrgang 8): Zahl eingeben und Einheit antippen (packages/luecken einheitenAuswahl.tsx).
// • Schreiben (ab Jahrgang 9 oder ohne units): die ganze Größe in EIN Feld mit der Einheitentastatur (groesseSchreiben.tsx).
// Welche der beiden letzten gilt, entscheidet einheitenEingabe (ui/einheitenEingabe.ts) nach dem Jahrgang der Übung.
import { useContext, useId } from "react";
import type { GapInput, GroesseContent } from "../../content";
import { locateBlock } from "../../content";
import { groesseSolution } from "../../content/physik/groessecheck";
import { AufgabeBlockContext } from "@schule/luecken/src/ui/content/aufgabeKontext";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import { UnitMath } from "@schule/luecken/src/ui/content/unitMath";
import { EinheitenAuswahl } from "@schule/luecken/src/ui/content/einheitenAuswahl";
import { GroesseSchreiben } from "@schule/luecken/src/ui/content/groesseSchreiben";
import { einheitenEingabe } from "../einheitenEingabe";
import { RichText } from "./richText";
import "./physik.css";

type GroesseInput = Extract<GapInput, { kind: "groesse" }>;

const FELD = { type: "text", autoComplete: "off", autoCorrect: "off", autoCapitalize: "off", spellCheck: false, enterKeyHint: "done" } as const;

export function GroesseView({ node }: { node: GroesseContent }) {
  const gap = node.draw;
  const view = useGap(gap, { kind: "groesse", value: "", unit: "" } as GroesseInput);
  const id = useId();
  const blockId = useContext(AufgabeBlockContext);
  const loesung = view.mode === "solution" && !view.ownCorrect;
  const shown = loesung ? groesseSolution(gap) : view.input;
  const fest = gap.unitMode === "exact";
  const eingabe = fest ? "fest" : einheitenEingabe(blockId ? locateBlock(blockId)?.book.grade : undefined, gap.units);
  // mit fester Einheit wird sie bei jeder Eingabe mit gespeichert
  const set = (value: string) => view.set({ kind: "groesse", value, unit: gap.unit });
  const enter = (event: React.KeyboardEvent) => { if (event.key === "Enter" && view.editable) { event.preventDefault(); view.submit?.(); } };
  // Die Zifferntastatur von iPhone und iPad hat kein Minus: eigene Taste wie im Ziffernblock der Zahlenlücken. Sie steht an
  // jedem Zahlfeld, unabhängig vom Vorzeichen der Lösung.
  const minus = () => set(/^\s*[-−]/.test(view.input.value) ? view.input.value.replace(/^\s*[-−]\s*/, "") : `−${view.input.value}`);
  // „v =“ → „v“ für die Beschriftung der Felder („v: Maßzahl“)
  const name = gap.label?.replace(/\$/g, "").replace(/\s*=\s*$/, "") || "Ergebnis";
  const teile = {
    value: shown.value,
    unit: shown.unit,
    onChange: (next: { value: string; unit: string }) => view.set({ kind: "groesse", ...next }),
    onEnter: () => view.submit?.(),
    editable: view.editable,
    label: gap.label ? <RichText text={gap.label} /> : null,
    name,
  };
  return (
    <div className={"ct-groesse" + markClass(view)} data-gap={view.index >= 0 ? view.index : undefined}>
      <div className="gr-row">
        {eingabe === "auswahl" ? (
          <EinheitenAuswahl {...teile} units={gap.units!} erinnern={!!gap.unit} />
        ) : eingabe === "schreiben" ? (
          <GroesseSchreiben {...teile} erinnern={!!gap.unit.trim()} />
        ) : (
          <>
            {gap.label && <label className="gr-label" htmlFor={`${id}-wert`}><span><RichText text={gap.label} /></span></label>}
            {/* Minus-Taste, Zahlfeld und Einheit bleiben in einer Zeile (am Handy rutscht die ganze Gruppe unter die Beschriftung) */}
            <span className="gr-feld">
              {view.editable && (
                // pointerdown verhindern: die Tastatur bleibt offen und der Fokus im Feld
                <button type="button" className="gr-minus" aria-label="Vorzeichen: Minus" onPointerDown={(event) => event.preventDefault()} onClick={minus}>−</button>
              )}
              <input
                {...FELD}
                id={`${id}-wert`}
                className="gr-input gr-wert"
                inputMode="decimal"
                maxLength={24}
                placeholder={view.editable ? "Zahl" : undefined}
                aria-label={`${name}: Maßzahl`}
                value={shown.value}
                readOnly={!view.editable}
                onChange={(event) => set(event.target.value)}
                onKeyDown={enter}
              />
              {/* ältere Runden (vor der festen Einheit) zeigen ihre gespeicherte Einheit */}
              <span className="gr-fest" aria-label={`Einheit ${gap.unit}`}><UnitMath unit={shown.unit || gap.unit} /></span>
            </span>
          </>
        )}
        <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} className="corner" />
      </div>
    </div>
  );
}
