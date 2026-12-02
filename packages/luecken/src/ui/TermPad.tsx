// Tastenfeld für Termlücken (wie der Ziffernblock unten bzw. rechts angedockt, keine Systemtastatur):
// Ziffern, Komma, Variablen, + − · :, Klammern, ², optional Bruchstrich.
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { INTRO_SIDE_QUERY, useMediaQuery } from "./autoFit";
import "./pad.css";
import { mathItalic } from "./content/mathItalic";
import { ChevronLeft, ChevronRight, Delete } from "lucide-react";
import { profil } from "@schule/kern/src/shared/profil";

/** ein Zeichen des Eingabetexts oder Löschen */
export type TermKey = string;

export const MAX_TERM = 48;

/** Zeichen, die in den Eingabetext dürfen (Variablen kommen dazu) */
const TERM_CHARS = new Set(["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", ",", "+", "-", "·", ":", "/", "(", ")", "²"]);

const SUPER = "⁰¹²³⁴⁵⁶⁷⁸⁹";

export function applyTermKey(raw: string, key: TermKey, vars: readonly string[], fraction: boolean, equation = false, powers = false, exp = false, ln = false): string {
  if (key === "back") return raw.slice(0, -1);
  if (raw.length >= MAX_TERM) return raw;
  // Exponenten-Taste: „^“ wartet auf den Exponenten; Ziffern (auch mehrere) und ein Minus davor werden hochgestellt
  // (x, xⁿ, 1, 2 → x¹²; xⁿ, −, 2 → x⁻²). Jede andere Taste beendet den Exponenten und wird normal eingetragen.
  // Hardware-Tastatur: „^“ wirkt wie die Taste xⁿ (ohne diese Taste nur für ² – „^2“), „²“ „³“ … (Unicode) sind Exponenten
  if (raw.endsWith("^")) {
    const digit = /^\d$/.test(key) ? Number(key) : key.length === 1 ? SUPER.indexOf(key) : -1;
    if (digit >= 0) {
      if (powers || digit === 2) return raw.slice(0, -1) + SUPER[digit];
      return raw.slice(0, -1);
    }
    if (powers && key === "-") return raw.slice(0, -1) + "⁻";
    if (key === "^") return raw;
    return applyTermKey(raw.slice(0, -1), key, vars, fraction, equation, powers, exp, ln);
  }
  if (powers && key.length === 1 && SUPER.includes(key) && key !== "²" && /[\da-zπ)⁰¹²³⁴⁵⁶⁷⁸⁹]$/.test(raw)) return raw + key;
  if (powers) {
    if (raw.endsWith("⁻") && /^\d$/.test(key)) return raw + SUPER[Number(key)];
    // weitere Ziffer direkt hinter einem Exponenten gehört zum Exponenten (x² 3 → x²³)
    if (/^\d$/.test(key) && /[⁰¹²³⁴⁵⁶⁷⁸⁹]$/.test(raw)) return raw + SUPER[Number(key)];
  }
  // Funktionstasten: „sin“/„cos“ fügen die öffnende Klammer gleich mit ein, „π“ ist eine Konstante
  // e-Funktion (Klasse 12): „e^“ öffnet den Exponenten als Term „e^(“, der mit „)“ schließt; „ln“ fügt „ln(“ ein
  if (key === "e^") return exp && raw.length + 3 <= MAX_TERM ? raw + "e^(" : raw;
  if (key === "ln") return ln && raw.length + 3 <= MAX_TERM ? raw + "ln(" : raw;
  // Hardware-Tastatur „e“, „^“ bzw. „l“, „n“, „(“ hinter bereits eingefügtem „e^(“ / „ln(“ nicht doppeln
  if (exp && raw.endsWith("e^(") && (key === "^" || key === "²" || key === "(")) return raw;
  if (ln && raw.endsWith("ln(") && (key === "(" || (key === "n" && !vars.includes("n")))) return raw;
  if (key === "sin" || key === "cos") return raw.length + 4 > MAX_TERM ? raw : raw + key + "(";
  if (key === "π") return raw + "π";
  if (key === "^") return /[\da-zπ)²³⁰¹⁴⁵⁶⁷⁸⁹]$/.test(raw) ? raw + "^" : raw;
  if (key === "/" && !fraction) return raw;
  if (key === "=") return equation && !raw.includes("=") ? raw + "=" : raw;
  if (TERM_CHARS.has(key) || vars.includes(key) || key === "√") return raw + key;
  return raw;
}

