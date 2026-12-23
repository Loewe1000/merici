// Ganze Größe (Maßzahl und Einheit) in EINEM MathLive-Feld, wie auf Papier: „72 km/h“ erscheint gesetzt mit Bruch statt Schrägstrich,
// Einheiten aufrecht. Eingabe über die eigene Einheitentastatur (einheitenTastatur.tsx) oder mit Hardware-Tastatur; die Systemtastatur
// des iPads bleibt zu. Gespeichert wird { value, unit } (einheitenFeld.ts): beim Tippen wird die Größe in Maßzahl und Einheit zerlegt,
// ist sie nicht lesbar, steht alles in value und die Prüfung meldet den Grund.
import { useEffect, useRef, useState } from "react";
import type { MathfieldElement } from "mathlive";
import { useMathLive } from "./mathLive";
import { EinheitenTastatur } from "./einheitenTastatur";
import { BELEGUNG_SCHMAL } from "./einheitenBelegung";
import { abstandVorEinheit, bruchEinfuegen, fuegeGroesseEin, gleicheGroesse, groesseFromLatex, groesseToLatex, type GroesseText } from "./einheitenFeld";
import "./unitMath.css";
import "./einheitenTastatur.css";

interface Props {
  value: string;
  unit: string;
  /** nur Anzeige (geprüft, Lösung, Protokoll) */
  readOnly: boolean;
  /** Beschriftung für Bildschirmleser */
  label: string;
  onChange: (next: GroesseText) => void;
  /** Eingabetaste bzw. „Prüfen“ auf der Tastatur */
  onEnter?: () => void;
}

/** auf einer echten Tastatur wurde schon getippt: die Bildschirmtastatur bleibt dann weg, auch in den folgenden Feldern */
let echteTastatur = false;

