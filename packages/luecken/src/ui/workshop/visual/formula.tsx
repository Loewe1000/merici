// Formel-Eingabe in der Schreibweise der Vorlage (TeX oder Typst) mit Live-Vorschau (Platzhalter mit Beispielwerten gefüllt).
import { useMemo } from "react";
import { renderMath } from "../../../content/math";
import { NotationError, convertFormula } from "../../../content/workshop/notation";
import { PlaceholderText } from "./PlaceholderText";
import { filledText, useEd } from "./util";

export const notationName = (n: "tex" | "typst" | undefined) => (n === "typst" ? "Typst" : "TeX");
/** Lückenmarke in der Schreibweise der Vorlage */
export const slotToken = (n: "tex" | "typst" | undefined, index: number) => (n === "typst" ? `slot(${index})` : `\\slot{${index}}`);
/** Lücken-Nummern in der Formel (in Reihenfolge des Auftretens) */
export const slotIndexes = (source: string): number[] => [...source.matchAll(/\\slot\{(\d+)\}|slot\(\s*(\d+)\s*\)/g)].map((m) => Number(m[1] ?? m[2]));
/** Lücke k entfernen und höhere Nummern nachrücken */
export function dropSlot(source: string, k: number): string {
  return source
    .replace(/\\slot\{(\d+)\}/g, (_, n: string) => (Number(n) === k ? "" : Number(n) > k ? `\\slot{${Number(n) - 1}}` : `\\slot{${n}}`))
    .replace(/slot\(\s*(\d+)\s*\)/g, (_, n: string) => (Number(n) === k ? "" : Number(n) > k ? `slot(${Number(n) - 1})` : `slot(${n})`));
}

/** Neue Lücke in die Formel einsetzen: an der Cursorposition (am Ende, wenn keine bekannt) – und nicht doppelt, wenn die Marke schon getippt ist */
export function withNewSlot(tex: string, notation: "tex" | "typst" | undefined, count: number, caret: number | null): string {
  if (slotIndexes(tex).includes(count)) return tex;
  const at = Math.max(0, Math.min(caret ?? tex.length, tex.length));
  return tex.slice(0, at) + slotToken(notation, count) + tex.slice(at);
}

/** Lücken, die die Formel nennt, aber nicht angelegt sind (missing), und angelegte, die in der Formel fehlen (unused) */
export function slotHealth(tex: string, count: number): { missing: number[]; unused: number[] } {
  const used = new Set(slotIndexes(tex));
  return { missing: [...used].filter((n) => n >= count).sort((a, b) => a - b), unused: Array.from({ length: count }, (_, k) => k).filter((k) => !used.has(k)) };
}