/** Funktionswörter auf der Hardware-Tastatur: „sqrt“ → √, „pi“ → π, „sin“/„cos“ – nur, wenn die Aufgabe die Taste hat */
const KEYBOARD_WORDS: readonly { word: string; key: TermKey; needs: "roots" | "pi" | "trig" }[] = [
  { word: "sqrt", key: "√", needs: "roots" },
  { word: "pi", key: "π", needs: "pi" },
  { word: "sin", key: "sin", needs: "trig" },
  { word: "cos", key: "cos", needs: "trig" },
];

/** bisher getippte Buchstaben eines Funktionsworts; inserted = Buchstabe kam als Variable ins Feld (wird wieder gelöscht) */
export type WordBuffer = readonly { ch: string; inserted: boolean }[];

/**
 * Hardware-Tastatur: Buchstabe zum Funktionswort hinzufügen. Ist das Wort fertig, liefert done die Taste und wie viele
 * schon eingetragene Variablen-Buchstaben vorher gelöscht werden („p“ als Variable, dann „i“ → p löschen, π eintragen).
 */
export function keyboardWord(buffer: WordBuffer, key: string, inserted: boolean, avail: { roots?: boolean; pi?: boolean; trig?: boolean }): { buffer: WordBuffer; done?: { key: TermKey; erase: number } } {
  if (!/^[a-z]$/i.test(key)) return { buffer: [] };
  const words = KEYBOARD_WORDS.filter((item) => avail[item.needs]);
  for (const start of [buffer, []]) {
    const next = [...start, { ch: key.toLowerCase(), inserted }];
    const typed = next.map((item) => item.ch).join("");
    const done = words.find((item) => item.word === typed);
    if (done) return { buffer: [], done: { key: done.key, erase: start.filter((item) => item.inserted).length } };
    if (words.some((item) => item.word.startsWith(typed))) return { buffer: next };
  }
  return { buffer: [] };
}

/** Hardware-Tastatur → Taste (null = nicht für Terme) */
export function termKeyFromKeyboard(key: string, vars: readonly string[], fraction: boolean, equation = false, powers = false, exp = false, ln = false, colonFraction = false): TermKey | null {
  if (/^\d$/.test(key)) return key;
  if (exp && key === "e" && !vars.includes("e")) return "e^";
  if (ln && key === "l" && !vars.includes("l")) return "ln";
  if (key === "=" && equation) return "=";
  if (key === "," || key === ".") return ",";
  if (key === "+") return "+";
  if (key === "-" || key === "−") return "-";
  if (key === "*" || key === "·") return "·";
  // Feld mit Bruch-Taste: „:“ wie „/“ ein gestapelter Bruch (sonst bleibt „:“ das Divisionszeichen)
  if (key === ":") return colonFraction && fraction ? "/" : ":";
  if (key === "/") return fraction ? "/" : ":";
  if (key === "(" || key === ")") return key;
  if (key === "^") return "^";
  if (key === "²") return "²";
  if (powers && key.length === 1 && SUPER.includes(key)) return key;
  if (key === "Backspace" || key === "Delete") return "back";
  // Groß-/Kleinschreibung zählt (a ≠ A); nur wenn es den Buchstaben in der anderen Schreibung allein gibt, wird er genommen
  if (key.length === 1 && vars.includes(key)) return key;
  const other = key.length === 1 ? (key === key.toLowerCase() ? key.toUpperCase() : key.toLowerCase()) : "";
  if (other && vars.includes(other) && !vars.includes(key)) return other;
  return null;
}

/**
 * Cursor-Tasten „‹“ „›“ (Taste "left"/"right"): einmal tippen = ein Zeichen, gedrückt halten = weiterlaufen.
 * Auf dem Handy der Weg, den Cursor ohne Tastatur zu bewegen (Tippen ins Feld setzt ihn direkt).
 */
