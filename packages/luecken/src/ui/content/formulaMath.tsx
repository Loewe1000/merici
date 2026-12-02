// Formelzeichen stehen kursiv (MathLive-Standard), Zahlen aufrecht; Einheiten setzt das Fach selbst aufrecht (\\mathsf).
// Allgemeines MathLive-Eingabefeld für Formeln mit eigener Bildschirmtastatur (Vorbild: UnitField in unitMath.tsx, gleiche Bedienung):
// „/“ setzt einen Bruch, Enter prüft, MathLive-Tastatur und Menü sind aus. Gespeichert wird der Klartext (value); wie er in LaTeX
// und zurück übersetzt wird, bestimmt das Fach (toLatex/fromLatex). Die Tasten fügen LaTeX ein oder führen einen MathLive-Befehl aus.
import { useEffect, useRef, useState } from "react";
import type { MathfieldElement } from "mathlive";
import { useMathLive } from "./mathLive";
import "./unitMath.css";

export interface FormulaKey { label: string; aria: string; insert?: string; command?: string; /** Beschriftung als LaTeX (gesetzt, z. B. Formelzeichen kursiv); label bleibt der Ersatztext */ labelLatex?: string }

/** Standardtasten für Rechenzeichen: Bruch, Hochzahl, Wurzel, Malpunkt, Klammern, Löschen */
/** Ziffern für Faktoren wie 2 in √(2·q·U/m): auf dem Tablet erscheint im Formelfeld keine Systemtastatur */
export const FORMULA_DIGIT_KEYS: FormulaKey[] = [..."1234567890"].map((d) => ({ label: d, insert: d, aria: `Ziffer ${d}` }));

export const FORMULA_OPERATOR_KEYS: FormulaKey[] = [
  { label: "Bruch", insert: "\\frac{#@}{#?}", aria: "Bruch" },
  { label: "x²", insert: "^2", aria: "hoch 2" },
  { label: "√", insert: "\\sqrt{#?}", aria: "Wurzel" },
  { label: "·", insert: "\\cdot ", aria: "mal" },
  { label: "+", insert: "+", aria: "plus" },
  { label: "−", insert: "-", aria: "minus" },
  { label: "(", insert: "(", aria: "Klammer auf" },
  { label: ")", insert: ")", aria: "Klammer zu" },
  { label: "←", command: "moveToPreviousChar", aria: "Cursor nach links" },
  { label: "→", command: "moveToNextChar", aria: "Cursor nach rechts" },
  { label: "⌫", command: "deleteBackward", aria: "Zeichen löschen" },
];

/** gesetzte Formel (nur Anzeige); bis MathLive geladen ist, der Ersatztext */
export function FormulaStatic({ latex, fallback }: { latex: string; fallback: string }) {
  const ml = useMathLive();
  if (!ml || !latex) return <span className="unit-plain">{fallback}</span>;
  // eslint-disable-next-line react/no-danger -- Markup von MathLive aus unserem eigenen Formeltext
  return <span className="ml-static unit-math" dangerouslySetInnerHTML={{ __html: ml.convertLatexToMarkup(latex) }} />;
}

