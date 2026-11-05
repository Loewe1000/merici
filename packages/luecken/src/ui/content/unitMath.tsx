// Einheiten als Formel (MathLive): gesetzte Einheit (UnitMath) und Einheitenfeld (UnitField) mit eigener Einheitentastatur.
// Brüche statt Schrägstrich („m/s²“ wird als Bruch gesetzt; Schrägstrich nur mit slash, z. B. im Fließtext). Gespeichert wird der
// Einheitentext („(km)/(h)“), den si.ts liest; MathLive-Tastatur und Menü sind aus, auf dem iPad tippt das Kind über die
// Einheitentastatur, mit Hardware-Tastatur direkt (ein „/“ macht MathLive zum Bruch).
import { useEffect, useRef, useState } from "react";
import type { MathfieldElement } from "mathlive";
import { unitLatexToText, unitToLatex } from "../../content/si";
import { useMathLive } from "./mathLive";
import "./unitMath.css";

const sans = (latex: string) => (latex ? `\\mathsf{${latex}}` : "");
/** Gradzeichen: ^{\circ} setzt MathLive/Temml als kleinen Ring „∘“ (Operator), \degree als echtes „°“ */
export const gradZeichen = (latex: string) => latex.replace(/\^\{\\circ\}/g, "\\degree ");

/** gesetzte Einheit (Anzeige); bis MathLive geladen ist, der Text */
export function UnitMath({ unit, slash = false }: { unit: string; slash?: boolean }) {
  const ml = useMathLive();
  if (!ml || !unit.trim()) return <span className="unit-plain">{unit}</span>;
  // eslint-disable-next-line react/no-danger -- Markup von MathLive aus unserem eigenen Einheitentext
  return <span className="ml-static unit-math" dangerouslySetInnerHTML={{ __html: ml.convertLatexToMarkup(sans(gradZeichen(unitToLatex(unit, { slash })))).replace(/\u03bc/g, "\u00b5") }} />;
}

/** Tasten der Einheitentastatur: Einheitenzeichen, Vorsätze, Bruch, Hochzahl, Malpunkt, Löschen */
const KEYS: { label: string; insert?: string; command?: string; aria: string }[] = [
  { label: "Bruch", insert: "\\frac{#@}{#?}", aria: "Bruch" },
  { label: "x²", insert: "^2", aria: "hoch 2" },
  { label: "x³", insert: "^3", aria: "hoch 3" },
  { label: "·", insert: "\\cdot ", aria: "mal" },
  ...["m", "s", "g", "h", "N", "J", "W", "V", "A", "Ω", "K", "°C", "Pa", "Hz", "C", "T", "F", "eV", "l", "min"].map((u) => ({
    label: u, insert: u === "Ω" ? "\\Omega " : u === "°C" ? "\\degree C" : u, aria: u,
  })),
  ...["k", "M", "G", "c", "d", "m", "µ", "n"].map((p) => ({ label: `${p}…`, insert: p === "µ" ? "\\mu " : p, aria: `Vorsatz ${p}` })),
  { label: "←", command: "moveToPreviousChar", aria: "Cursor nach links" },
  { label: "→", command: "moveToNextChar", aria: "Cursor nach rechts" },
  { label: "⌫", command: "deleteBackward", aria: "Zeichen löschen" },
];

/**
 * Einheitenfeld. unit = Einheitentext (gespeicherte Form), onUnit bei jeder Änderung. readOnly = nur Anzeige (geprüft, Lösung).
 * onEnter = Eingabetaste (Prüfen). Die Einheitentastatur erscheint, solange das Feld den Fokus hat.
 */
