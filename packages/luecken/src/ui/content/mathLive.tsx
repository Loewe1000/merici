// Term-Eingabe mit MathLive (<math-field>): Bruch, Wurzel, Hochzahl setzt die Bibliothek wie eine gesetzte Formel.
// Gespeichert wird weiter der Eingabetext („(1)/(2√(x))“, latexTerm.ts) – Prüfung, Protokoll und Auswertung bleiben gleich.
// Eigene Bildschirmtastatur und Menü von MathLive sind aus: Eingaben kommen über unser Tastenfeld (mathFieldKey) und die
// Hardware-Tastatur. Zeichen-Tasten laufen über den Tasten-Handler des Players (erlaubte Variablen, „sqrt“, „pi“ …),
// Cursor-Tasten und Löschen erledigt MathLive selbst. Schriften kommen aus dem eigenen Build (kein CDN).
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { MathfieldElement } from "mathlive";
import { latexToPlain, plainToLatex } from "./latexTerm";
import "./mathLive.css";

type MathLiveModule = typeof import("mathlive");

let loaded: MathLiveModule | null = null;
let loading: Promise<MathLiveModule> | null = null;

/** MathLive erst laden, wenn ein Term-Feld gebraucht wird (eigener Chunk, ca. 800 kB) */
export function loadMathLive(): Promise<MathLiveModule> {
  loading ??= Promise.all([import("mathlive"), import("mathlive/fonts.css"), import("mathlive/static.css")]).then(([ml]) => {
    const { MathfieldElement: MF } = ml;
    // Schriften lädt fonts.css aus dem Build; MathLive selbst lädt nichts nach, keine Töne
    MF.fontsDirectory = null;
    MF.soundsDirectory = null;
    MF.keypressSound = null;
    MF.plonkSound = null;
    MF.decimalSeparator = ",";
    loaded = ml;
    return ml;
  });
  return loading;
}

export function useMathLive(): MathLiveModule | null {
  const [ml, setMl] = useState(loaded);
  useEffect(() => {
    if (ml) return;
    let alive = true;
    void loadMathLive().then((mod) => { if (alive) setMl(mod); });
    return () => { alive = false; };
  }, [ml]);
  return ml;
}

/** serifenlos wie die übrigen Formeln: LaTeX-eigenes \mathsf statt Schrift-Überschreibung per CSS */
const sans = (latex: string) => (latex ? `\\mathsf{${latex}}` : "");

/** bearbeitbare Felder je Lücke (Index im Schritt) – für das Tastenfeld */
const fields = new Map<number, MathfieldElement>();
export const mathFieldAt = (index: number): MathfieldElement | undefined => fields.get(index);

/** Eingabetext des Felds */
export const mathFieldText = (field: MathfieldElement): string => latexToPlain(field.getValue("latex"));

/**
 * Taste des Tastenfelds (TermKey) im Feld ausführen. erase = so viele Zeichen vorher löschen (Funktionswort auf der
 * Hardware-Tastatur: „p“, „i“ → π). false = Taste gibt es hier nicht.
 */
export function mathFieldKey(field: MathfieldElement, key: string, erase = 0): boolean {
  field.focus();
  for (let n = 0; n < erase; n++) field.executeCommand("deleteBackward");
  const placeholder = { selectionMode: "placeholder" as const };
  switch (key) {
    case "left": return field.executeCommand("moveToPreviousChar");
    case "right": return field.executeCommand("moveToNextChar");
    case "back": return field.executeCommand("deleteBackward");
    case "del": return field.executeCommand("deleteForward");
    // Bruch: was direkt vor dem Cursor steht, wird Zähler (wie „/“ in MathLive), sonst leerer Zähler
    case "/": return field.insert("\\frac{#@}{#?}", placeholder);
    case "√": return field.insert("\\sqrt{#?}", placeholder);
    case "^": return field.executeCommand("moveToSuperscript");
    case "²": return field.insert("^{2}");
    case "e^": return field.insert("\\mathrm{e}^{#?}", placeholder);
    case "ln": return field.insert("\\ln(");
    case "sin": case "cos": return field.insert(`\\${key}(`);
    case "π": return field.insert("\\pi");
    case "·": return field.insert("\\cdot");
    case ":": return field.insert(":");
  }
  const sup = "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(key);
  if (sup >= 0) return field.insert(`^{${sup}}`);
  if (key === "⁻") return field.executeCommand("moveToSuperscript") && field.executeCommand(["typedText", "-"]);
  if (key.length === 1) return field.executeCommand(["typedText", key]);
  return false;
}

/**
 * Bearbeitbares Term-Feld. text = Eingabetext (gespeicherte Form), onText bei jeder Änderung. active = Feld hat den
 * Fokus (Tastenfeld schreibt hierher); onMove bei → am Ende bzw. ← am Anfang (nächstes/voriges Feld).
 */