/** Fehlertext des Formelsetzers (englisch, mit Ort) in verständliches Deutsch */
export function formulaErrorText(error: unknown): string {
  if (error instanceof NotationError) return error.message;
  const raw = String((error as Error)?.message ?? error).split("\n").find((l) => l.trim()) ?? "";
  const msg = raw.trim();
  let m: RegExpExecArray | null;
  if ((m = /expected '(.+?)' at end of input/.exec(msg))) return m[1] === "}" ? "Eine geschweifte Klammer { wird nicht geschlossen. Es fehlt ein }." : `Die Formel ist nicht zu Ende geschrieben. Es fehlt „${m[1]}“.`;
  if ((m = /Unsupported function name: (\S+)/.exec(msg))) return `Den Befehl ${m[1]} kennt die Formel nicht (Tippfehler?).`;
  if (/Double superscript/.test(msg)) return "Zwei Hochzahlen an einem Zeichen. Setze Klammern, z. B. x^{2}.";
  if (/Double subscript/.test(msg)) return "Zwei tiefgestellte Zeichen an einem Zeichen. Setze Klammern, z. B. a_{1}.";
  if (/Expected 'EOF', got '\}'/.test(msg)) return "Eine schließende Klammer } ist zu viel.";
  if (/Expected '\}', got 'EOF'/.test(msg)) return "Eine geschweifte Klammer { wird nicht geschlossen. Es fehlt ein }.";
  if (/Expected '\\right'/.test(msg)) return "Zu \\left gehört ein \\right.";
  if (/Expected 'EOF', got '\\right'/.test(msg)) return "Ein \\right steht ohne \\left davor.";
  if ((m = /Expected 'EOF', got '(.+?)'/.exec(msg))) return `Unerwartetes Zeichen „${m[1]}“. Vermutlich fehlt ein Klammerzeichen oder es steht eines zu viel.`;
  if (/Expected & or/.test(msg)) return "Eine Matrix oder Tabelle ist nicht abgeschlossen (\\end fehlt).";
  if (/Cannot read properties of null|undefined/.test(msg)) return "Die Formel ist unvollständig, nach ^ oder _ fehlt etwas.";
  if ((m = /Can't use function '(.+?)' in math mode/.exec(msg))) return `Das Zeichen „${m[1]}“ gehört nicht in eine Formel.`;
  if (/Undefined control sequence/.test(msg)) return "Ein Befehl in der Formel ist unbekannt.";
  return "Die Formel lässt sich nicht darstellen. Prüfe Klammern und Befehle.";
}

/** Text für \text{…}: Sonderzeichen entschärfen */
const texText = (text: string) => text.replace(/[\\{}$&#%_^~]/g, (c) => ({ "\\": "\\textbackslash{}", "{": "\\{", "}": "\\}", "$": "\\$", "&": "\\&", "#": "\\#", "%": "\\%", "_": "\\_", "^": "\\^{}", "~": "\\~{}" })[c] ?? c);

export function FormulaPreview({ source, display = true }: { source: string; display?: boolean }) {
  const ed = useEd();
  const result = useMemo(() => {
    if (!source.trim()) return { html: "", error: null as string | null };
    try {
      let tex = ed.notation === "typst" ? convertFormula(source, "tex") : source;
      const filled = filledText(tex, ed.env);
      // Ließ sich nicht alles füllen (z. B. kein Beispielwert): jeden Platzhalter einzeln versuchen, Rest als Platzhalter-Chip zeigen
      tex = filled !== null ? filled : tex.replace(/\{\{([^{}]+)\}\}/g, (all, expr: string) => filledText(all, ed.env) ?? `\\boxed{\\text{${texText(expr.trim())}}}`);
      tex = tex.replace(/\\slot\{(\d+)\}/g, "\\boxed{$1}");
      return { html: renderMath(tex, { display, throwOnError: true }), error: null };
    } catch (error) {
      return { html: "", error: formulaErrorText(error) };
    }
  }, [source, ed.notation, ed.env, display]);
  if (result.error) return <span className="wv-err" role="alert">Die Formel lässt sich noch nicht darstellen: {result.error}</span>;
  if (!result.html) return null;
  return <span className="wv-formula" dangerouslySetInnerHTML={{ __html: result.html }} />;
}

/** Eingabefeld für eine Formel samt Vorschau */
export function FormulaField({ value, onChange, label, locked, onCaret, display }: { value: string; onChange: (v: string) => void; label?: string; locked?: boolean; onCaret?: (pos: number) => void; display?: boolean }) {
  const ed = useEd();
  const name = `${label ?? "Formel"} (${notationName(ed.notation)})`;
  return (
    <div className="wv-formula-field">
      <PlaceholderText mono multiline aria-label={name} value={value} onChange={onChange} locked={locked} onCaret={onCaret} placeholder={`Formel in ${notationName(ed.notation)} eingeben …`} />
      {value.trim() ? <FormulaPreview source={value} display={display} /> : <span className="wv-empty-note muted small-print" role="status">Noch leer. Tippe die Formel ein, dann erscheint hier die Vorschau.</span>}
    </div>
  );
}