export function UnitField({ unit, readOnly, label, onUnit, onEnter }: { unit: string; readOnly: boolean; label: string; onUnit: (unit: string) => void; onEnter?: () => void }) {
  const ml = useMathLive();
  const host = useRef<HTMLSpanElement>(null);
  const field = useRef<MathfieldElement | null>(null);
  const latest = useRef({ onUnit, onEnter });
  latest.current = { onUnit, onEnter };
  const [focus, setFocus] = useState(false);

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
    mf.letterShapeStyle = "upright";
    mf.onInsertStyle = () => ({ fontFamily: "sans-serif" });
    mf.inlineShortcuts = {};
    mf.value = sans(gradZeichen(unitToLatex(unit)));
    mf.setAttribute("aria-label", label);
    mf.placeholder = "\\text{Einheit}";
    const onInput = () => latest.current.onUnit(unitLatexToText(mf.getValue("latex")));
    // Enter prüft, „/“ setzt immer einen Bruch (das Davorstehende in den Zähler), nie einen Schrägstrich: vor MathLive abfangen
    const onKeyCapture = (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== "/") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.key === "Enter") { latest.current.onEnter?.(); return; }
      mf.executeCommand(["insert", "\\frac{#@}{#?}", { format: "latex", selectionMode: "placeholder" }]);
      latest.current.onUnit(unitLatexToText(mf.getValue("latex")));
    };
    // übrige Tasten bleiben im Feld (der Player hat einen eigenen Tasten-Handler)
    const onKeyDown = (event: KeyboardEvent) => event.stopPropagation();
    const onFocusIn = () => setFocus(true);
    const onFocusOut = () => window.setTimeout(() => { if (!mf.hasFocus()) setFocus(false); }, 150);
    mf.addEventListener("input", onInput);
    mf.addEventListener("keydown", onKeyCapture, { capture: true });
    mf.addEventListener("keydown", onKeyDown);
    mf.addEventListener("focus", onFocusIn);
    mf.addEventListener("blur", onFocusOut);
    field.current = mf;
    return () => {
      mf.removeEventListener("input", onInput);
      mf.removeEventListener("keydown", onKeyCapture, { capture: true });
      mf.removeEventListener("keydown", onKeyDown);
      mf.removeEventListener("focus", onFocusIn);
      mf.removeEventListener("blur", onFocusOut);
      field.current = null;
      mf.remove();
    };
    // nur beim Laden aufbauen; unit/label/readOnly werden unten nachgeführt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ml]);

  // von außen geändert (Leiste angetippt, Lösung, Zurücksetzen): Feld nachführen, eigene Eingabe nicht überschreiben
  useEffect(() => {
    const mf = field.current;
    if (mf && unitLatexToText(mf.getValue("latex")) !== unit) mf.value = sans(gradZeichen(unitToLatex(unit)));
  }, [unit]);
  useEffect(() => { if (field.current) field.current.readOnly = readOnly; }, [readOnly, ml]);
  useEffect(() => { field.current?.setAttribute("aria-label", label); }, [label]);

  const press = (key: (typeof KEYS)[number]) => {
    const mf = field.current;
    if (!mf) return;
    if (key.insert) mf.executeCommand(["insert", key.insert, { focus: true, format: "latex", insertionMode: "replaceSelection", selectionMode: "placeholder" }]);
    else if (key.command) mf.executeCommand(key.command as never);
    mf.focus();
    latest.current.onUnit(unitLatexToText(mf.getValue("latex")));
  };

  return (
    <span className="unit-field">
      {!ml && <span className="unit-plain">{unit}</span>}
      {/* Tippen auf den Rand des Kastens setzt den Cursor ins Feld */}
      <span ref={host} className={"ml-host unit-host" + (readOnly ? " is-readonly" : "")} hidden={!ml} onPointerDown={(event) => { if (!readOnly && event.target === host.current) { event.preventDefault(); field.current?.focus(); } }} />
      {ml && focus && !readOnly && (
        <span className="unit-pad" role="group" aria-label="Einheitentastatur">
          {KEYS.map((key) => (
            // pointerdown verhindert, dass das Feld den Fokus verliert
            <button key={key.aria} type="button" className="unit-key" aria-label={key.aria} onPointerDown={(event) => event.preventDefault()} onClick={() => press(key)}>{key.label}</button>
          ))}
        </span>
      )}
    </span>
  );
}