export function CaretKey({ dir, onKey, disabled = false, style, cls = "" }: { dir: "left" | "right"; onKey: (key: TermKey) => void; disabled?: boolean; style?: CSSProperties; cls?: string }) {
  const timer = useRef<number | null>(null);
  const fired = useRef(false);
  const stop = () => { if (timer.current !== null) { window.clearTimeout(timer.current); timer.current = null; } };
  const repeat = (delay: number) => { timer.current = window.setTimeout(() => { onKey(dir); repeat(70); }, delay); };
  const Icon = dir === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      className={"pad-key pk-caret " + cls}
      style={style}
      disabled={disabled}
      aria-label={dir === "left" ? "Cursor nach links" : "Cursor nach rechts"}
      title={dir === "left" ? "Cursor nach links" : "Cursor nach rechts"}
      onPointerDown={(event) => { if (event.button !== 0) return; fired.current = true; onKey(dir); stop(); repeat(380); }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(event) => event.preventDefault()}
      // Tastatur (Enter/Leertaste) bzw. Bildschirmleser: click ohne vorheriges pointerdown
      onClick={() => { if (!fired.current) onKey(dir); fired.current = false; }}
    >
      <Icon size={26} strokeWidth={2.6} aria-hidden="true" />
    </button>
  );
}

/** Anordnung des Tastenfelds für Terme (Einstellung „Tastenfeld“): Kompakt-Block oder Zwei Ebenen. Schwebend ist ein Rahmen darum (FloatingPad). */
export type TermPadLayout = "block" | "layers";

interface KeyDef { value: string; label: string; aria: string; cls: string }

const sideKey = (value: string, aria: string, cls: string, label = value): KeyDef => ({ value, label, aria, cls });

/** Sondertasten der Aufgabe nach Häufigkeit: = ² xⁿ √ / sin cos π eˣ ln (alle Tasten, die die Aufgabe braucht) */
function specialKeys(o: { square: boolean; powers: boolean; roots: boolean; fraction: boolean; equation: boolean; trig: boolean; pi: boolean; exp: boolean; ln: boolean }): KeyDef[] {
  const list: KeyDef[] = [];
  if (o.equation) list.push(sideKey("=", "ist gleich", "op"));
  if (o.square) list.push(sideKey("²", "Quadrat", "op"));
  if (o.powers) list.push(sideKey("^", "Hochzahl", "op pk-pow", "xⁿ"));
  if (o.roots) list.push(sideKey("√", "Wurzel", "op pk-rootkey"));
  if (o.fraction) list.push(sideKey("/", "Bruch", "op"));
  if (o.trig) { list.push(sideKey("sin", "Sinus", "op pk-fn")); list.push(sideKey("cos", "Kosinus", "op pk-fn")); }
  if (o.pi) list.push(sideKey("π", "Kreiszahl Pi", "op pk-fn pk-pi"));
  if (o.exp) list.push(sideKey("e^", "e hoch (Exponent als Term, mit Klammer zu abschließen)", "op pk-fn pk-e", "eˣ"));
  if (o.ln) list.push(sideKey("ln", "natürlicher Logarithmus", "op pk-fn"));
  return list.map((k) => ({ ...k, cls: k.cls + " sp" }));
}

/** Tasten mit Vorlage zeigen ihr Bild mit gestricheltem Platzhalter: Bruch ⬚/⬚, Quadrat ⬚², Hochzahl ⬚ mit Exponent-Kästchen, Wurzel √⬚ */
function keyIcon(def: KeyDef): ReactNode {
  switch (def.value) {
    case "/": return (
      <svg className="pk-svg" viewBox="0 0 30 26" aria-hidden="true">
        <rect className="pk-box" x="9" y="0.5" width="12" height="9.5" rx="1.5" />
        <path className="pk-line" d="M3.5 13 L26.5 13" />
        <rect className="pk-box" x="9" y="16" width="12" height="9.5" rx="1.5" />
      </svg>
    );
    // als SVG mit festen Abständen: Hochzahl deutlich rechts oben neben dem Kästchen, Wurzel als eine durchgehende Linie
    case "²": return (
      <svg className="pk-svg" viewBox="0 0 30 26" aria-hidden="true">
        <rect className="pk-box" x="2" y="9" width="15" height="15" rx="2" />
        <text x="20" y="11" className="pk-sup">2</text>
      </svg>
    );
    case "^": return (
      <svg className="pk-svg" viewBox="0 0 30 26" aria-hidden="true">
        <rect className="pk-box" x="2" y="9" width="15" height="15" rx="2" />
        <rect className="pk-box small" x="20" y="2" width="8" height="8" rx="1.5" />
      </svg>
    );
    case "√": return (
      <svg className="pk-svg" viewBox="0 0 34 26" aria-hidden="true">
        <path className="pk-line" d="M1.5 15 L5 13 L9.5 24 L15 2.5 L32.5 2.5" />
        <rect className="pk-box" x="16.5" y="7.5" width="14" height="14" rx="2" />
      </svg>
    );
    default: return def.label;
  }
}

