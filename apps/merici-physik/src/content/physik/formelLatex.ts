// Formeln der Physik als LaTeX (MathLive-Feld und gesetzte Anzeige) und zurück in den Klartext, den umstellen.ts prüft.
// Zeichen wie v₀, E_kin, ρ werden wie in umstellen.ts auf Platzhalter-Großbuchstaben abgebildet, damit die vorhandene Umrechnung der
// Term-Felder (latexTerm.ts: Brüche, Wurzeln, Hochzahlen) sie nicht zerlegt; danach kommen die Zeichen als LaTeX bzw. Klartext zurück.
import { latexToPlain, plainToLatex } from "@schule/luecken/src/ui/content/latexTerm";
import { unitToLatex } from "@schule/luecken/src/content/si";
import { GREEK_LATEX, splitSymbol, symbolLatex, symbolMap } from "./umstellen";

export { symbolLatex };

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Hochzahl nach dem Bruchstrich gehört zum Nenner: „h/t²“ wird zu „h/(t²)“, bevor plainToLatex daraus „\frac{h}{t}^{2}“
 *  macht. Ohne Klammer hängt plainToLatex die Hochzahl an den ganzen Bruch, also (h/t)². */
function nennerMitHochzahl(plain: string): string {
  return plain.replace(
    /\/(\([^()]*\)|[A-Za-zα-ωΑ-Ωµ](?:[₀-₉]+|_[A-Za-z0-9]+)?|\d+(?:,\d+)?)(⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+|\^\([^()]*\)|\^-?\d+)/g,
    (_treffer, atom: string, hoch: string) => `/(${atom}${hoch})`,
  );
}

/** Klartext (Zeichen, Rechenzeichen) in LaTeX für das Feld und die Anzeige */
export function formelToLatex(plain: string, symbols: readonly string[]): string {
  const map = symbolMap(symbols);
  const mapped = map.mapText(plain.replace(/½/g, "(1)/(2)")).text;
  const tex = plainToLatex(nennerMitHochzahl(mapped.replace(/\?/g, "")));
  const byPlace = new Map(symbols.map((s) => [map.place(s), symbolLatex(s)]));
  return tex.replace(/[A-Z]/g, (ch) => byPlace.get(ch) ?? ch);
}

/** LaTeX aus dem MathLive-Feld in Klartext mit den Zeichen der Aufgabe (unbekannte Buchstaben bleiben stehen, die Prüfung meldet sie) */
export function latexToFormel(latex: string, symbols: readonly string[]): string {
  const map = symbolMap(symbols);
  // längste Zeichen (mit Index) zuerst; Befehle wie \frac werden nie zerlegt, weil nur Zeichen der Aufgabe ersetzt werden
  const entries = symbols.map((s) => {
    const { base, sub } = splitSymbol(s);
    const baseRe = [...base].map((c) => (GREEK_LATEX[c] ? `${esc(GREEK_LATEX[c])}(?![a-zA-Z])\\s*` : esc(c))).join("\\s*");
    const subRe = sub ? `\\s*_\\s*(?:\\{\\s*${[...sub].map(esc).join("\\s*")}\\s*\\}|${esc(sub)})` : "(?!\\s*_)";
    return { re: new RegExp(`^(?:${baseRe})${subRe}`), place: map.place(s), len: s.length };
  }).sort((a, b) => b.len - a.len);
  const src = latex.replace(/\\(?:mathsf|mathrm|mathit|textsf|text)\{([^{}]*)\}/g, "$1");
  let out = "";
  for (let i = 0; i < src.length;) {
    const rest = src.slice(i);
    if (src[i] === "\\") {
      const hit = entries.find((e) => e.re.test(rest));
      if (hit) { out += hit.place; i += hit.re.exec(rest)![0].length; continue; }
      const cmd = /^\\([a-zA-Z]+|.)/.exec(rest)![0];
      out += cmd; i += cmd.length; continue;
    }
    const hit = entries.find((e) => e.re.test(rest));
    if (hit) { out += hit.place; i += hit.re.exec(rest)![0].length; continue; }
    out += src[i++];
  }
  const plain = latexToPlain(out);
  const bySymbol = new Map(symbols.map((s) => [map.place(s), s]));
  return plain.replace(/[A-Z]/g, (ch) => bySymbol.get(ch) ?? ch);
}

// ---------------------------------------------------------------------------
// Anzeige: Dollarzeichen im Text, RichText setzt es mit Temml

/** Formel "P = U · I": Seiten einzeln umgerechnet, ":" wird Bruch, "½" ein Bruch */
export function gleichungTex(gleichung: string, symbols: readonly string[] = []): string {
  const all = [...new Set([...symbols, ...zeichenVon(gleichung)])];
  return gleichung.split("=").map((side) => formelToLatex(side.replace(/:/g, "/"), all)).join(" = ");
}
export const gleichungMath = (gleichung: string, symbols: readonly string[] = []) => `$${gleichungTex(gleichung, symbols)}$`;

/** Formelzeichen in einem Formeltext: ein Buchstabe (auch Griechisch) mit Index (v₀, E_kin); Wörter wie sqrt zählen nicht */
export function zeichenVon(text: string): string[] {
  const cleaned = text.replace(/sqrt/g, "");
  return [...new Set(cleaned.match(/[A-Za-zαβγΔδηθλμµρστφωΩ](?:_[A-Za-z0-9]+|[₀-₉]+)?/g) ?? [])];
}

/** Zeichen allein, gesetzt */
export const symbolMath = (symbol: string) => `$${symbolLatex(symbol)}$`;

/** Einheit gesetzt (Bruch statt Schrägstrich, serifenlos wie in UnitMath), ohne Dollarzeichen */
export const einheitTex = (unit: string) => `\\mathsf{${unitToLatex(unit)}}`;

/** Größe mit Einheit; mit symbol "U = 230 V", sonst "230 V". Tausendertrenner („10 000“) wird als „10\,000“ gesetzt,
 *  weil TeX ein gewöhnliches Leerzeichen in der Formel schluckt. */
export function groesseMath(zahl: string, unit: string, symbol?: string): string {
  const texZahl = zahl.replace(",", "{,}").replace(/[ \u00A0\u202F]/g, "\\,");
  return `$${symbol ? `${symbolLatex(symbol)} = ` : ""}${texZahl}${unit ? `\\,${einheitTex(unit)}` : ""}$`;
}