export function FormulaField({ value, readOnly, label, placeholder, keys, toLatex, fromLatex, onValue, onEnter }: {
  value: string; readOnly: boolean; label: string; placeholder?: string;
  keys: readonly FormulaKey[];
  toLatex: (value: string) => string; fromLatex: (latex: string) => string;
  onValue: (value: string) => void; onEnter?: () => void;
}) {
  const ml = useMathLive();
  const host = useRef<HTMLSpanElement>(null);
  const field = useRef<MathfieldElement | null>(null);
  const latest = useRef({ onValue, onEnter, toLatex, fromLatex });
  latest.current = { onValue, onEnter, toLatex, fromLatex };
  const [focus, setFocus] = useState(false);
  const emit = (mf: MathfieldElement) => latest.current.onValue(latest.current.fromLatex(mf.getValue("latex")));

  useEffect(() => {
    if (!ml || !host.current) return;
    const mf = new ml.MathfieldElement();
    host.current.replaceChildren(mf);
    mf.mathVirtualKeyboardPolicy = "manual";
    mf.menuItems = [];
    mf.smartFence = false;
    mf.smartSuperscript = true;
    mf.popoverPolicy = "off";
    mf.environmentPopoverPolicy = "off";
    mf.inlineShortcuts = {};
    mf.value = latest.current.toLatex(value);
    mf.setAttribute("aria-label", label);
    if (placeholder) mf.placeholder = `\\text{${placeholder}}`;
    const onKeyCapture = (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== "/") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      // erst den Stand des Felds speichern (nicht jede Tastatur meldet „input“), dann im nächsten Takt prüfen
      if (event.key === "Enter") { emit(mf); window.setTimeout(() => latest.current.onEnter?.(), 0); return; }
      mf.executeCommand(["insert", "\\frac{#@}{#?}", { format: "latex", selectionMode: "placeholder" }]);
      emit(mf);
    };
    const onKeyDown = (event: KeyboardEvent) => event.stopPropagation();
    const onInput = () => emit(mf);
    const onFocusIn = () => setFocus(true);
    const onFocusOut = () => window.setTimeout(() => { if (!mf.hasFocus()) setFocus(false); }, 150);
    mf.addEventListener("input", onInput);
    // Tasten, die MathLive selbst einfügt, melden nicht überall „input“: nach jeder Taste und beim Verlassen den Stand speichern
    mf.addEventListener("keyup", onInput);
    mf.addEventListener("blur", onInput);
    mf.addEventListener("keydown", onKeyCapture, { capture: true });
    mf.addEventListener("keydown", onKeyDown);
    mf.addEventListener("focus", onFocusIn);
    mf.addEventListener("blur", onFocusOut);
    field.current = mf;
    return () => {
      mf.removeEventListener("input", onInput);
      mf.removeEventListener("keyup", onInput);
      mf.removeEventListener("blur", onInput);
      mf.removeEventListener("keydown", onKeyCapture, { capture: true });
      mf.removeEventListener("keydown", onKeyDown);
      mf.removeEventListener("focus", onFocusIn);
      mf.removeEventListener("blur", onFocusOut);
      field.current = null;
      mf.remove();
    };
    // nur beim Laden aufbauen; value/label/readOnly werden unten nachgeführt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ml]);

  // von außen geändert (Lösung, Zurücksetzen): Feld nachführen, eigene Eingabe nicht überschreiben
  useEffect(() => {
    const mf = field.current;
    if (mf && latest.current.fromLatex(mf.getValue("latex")) !== value) mf.value = latest.current.toLatex(value);
  }, [value]);
  useEffect(() => { if (field.current) field.current.readOnly = readOnly; }, [readOnly, ml]);
  useEffect(() => { field.current?.setAttribute("aria-label", label); }, [label]);

  const press = (key: FormulaKey) => {
    const mf = field.current;
    if (!mf) return;
    if (key.insert) mf.executeCommand(["insert", key.insert, { focus: true, format: "latex", insertionMode: "replaceSelection", selectionMode: "placeholder" }]);
    else if (key.command) mf.executeCommand(key.command as never);
    mf.focus();
    emit(mf);
  };

  return (
    <span className="unit-field">
      {!ml && <span className="unit-plain">{value}</span>}
      <span ref={host} className={"ml-host unit-host formula-host" + (readOnly ? " is-readonly" : "")} hidden={!ml} onPointerDown={(event) => { if (!readOnly && event.target === host.current) { event.preventDefault(); field.current?.focus(); } }} />
      {ml && focus && !readOnly && (
        <span className="unit-pad" role="group" aria-label="Tastatur für Formeln">
          {keys.map((key) => (
            <button key={key.aria} type="button" className="unit-key" aria-label={key.aria} onPointerDown={(event) => event.preventDefault()} onClick={() => press(key)}>{key.labelLatex ? <FormulaStatic latex={key.labelLatex} fallback={key.label} /> : key.label}</button>
          ))}
        </span>
      )}
    </span>
  );
}