const OPS: KeyDef[] = [sideKey("+", "plus", "op"), sideKey("-", "minus", "op", "−"), sideKey("·", "mal", "op"), sideKey(":", "geteilt durch", "op")];
const PARENS: KeyDef[] = [sideKey("(", "Klammer auf", "op"), sideKey(")", "Klammer zu", "op")];

const LAYER_STORE = `${profil.storage.dash}-pad-layer`;
let layerMemory: "A" | "B" = (() => { try { return localStorage.getItem(LAYER_STORE) === "B" ? "B" : "A"; } catch { return "A"; } })();

export function TermPad({ vars, fraction = false, square = true, equation = false, powers = false, roots = false, trig = false, pi = false, exp = false, ln = false, disabled = false, layout = "block", card = false, onKey, action }: {
  vars: readonly string[];
  fraction?: boolean;
  /** Quadrat-Taste „²“ (Standard: ja) */
  square?: boolean;
  /** Exponenten-Taste „xⁿ“ */
  powers?: boolean;
  /** Wurzel-Taste „√“ */
  roots?: boolean;
  /** Funktionstasten „sin“ und „cos“ */
  trig?: boolean;
  /** Konstante „π“ */
  pi?: boolean;
  /** Taste „eˣ“ (e^( … )) */
  exp?: boolean;
  /** Taste „ln“ */
  ln?: boolean;
  /** Gleichheitszeichen-Taste (Gleichungslücke) */
  equation?: boolean;
  disabled?: boolean;
  /** Anordnung (Einstellung „Tastenfeld“); im Querformat ab 900 px ist der Block flach (zwei Reihen), Ebenen sind dort unnötig */
  layout?: TermPadLayout;
  /** als Karte am Feld (schwebend): immer die kompakte Hochformat-Anordnung */
  card?: boolean;
  onKey: (key: TermKey) => void;
  /** Hauptknopf („Weiter“/„Prüfen“) im Tastenfeld */
  action?: ReactNode;
}) {
  const wide = useMediaQuery(INTRO_SIDE_QUERY);
  const letters: KeyDef[] = vars.slice(0, 4).map((v) => sideKey(v, "Variable " + v, "var", mathItalic(v)));
  const specials = specialKeys({ square, powers, roots, fraction, equation, trig, pi, exp, ln });
  const [layer, setLayerState] = useState<"A" | "B">(layerMemory);
  const setLayer = (next: "A" | "B") => { layerMemory = next; try { localStorage.setItem(LAYER_STORE, next); } catch { /* egal */ } setLayerState(next); };

  const btn = (def: KeyDef, extra?: { style?: CSSProperties; cls?: string; after?: () => void }) => (
    <button key={def.value} type="button" className={"pad-key " + def.cls + (extra?.cls ? " " + extra.cls : "")} style={extra?.style}
      onClick={() => { onKey(def.value); extra?.after?.(); }} disabled={disabled} aria-label={def.aria}>
      {keyIcon(def)}
    </button>
  );
  const digit = (n: number, order: number) => btn(sideKey(String(n), String(n), ""), { style: { "--lo": order } as CSSProperties });
  const comma = btn(sideKey(",", "Komma", ""), { style: { "--lo": 11 } as CSSProperties });
  const back = (style?: CSSProperties) => (
    <button key="back" type="button" className="pad-key pad-key-back" style={{ "--lo": 12, ...style } as CSSProperties} onClick={() => onKey("back")} disabled={disabled} aria-label="Löschen"><Delete size={24} strokeWidth={2.2} /></button>
  );
  const go = (style: CSSProperties) => action ? <div className="tp-go" style={style}>{action}</div> : null;
  const label = "Tastenfeld für Terme";

  // ---- Zwei Ebenen (Hochformat, Handy, Seitenleiste): Grundebene mit Ziffern, Rechenzeichen und Variablen; zweite Ebene mit den Sondertasten
  if (layout === "layers" && !wide) {
    // höchstens 4 Sondertasten: keine Ebene nötig, sie stehen in einer eigenen Spalte neben den Variablen
    // Cursor-Tasten ‹ › in freie Zellen der Spalten 6/7 – sonst auf die zweite Ebene
    const free = (4 - Math.min(4, letters.length)) + (4 - specials.length);
    const single = specials.length <= 4 && free >= 2;
    const inA = single ? letters : letters.slice(0, 3);
    const inB = single ? [] : [...letters.slice(3), ...specials];
    const freeCells = single ? [...[1, 2, 3, 4].filter((row) => row > inA.length).map((row) => [6, row]), ...[1, 2, 3, 4].filter((row) => row > specials.length).map((row) => [7, row])] : [];
    // nebeneinander unten rechts, wenn beide Zellen frei sind, sonst die letzten beiden freien
    const caretCells = freeCells.some(([c, r]) => c === 6 && r === 4) && freeCells.some(([c, r]) => c === 7 && r === 4) ? [[6, 4], [7, 4]] : freeCells.slice(-2);
    const cols = single ? 7 : 6;
    const place = (col: number, row: number, span = 1): CSSProperties => ({ gridColumn: span > 1 ? `${col} / span ${span}` : col, gridRow: row });
    const grid: CSSProperties = { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` };
    // Tasten, hinter denen ein Exponent bzw. ein Argument folgt (xⁿ, eˣ, ln, sin, cos): zurück zu den Ziffern
    const pressB = (key: KeyDef) => btn(key, { after: ["^", "e^", "ln", "sin", "cos"].includes(key.value) ? () => setLayer("A") : undefined });
    return (
      <div className={"tpad tp-layers" + (card ? " in-card" : "")} role="group" aria-label={label}>
        <div className="tp-lgrid" style={grid}>
          {(single || layer === "A") ? (
            <>
              {[7, 8, 9, 4, 5, 6, 1, 2, 3].map((n, i) => <span key={n} style={place((i % 3) + 1, Math.floor(i / 3) + 1)} className="tp-cell">{digit(n, n)}</span>)}
              {[...OPS, ...PARENS].map((k, i) => <span key={k.value} style={place(4 + (i % 2), Math.floor(i / 2) + 1)} className="tp-cell">{btn(k)}</span>)}
              {inA.map((k, i) => <span key={k.value} style={place(6, i + 1)} className="tp-cell">{btn(k)}</span>)}
              {single && specials.map((k, i) => <span key={k.value} style={place(7, i + 1)} className="tp-cell">{btn(k)}</span>)}
              {single && (["left", "right"] as const).map((dir, i) => { const [col, row] = caretCells[i]; return <span key={dir} style={place(col, row)} className="tp-cell"><CaretKey dir={dir} onKey={onKey} disabled={disabled} /></span>; })}
              <span style={place(1, 4)} className="tp-cell">{comma}</span>
              <span style={place(2, 4)} className="tp-cell">{digit(0, 10)}</span>
            </>
          ) : (
            <>
              {inB.map((k, i) => <span key={k.value} style={place((i % 6) + 1, Math.floor(i / 6) + 1)} className="tp-cell">{pressB(k)}</span>)}
              {(["left", "right"] as const).map((dir, i) => <span key={dir} style={place(1 + i, 4)} className="tp-cell"><CaretKey dir={dir} onKey={onKey} disabled={disabled} /></span>)}
            </>
          )}
          <span style={place(3, 4)} className="tp-cell">{back()}</span>
          {!single && (
            <span style={place(4, 4)} className="tp-cell">
              <button type="button" className="pad-key tp-toggle" onClick={() => setLayer(layer === "A" ? "B" : "A")} aria-label={layer === "A" ? "Sondertasten einblenden" : "Ziffern einblenden"} aria-pressed={layer === "B"}>
                {layer === "A" ? inB.slice(0, 2).map((k) => k.label).join(" ") : "123"}
              </button>
            </span>
          )}
          {go(single ? place(4, 4, 2) : place(5, 4, 2))}
        </div>
      </div>
    );
  }

  // ---- Kompakt-Block: Ziffern 3×4 | Rechenzeichen, Klammern, Prüfen | Variablen und Sondertasten als Spalten. Breit-Querformat: zwei flache Reihen.
  const side = [...letters, ...specials];
  // Cursor-Tasten ‹ › am Ende der Seitenspalte(n)
  const c4 = Math.max(1, Math.ceil((side.length + 2) / 4));
  const c2 = Math.max(1, Math.ceil((side.length + 2) / 2));
  return (
    <div className={"tpad tp-block" + (card ? " in-card" : "") + (c4 > 1 ? " tp-c4" : "") + (c2 > 1 ? " tp-c2" : "")} style={{ "--c4": c4, "--c2": c2 } as CSSProperties} role="group" aria-label={label}>
      <div className="tp-grp tp-digits">
        {[7, 8, 9, 4, 5, 6, 1, 2, 3].map((n) => digit(n, n))}
        {comma}
        {digit(0, 10)}
        {back()}
      </div>
      <div className="tp-grp tp-ops">
        {[...OPS, ...PARENS].map((k) => btn(k))}
        {go({})}
      </div>
      <div className="tp-grp tp-side">
        {side.map((k) => btn(k))}
        {/* ‹ › immer nebeneinander in der letzten Reihe (bei nur einer Seitenspalte übereinander) */}
        <CaretKey dir="left" onKey={onKey} disabled={disabled} cls="tp-caret-l" />
        <CaretKey dir="right" onKey={onKey} disabled={disabled} cls="tp-caret-r" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Intervall-Feld (IntervalGap): Ziffern, Komma, −, ∞, Semikolon, [ ], optional ( ), ∪, ℝ, ∖ { }

export interface IntervalKeys { union?: boolean; reals?: boolean; round?: boolean }

const INTERVAL_CHARS = new Set(["[", "]", "(", ")", ";", "∞", "∪", "ℝ", "∖", "{", "}"]);

export function applyIntervalKey(raw: string, key: TermKey, keys: IntervalKeys = {}): string {
  if (key === "back") return raw.slice(0, -1);
  if (raw.length >= MAX_TERM) return raw;
  if (/^\d$/.test(key)) return raw + key;
  // Komma nur hinter einer Ziffer, Minus nur am Anfang einer Grenze
  if (key === ",") return /\d$/.test(raw) ? raw + "," : raw;
  if (key === "-") return raw === "" || /[\[\](;{∪]$/.test(raw) ? raw + "-" : raw;
  if ((key === "(" || key === ")") && !keys.round) return raw;
  if (key === "∪" && !keys.union) return raw;
  if ((key === "ℝ" || key === "∖" || key === "{" || key === "}") && !keys.reals) return raw;
  return INTERVAL_CHARS.has(key) ? raw + key : raw;
}

/** Hardware-Tastatur → Taste (null = nicht für Intervalle) */
export function intervalKeyFromKeyboard(key: string): TermKey | null {
  if (/^\d$/.test(key)) return key;
  if (key === "," || key === ".") return ",";
  if (key === "-" || key === "−") return "-";
  if (key === ";") return ";";
  if ("[]".includes(key) && key.length === 1) return key;
  if ((key === "(" || key === ")")) return key;
  if (key === "{" || key === "}") return key;
  if (key === "Backspace" || key === "Delete") return "back";
  return null;
}

export function IntervalPad({ union = false, reals = false, round = false, disabled = false, onKey, action }: IntervalKeys & {
  disabled?: boolean;
  onKey: (key: TermKey) => void;
  action?: ReactNode;
}) {
  const key = (value: string, label: string, className = "op") => (
    <button key={value} type="button" className={"pad-key " + className} onClick={() => onKey(value)} disabled={disabled} aria-label={label}>
      {value === "-" ? "−" : value}
    </button>
  );
  return (
    <div className="number-pad term-pad interval-pad" role="group" aria-label="Tastenfeld für Intervalle">
      {["7", "8", "9"].map((d) => key(d, d, ""))}
      {key("[", "eckige Klammer auf")}{key("]", "eckige Klammer zu")}
      {round && key("(", "runde Klammer auf")}{round && key(")", "runde Klammer zu")}
      {key(";", "Semikolon")}
      {["4", "5", "6"].map((d) => key(d, d, ""))}
      {key("∞", "unendlich")}{key("-", "minus")}{key(",", "Komma", "")}
      {union && key("∪", "Vereinigung")}
      {["1", "2", "3"].map((d) => key(d, d, ""))}
      {reals && key("ℝ", "alle reellen Zahlen")}{reals && key("∖", "ohne")}{reals && key("{", "Mengenklammer auf")}{reals && key("}", "Mengenklammer zu")}
      {key("0", "0", "")}
      <button type="button" className="pad-key pad-key-back" onClick={() => onKey("back")} disabled={disabled} aria-label="Löschen"><Delete size={26} strokeWidth={2.2} /></button>
      <CaretKey dir="left" onKey={onKey} disabled={disabled} />
      <CaretKey dir="right" onKey={onKey} disabled={disabled} />
      {action}
    </div>
  );
}