export function MathField({ index, text, active, label, onText, onMove, onFocus, fallback }: {
  index: number;
  text: string;
  active: boolean;
  label: string;
  onText: (text: string) => void;
  onMove: (direction: 1 | -1) => void;
  /** Feld bekommt den Fokus (Tippen/Klicken hinein) → aktiv machen */
  onFocus: () => void;
  fallback: ReactNode;
}) {
  const ml = useMathLive();
  const host = useRef<HTMLSpanElement>(null);
  const field = useRef<MathfieldElement | null>(null);
  const latest = useRef({ onText, onMove, onFocus });
  latest.current = { onText, onMove, onFocus };

  useEffect(() => {
    if (!ml || !host.current) return;
    const mf = new ml.MathfieldElement();
    // Einstellungen erst, wenn das Feld im Dokument hängt (sonst „Mathfield not mounted“)
    host.current.replaceChildren(mf);
    mf.mathVirtualKeyboardPolicy = "manual";
    mf.menuItems = [];
    mf.smartFence = false;
    // nach einer Ziffer in der Hochzahl springt der Cursor wieder herunter (x², dann weiter); „-0,5“ bleibt oben bis →
    mf.smartSuperscript = true;
    mf.popoverPolicy = "off";
    mf.environmentPopoverPolicy = "off";
    mf.letterShapeStyle = "upright";
    // neue Zeichen ebenfalls serifenlos (\mathsf)
    mf.onInsertStyle = () => ({ fontFamily: "sans-serif" });
    // Kürzel nur für die Wörter, die es auch auf dem Tastenfeld gibt (der Player entscheidet, ob die Aufgabe sie hat)
    mf.inlineShortcuts = {};
    mf.value = sans(plainToLatex(text));
    mf.setAttribute("aria-label", label);
    const onInput = () => latest.current.onText(mathFieldText(mf));
    const onMoveOut = (event: Event) => {
      const direction = (event as CustomEvent<{ direction: string }>).detail?.direction;
      if (direction === "forward") latest.current.onMove(1);
      else if (direction === "backward") latest.current.onMove(-1);
    };
    // Zeichen, Enter, Tab, Esc: an den Tasten-Handler des Players (wie ohne MathLive); Cursor/Löschen/Strg-Kürzel bleiben bei MathLive
    const forward = (key: string, shiftKey = false) => window.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey, cancelable: true }));
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      // Tottasten (deutsches „^“) und Eingaben während einer Komposition: kommen als compositionend (unten)
      if (event.isComposing || event.key === "Dead" || event.keyCode === 229) return;
      const key = event.key;
      if (key.length !== 1 && key !== "Enter" && key !== "Tab" && key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      forward(key, event.shiftKey);
    };
    // Komposition (Tottaste „^“ + „2“, Akzente, Diktat): nicht an MathLive (das machte aus „^2“ einen LaTeX-Befehl „\2“),
    // sondern Zeichen für Zeichen an den Tasten-Handler wie normale Tasten
    const fromSink = (event: Event) => event.composedPath()[0] !== mf;
    const onComposition = (event: Event) => {
      if (!fromSink(event)) return;
      event.stopImmediatePropagation();
      if (event.type === "compositionend") for (const ch of (event as CompositionEvent).data ?? "") forward(ch);
    };
    // Texteingabe aus dem inneren Eingabeelement (nach einer Komposition) ebenfalls nicht an MathLive; MathLives eigenes
    // „input“ am Feld (Inhalt geändert) bleibt
    const onSinkInput = (event: Event) => { if (fromSink(event)) event.stopImmediatePropagation(); };
    const onFocusIn = () => latest.current.onFocus();
    mf.addEventListener("focus", onFocusIn);
    mf.addEventListener("input", onInput);
    mf.addEventListener("move-out", onMoveOut);
    mf.addEventListener("keydown", onKeyDown, { capture: true });
    for (const type of ["compositionstart", "compositionupdate", "compositionend"]) mf.addEventListener(type, onComposition, { capture: true });
    mf.addEventListener("input", onSinkInput, { capture: true });
    field.current = mf;
    fields.set(index, mf);
    return () => {
      mf.removeEventListener("focus", onFocusIn);
      mf.removeEventListener("input", onInput);
      mf.removeEventListener("move-out", onMoveOut);
      mf.removeEventListener("keydown", onKeyDown, { capture: true });
      for (const type of ["compositionstart", "compositionupdate", "compositionend"]) mf.removeEventListener(type, onComposition, { capture: true });
      mf.removeEventListener("input", onSinkInput, { capture: true });
      if (fields.get(index) === mf) fields.delete(index);
      field.current = null;
      mf.remove();
    };
    // nur beim Laden/Wechsel des Felds neu aufbauen; text/label werden unten nachgeführt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ml, index]);

  // Text von außen geändert (Zurücksetzen, „Nochmal“): Feld nachführen, eigene Eingaben nicht überschreiben
  useEffect(() => {
    const mf = field.current;
    if (mf && mathFieldText(mf) !== text) mf.value = sans(plainToLatex(text));
  }, [text]);
  useEffect(() => { field.current?.setAttribute("aria-label", label); }, [label]);
  useEffect(() => {
    const mf = field.current;
    if (!mf) return;
    if (active && !mf.hasFocus()) mf.focus();
    if (!active && mf.hasFocus()) mf.blur();
  }, [active, ml]);

  // React füllt host nie selbst (das Feld hängt MathLive-seitig darin); bis MathLive geladen ist, steht der Text daneben
  return <>{ml ? null : fallback}<span ref={host} className="ml-host" hidden={!ml} /></>;
}

/** Term als gesetzte Formel (nur Anzeige): eigene Eingabe, Lösung, Fehlerkarte */
export function TermMath({ text, fallback, strike = false }: { text: string; fallback: ReactNode; strike?: boolean }) {
  const ml = useMathLive();
  if (!ml) return <>{fallback}</>;
  // durchgestrichen (eigene falsche Eingabe neben der Lösung): Linie über dem Kasten (CSS-line-through erreicht MathLives
  // Kästen nicht, \cancel/\enclose zeichnet die statische Ausgabe verrutscht)
  const latex = sans(plainToLatex(text));
  // eslint-disable-next-line react/no-danger -- Markup von MathLive aus unserem eigenen Eingabetext
  return <span className={"ml-static" + (strike ? " ml-strike" : "")} dangerouslySetInnerHTML={{ __html: ml.convertLatexToMarkup(latex) }} />;
}
