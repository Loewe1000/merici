// Eigener Ziffernblock (unten bzw. rechts angedockt). Schreibt in die aktive Zahlenlücke.
// Bewusst keine <input>-Felder, damit die iPad-Systemtastatur nicht aufklappt.
import type { CSSProperties, ReactNode } from "react";
import { ArrowRight, Delete } from "lucide-react";
import { formatNumber } from "../content/check";
import { formatTerm } from "../content/term";
import { isWorkExpr } from "../content/work";
import "./pad.css";

export type PadKey = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "," | "back" | "minus";

export const MAX_DIGITS = 12;

/**
 * Wendet einen Tastendruck auf den Rohtext an (nur Ziffern, höchstens ein Komma und – bei signed – ein Minus vorn).
 * „minus“ schaltet das Vorzeichen um (wie die ±-Taste am Taschenrechner), egal wo gerade getippt wird.
 */
export function applyKey(raw: string, key: PadKey, decimal: boolean, signed = false): string {
  if (key === "back") return raw.slice(0, -1);
  if (key === "minus") {
    if (!signed) return raw;
    return raw.startsWith("-") ? raw.slice(1) : "-" + raw;
  }
  if (key === ",") {
    if (!decimal || raw.includes(",")) return raw;
    return (raw === "" || raw === "-" ? raw + "0" : raw) + ",";
  }
  if (raw.replace(/[-,]/g, "").length >= MAX_DIGITS) return raw;
  return raw + key;
}

/** Rohtext mit deutscher Gruppierung anzeigen („12345“ → „12 345“, „-3“ → „−3“); führende Nullen bleiben sichtbar. */
export function formatRaw(raw: string): string {
  if (!raw) return "";
  // Zwischenrechnung („144+0+25“): mit Abständen und Rechenzeichen
  if (isWorkExpr(raw)) return formatTerm(raw);
  const negative = raw.startsWith("-");
  const body = negative ? raw.slice(1) : raw;
  if (!body) return "−";
  const [int, frac] = body.split(",");
  const lead = /^0\d/.test(int) ? int : null;
  const intText = lead ?? (int ? formatNumber(Number(int)) : "0");
  return (negative ? "−" : "") + (frac === undefined ? intText : intText + "," + frac);
}

const DIGITS: PadKey[] = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

/**
 * compact = nur Einzelziffer-Lücken (schriftliches Rechnen, Tafeln): im Hochformat zwei Zeilen statt vier,
 * damit das Rechenschema mehr Platz hat. Im Querformat (Block rechts) bleibt die gewohnte Anordnung.
 * Die Tasten liegen über CSS-Grid-Bereiche, die DOM-Reihenfolge bleibt gleich.
 */
export function NumberPad({ decimal, signed = false, disabled = false, compact = false, onKey, onNext, action, extra }: {
  decimal: boolean;
  /** Minus-Taste (Vorzeichen umschalten) für Lücken mit negativen Zahlen */
  signed?: boolean;
  disabled?: boolean;
  compact?: boolean;
  onKey: (key: PadKey) => void;
  /** Taste „→“ (nächstes Feld) – nur bei mehreren Feldern */
  onNext?: () => void;
  /** Hauptknopf („Prüfen“) im Tastenblock – statt eigener Zeile darunter */
  action?: ReactNode;
  /** Zusatztaste über die ganze Breite (z. B. „Einfügen“ bei GeoGebra-Ergebnissen) */
  extra?: ReactNode;
}) {
  const press = (key: PadKey) => () => onKey(key);
  const digit = (key: PadKey) => (
    <button key={key} type="button" className={"pad-key pk-" + key} onClick={press(key)} disabled={disabled}>{key}</button>
  );
  return (
    <div className={"number-pad" + (compact ? " compact" : "") + (signed ? " signed" : "") + (onNext ? " has-next" : "")} role="group" aria-label="Ziffernblock">
      {digit("1")}{digit("2")}{digit("3")}
      <button type="button" className="pad-key pad-key-back pk-back" onClick={press("back")} disabled={disabled} aria-label="Löschen"><Delete size={28} strokeWidth={2.2} /></button>
      {digit("4")}{digit("5")}{digit("6")}
      {digit("7")}{digit("8")}{digit("9")}
      {decimal
        ? <button type="button" className="pad-key pk-comma" onClick={press(",")} disabled={disabled} aria-label="Komma">,</button>
        : <span className="pad-spacer pk-comma" aria-hidden="true" />}
      <button type="button" className="pad-key pad-key-zero pk-0" onClick={press("0")} disabled={disabled}>0</button>
      {signed && <button type="button" className="pad-key pk-minus" onClick={press("minus")} disabled={disabled} aria-label="Vorzeichen: Minus">−</button>}
      {onNext && <button type="button" className="pad-key pad-key-next pk-next" onClick={onNext} aria-label="nächstes Feld" title="nächstes Feld"><ArrowRight size={26} strokeWidth={2.2} /></button>}
      {action}
      {extra}
    </div>
  );
}

export const isDigitKey = (key: string): key is PadKey => DIGITS.includes(key as PadKey) || key === "0";

/**
 * Ziffernblock als Karte am Feld (Einstellung „Schwebend“): dieselben Tasten und dieselbe Logik wie NumberPad,
 * nur in der Anordnung der Term-Karte (Ziffern 3×4 links, rechts Vorzeichen, nächstes Feld, Prüfen).
 */
export function NumberCardPad({ decimal, signed = false, disabled = false, onKey, onNext, action }: {
  decimal: boolean;
  signed?: boolean;
  disabled?: boolean;
  onKey: (key: PadKey) => void;
  onNext?: () => void;
  action?: ReactNode;
}) {
  const digit = (n: string) => <button key={n} type="button" className="pad-key" onClick={() => onKey(n as PadKey)} disabled={disabled}>{n}</button>;
  const rows = (signed ? 1 : 0) + (onNext ? 1 : 0);
  const goRow: CSSProperties = { gridRow: `${rows + 1} / span ${4 - rows}` };
  return (
    <div className="tpad in-card np-card" role="group" aria-label="Ziffernblock">
      <div className="tp-grp tp-digits">
        {["7", "8", "9", "4", "5", "6", "1", "2", "3"].map(digit)}
        {decimal
          ? <button type="button" className="pad-key" onClick={() => onKey(",")} disabled={disabled} aria-label="Komma">,</button>
          : <span className="pad-spacer" aria-hidden="true" />}
        {digit("0")}
        <button type="button" className="pad-key pad-key-back" onClick={() => onKey("back")} disabled={disabled} aria-label="Löschen"><Delete size={24} strokeWidth={2.2} /></button>
      </div>
      <div className="tp-grp tp-ops np-ops" style={{ gridTemplateColumns: "1fr", flex: "2 1 0" }}>
        {signed && <button type="button" className="pad-key op" onClick={() => onKey("minus")} disabled={disabled} aria-label="Vorzeichen: Minus">−</button>}
        {onNext && <button type="button" className="pad-key pad-key-next" onClick={onNext} aria-label="nächstes Feld" title="nächstes Feld"><ArrowRight size={24} strokeWidth={2.2} /></button>}
        {action && <div className="tp-go" style={goRow}>{action}</div>}
      </div>
    </div>
  );
}
