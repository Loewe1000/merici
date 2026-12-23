// Größe mit Einheit (t: "groesse"): Maßzahl und Einheit in zwei Feldern, darunter die Einheitenleiste zum Antippen (gap.units).
// Einheiten stehen als Formel (MathLive, Bruch statt Schrägstrich): Einheitenfeld und Leiste aus packages/luecken unitMath.tsx.
// Geprüft wird nie hier, sondern mit „Prüfen“ (content/physik/groessecheck.ts). Lösung: Maßzahl und Einheit der Musterlösung.
// Einheit fest (unitMode "exact"): Die Aufgabe nennt die Einheit („in h“, „mit dem Vorsatz Milli“, Skala in °C), also nur das Zahlfeld, die Einheit
// steht gesetzt dahinter und wird mit gespeichert. Einheit wählen (mit units): Zahlfeld plus Einheiten-Knöpfe in gemischter, je Aufgabe fester
// Reihenfolge (die richtige stand fast immer vorn), ohne Einheitentastatur. Nur ohne units schreibt das Kind die ganze Größe (Maßzahl und
// Einheit) in EIN Feld mit der eigenen Einheitentastatur (GroesseField); gespeichert wird weiter { value, unit }, alte Runden bleiben lesbar.
// Die Aufgabendaten bleiben unverändert (Fingerabdruck), gemischt wird nur in der Ansicht.
import { lazy, Suspense, useId, useMemo } from "react";
import type { GapInput, GroesseContent } from "../../content";
import { groesseSolution } from "../../content/physik/groessecheck";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import { UnitMath } from "@schule/luecken/src/ui/content/unitMath";
import { einheitName } from "@schule/luecken/src/content/einheitName";
import { GroesseField } from "@schule/luecken/src/ui/content/groesseFeld";
import { useEinheitenWahl } from "@schule/luecken/src/ui/content/einheiten/wahl";
import { RichText } from "./richText";
import "./physik.css";

type GroesseInput = Extract<GapInput, { kind: "groesse" }>;

/** Einheiten in gemischter, aber je Lücke fester Reihenfolge (Hash aus Lösung und Liste, kein Zufall beim Neuzeichnen) */
export function mischeEinheiten(units: readonly string[], answer: number, unit: string): string[] {
  let h = 2166136261;
  for (const ch of `${answer}|${unit}|${units.join("|")}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const out = [...units];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

// TEST: Varianten der Einheiten-Eingabe, nur im Entwicklungsmodus (im Produktivbau und unter tsx bleibt alles wie oben beschrieben)
const DEV = typeof import.meta.env !== "undefined" && import.meta.env.DEV;
const EinheitenTest = DEV ? lazy(() => import("@schule/luecken/src/ui/content/einheiten/EinheitenTest")) : null;

const FELD = { type: "text", autoComplete: "off", autoCorrect: "off", autoCapitalize: "off", spellCheck: false, enterKeyHint: "done" } as const;

export function GroesseView({ node }: { node: GroesseContent }) {
  const gap = node.draw;
  const view = useGap(gap, { kind: "groesse", value: "", unit: "" } as GroesseInput);
  const id = useId();
  const loesung = view.mode === "solution" && !view.ownCorrect;
  const shown = loesung ? groesseSolution(gap) : view.input;
  const fest = gap.unitMode === "exact";
  const set = (patch: Partial<GroesseInput>) => view.set({ kind: "groesse", value: view.input.value, unit: fest ? gap.unit : view.input.unit, ...patch, ...(fest ? { unit: gap.unit } : {}) });
  const leiste = useMemo(() => (gap.units && gap.units.length > 0 ? mischeEinheiten(gap.units, gap.answer, gap.unit) : null), [gap.units, gap.answer, gap.unit]);
  const enter = (event: React.KeyboardEvent) => { if (event.key === "Enter" && view.editable) { event.preventDefault(); view.submit?.(); } };
  // Die Zifferntastatur von iPhone und iPad hat kein Minus: eigene Taste wie im Ziffernblock der Zahlenlücken. Sie steht an
  // jedem Zahlfeld, unabhängig vom Vorzeichen der Lösung.
  const minus = () => set({ value: /^\s*[-−]/.test(view.input.value) ? view.input.value.replace(/^\s*[-−]\s*/, "") : `−${view.input.value}` });
  // „v =“ → „v“ für die Beschriftung der Felder („v: Maßzahl“)
  const label = gap.label?.replace(/\$/g, "").replace(/\s*=\s*$/, "") || "Ergebnis";
  // ohne feste Einheit und ohne Einheiten-Knöpfe: die ganze Größe in einem Feld
  const ganz = !fest && !leiste;
  // TEST: beim Einheitenwählen kann eine Variante die Ansicht ersetzen
  const art = useEinheitenWahl(DEV);
  const test = EinheitenTest && !fest && leiste ? (
    <Suspense fallback={null}>
      <EinheitenTest
        art={art}
        value={shown.value}
        unit={shown.unit}
        onChange={(next) => view.set({ kind: "groesse", value: next.value, unit: next.unit })}
        onEnter={() => view.submit?.()}
        editable={view.editable}
        units={leiste}
        label={gap.label ? <RichText text={gap.label} /> : null}
        name={label}
      />
    </Suspense>
  ) : null;
  if (test && art !== "heute") {
    return (
      <div className={"ct-groesse" + markClass(view)} data-gap={view.index >= 0 ? view.index : undefined}>
        <div className="gr-row">
          {test}
          <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} className="corner" />
        </div>
      </div>
    );
  }
  return (
    <div className={"ct-groesse" + markClass(view)} data-gap={view.index >= 0 ? view.index : undefined}>
      <div className="gr-row">
        {gap.label && (ganz
          ? <span className="gr-label" id={`${id}-label`}><span><RichText text={gap.label} /></span></span>
          : <label className="gr-label" htmlFor={`${id}-wert`}><span><RichText text={gap.label} /></span></label>)}
        {ganz ? (
          <GroesseField
            value={shown.value}
            unit={shown.unit}
            readOnly={!view.editable}
            label={`${label}: Größe mit Einheit`}
            onChange={(next) => view.set({ kind: "groesse", value: next.value, unit: next.unit })}
            onEnter={() => view.submit?.()}
          />
        ) : (
          // Minus-Taste, Zahlfeld und Einheit bleiben in einer Zeile (am Handy rutscht die ganze Gruppe unter die Beschriftung)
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
              aria-label={`${label}: Maßzahl`}
              value={shown.value}
              readOnly={!view.editable}
              onChange={(event) => set({ value: event.target.value })}
              onKeyDown={enter}
            />
            {fest
              // ältere Runden (vor der festen Einheit) zeigen ihre gespeicherte Einheit
              ? <span className="gr-fest" aria-label={`Einheit ${gap.unit}`}><UnitMath unit={shown.unit || gap.unit} /></span>
              : leiste
                ? view.editable ? null : <span className="gr-fest gr-gewaehlt"><UnitMath unit={shown.unit} /></span>
                : null}
          </span>
        )}
        <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} className="corner" />
      </div>
      {test}
      {view.editable && !fest && leiste && (
        <div className="gr-leiste" role="group" aria-label="Einheit wählen">
          {leiste.map((unit) => (
            <button key={unit} type="button" className={"gr-chip" + (view.input.unit === unit ? " selected" : "")} aria-pressed={view.input.unit === unit} aria-label={einheitName(unit)} onClick={() => set({ unit })}><UnitMath unit={unit} /></button>
          ))}
        </div>
      )}
    </div>
  );
}