export function GroesseField({ value, unit, readOnly, label, onChange, onEnter }: Props) {
  const ml = useMathLive();
  const host = useRef<HTMLSpanElement>(null);
  const box = useRef<HTMLSpanElement>(null);
  const field = useRef<MathfieldElement | null>(null);
  const latest = useRef({ onChange, onEnter });
  latest.current = { onChange, onEnter };
  const [focus, setFocus] = useState(false);
  const [zu, setZu] = useState(false);
  const [hardware, setHardware] = useState(echteTastatur);

  useEffect(() => {
    if (!ml || !host.current) return;
    const mf = new ml.MathfieldElement();
    host.current.replaceChildren(mf);
    // MathLive-Tastatur und Menü aus, die Systemtastatur des iPads bleibt zu (inputmode none); Hardware-Tastatur tippt direkt
    mf.mathVirtualKeyboardPolicy = "manual";
    mf.setAttribute("inputmode", "none");
    mf.menuItems = [];
    mf.smartFence = false;
    // Hochzahlen steuert die Tastatur selbst (Ziffern bleiben darin, jede andere Taste verlässt sie); mit Hardware-Tastatur: Pfeil rechts
    mf.smartSuperscript = false;
    mf.smartMode = false;
    mf.popoverPolicy = "off";
    mf.environmentPopoverPolicy = "off";
    mf.letterShapeStyle = "upright";
    mf.onInsertStyle = () => ({ fontFamily: "sans-serif" });
    mf.inlineShortcuts = {};
    mf.value = groesseToLatex(value, unit);
    mf.setAttribute("aria-label", label);
    mf.placeholder = "\\text{Zahl und Einheit}";
    const lesen = () => groesseFromLatex(mf.getValue("latex"));
    const onInput = () => latest.current.onChange(lesen());
    // Enter prüft, „/“ setzt immer einen Bruch (die Einheit davor in den Zähler, siehe bruchEinfuegen), „*“ ist der Malpunkt: vor MathLive abfangen
    const onKeyCapture = (event: KeyboardEvent) => {
      const zeichen = event.key.length === 1 && !event.ctrlKey && !event.metaKey;
      // die Bildschirmtastatur löst keine Tastenereignisse aus: was hier ankommt, stammt von einer echten Tastatur
      if (event.isTrusted && (zeichen || event.key === "Backspace")) { echteTastatur = true; setHardware(true); }
      // „e“ bleibt ohne Abstand („6,6e-34“)
      if (zeichen && /^[A-DF-Za-df-zΩµμ°%]$/.test(event.key) && !mf.readOnly) abstandVorEinheit(mf);
      if (event.key !== "Enter" && event.key !== "/" && event.key !== "*") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.key === "Enter") { latest.current.onEnter?.(); return; }
      if (event.key === "*") mf.insert("\\cdot ", { format: "latex" });
      else bruchEinfuegen(mf);
      latest.current.onChange(lesen());
    };
    // Einfügen (Strg/Cmd+V, Menü): Taschenrechner-Zahlen und ganze Größen werden gelesen und gesetzt („6.63E-34“ → 6,63·10⁻³⁴)
    const onPaste = (event: ClipboardEvent) => {
      const text = event.clipboardData?.getData("text/plain");
      if (!text) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      fuegeGroesseEin(mf, text);
      latest.current.onChange(lesen());
    };
    // übrige Tasten bleiben im Feld (der Player hat einen eigenen Tasten-Handler)
    const onKeyDown = (event: KeyboardEvent) => event.stopPropagation();
    const onFocusIn = () => { setFocus(true); setZu(false); setHardware(echteTastatur); };
    const onFocusOut = () => window.setTimeout(() => { if (!mf.hasFocus()) setFocus(false); }, 150);
    mf.addEventListener("input", onInput);
    mf.addEventListener("paste", onPaste, { capture: true });
    mf.addEventListener("keydown", onKeyCapture, { capture: true });
    mf.addEventListener("keydown", onKeyDown);
    mf.addEventListener("focus", onFocusIn);
    mf.addEventListener("blur", onFocusOut);
    field.current = mf;
    return () => {
      mf.removeEventListener("input", onInput);
      mf.removeEventListener("paste", onPaste, { capture: true });
      mf.removeEventListener("keydown", onKeyCapture, { capture: true });
      mf.removeEventListener("keydown", onKeyDown);
      mf.removeEventListener("focus", onFocusIn);
      mf.removeEventListener("blur", onFocusOut);
      field.current = null;
      mf.remove();
    };
    // nur beim Laden aufbauen; value/unit/label/readOnly werden unten nachgeführt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ml]);

  // von außen geändert (Lösung, Zurücksetzen, Protokoll): Feld nachführen, die eigene Eingabe nicht überschreiben
  useEffect(() => {
    const mf = field.current;
    if (mf && !gleicheGroesse(groesseFromLatex(mf.getValue("latex")), { value, unit })) mf.value = groesseToLatex(value, unit);
  }, [value, unit, ml]);
  useEffect(() => { if (field.current) field.current.readOnly = readOnly; }, [readOnly, ml]);
  useEffect(() => { field.current?.setAttribute("aria-label", label); }, [label]);

  const zeigen = !!ml && focus && !zu && !readOnly;
  return (
    <span className={"unit-field gf-field" + (zeigen && hardware ? " gf-mit-knopf" : "")} ref={box}>
      {!ml && <span className="unit-plain">{[value, unit].filter(Boolean).join(" ")}</span>}
      {/* Tippen auf den Rand des Kastens setzt den Cursor ins Feld und holt die Tastatur zurück */}
      <span
        ref={host}
        className={"ml-host unit-host gf-host" + (readOnly ? " is-readonly" : "")}
        hidden={!ml}
        onPointerDown={(event) => {
          if (readOnly) return;
          setZu(false);
          if (event.target === host.current) { event.preventDefault(); field.current?.focus(); }
        }}
      />
      {zeigen && hardware && (
        // pointerdown verhindern: der Fokus bleibt im Feld
        <button type="button" className="gf-einblenden" aria-label="Bildschirmtastatur einblenden" title="Bildschirmtastatur einblenden"
          onPointerDown={(event) => event.preventDefault()} onMouseDown={(event) => event.preventDefault()}
          onClick={() => { echteTastatur = false; setHardware(false); field.current?.focus(); }}>
          <span aria-hidden="true">⌨</span>
        </button>
      )}
      {zeigen && !hardware && (
        <EinheitenTastatur
          field={field}
          // auf dem Handy die schmale Belegung mit zwei Seiten (Tasten mindestens 44 px breit)
          belegung={window.matchMedia("(max-width: 520px)").matches ? BELEGUNG_SCHMAL : undefined}
          anchor={box}
          onChange={() => { const mf = field.current; if (mf) latest.current.onChange(groesseFromLatex(mf.getValue("latex"))); }}
          onEnter={() => latest.current.onEnter?.()}
          onClose={() => { setZu(true); field.current?.blur(); }}
        />
      )}
    </span>
  );
}

