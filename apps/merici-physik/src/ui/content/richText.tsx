// Textausgabe mit zwei Darstellungs-Hilfen:
// • Periodenstrich: Ziffern mit folgendem kombinierenden Überstrich (U+0305, z. B. „0,1̅6̅“) werden als Ziffern mit
//   CSS-Überstrich gezeigt – durchgehend über zusammenhängende Periodenziffern (sieht in Safari sonst oft schief aus).
// • Brüche „3/4“ und „2 1/3“: im Fließtext als MathML-Bruch (Temml), in Kärtchen/Optionen (fractions = true) als gestapelte Brüche.
// • **fett** in Lösungswegen und Erklärungen als <strong>.
// • Häkchen/Kreuz-Zeichen aus Lösungswegen (U+2713/2714 und U+2717/2718) als kleine SVG-Icons (grün/rot) statt Glyphen.
// • Vektorpfeil „AB⃗“ (U+20D7) als Formel, Lage-Zeichen ∥ ⊥ in Mathe-Schrift (Systemschriften setzen sie oft falsch).
// • formulas: Klartext-Rechnungen als Formel („calc“ = Rechenzeile im Lösungsweg, „text“/true = nur eindeutige Formeln im
//   Fließtext, siehe src/content/formula.ts).
import type { ReactNode } from "react";
import { Check, X } from "lucide-react";
import { MathView, splitMath } from "@schule/luecken/src/ui/content/MathView";
import { formulaParts } from "@schule/luecken/src/content/formula";
import { FormulaParts, useFormulaLenient } from "@schule/luecken/src/ui/content/formulaText";

const OVERLINE = "\u0305";
/** zusammenhängende Ziffern, jede mit Überstrich */
const PERIOD_RE = /(?:\d\u0305)+/g;
/** gemischte Zahl oder Bruch, nicht Teil einer längeren Ziffernfolge oder eines Datums */
const FRACTION_RE = /(?<![\d/,.])(?:(\d+)[ \u00A0\u202F])?(\d+)\/(\d+)(?![\d/]|,\d)/g;

/** Häkchen (U+2713, U+2714) und Kreuze (U+2717, U+2718) */
const MARK_RE = /[\u2713\u2714\u2717\u2718]/g;
const isCheck = (mark: string) => mark === "\u2713" || mark === "\u2714";

/**
 * Vektorpfeil im Fließtext: „a⃗“, „AB⃗“, „n⃗₁“ (kombinierender Pfeil U+20D7) fehlt in vielen Systemschriften bzw. sitzt nur
 * über dem letzten Buchstaben → als Formel (\vec bzw. \overrightarrow, MathML) setzen.
 */
const VEC_RE = /(?<![\p{L}\d])([A-Za-z]{1,3})\u20D7([₀-₉]*)/gu;
/** Lage-Zeichen ∥ ∦ ⊥ und Winkelzeichen ∡ ∢: in der Systemschrift oft nicht vorhanden bzw. winzig (Ersatzschrift) → Mathe-Schrift */
const SYM_RE = /[\u2221\u2222\u2225\u2226\u22A5]+/g;
const SUB_DIGITS = "₀₁₂₃₄₅₆₇₈₉";

function withSymbols(text: string, key: string): ReactNode[] {
  if (!/[\u2221\u2222\u2225\u2226\u22A5]/.test(text)) return [text];
  const out: ReactNode[] = [];
  let last = 0;
  let n = 0;
  for (const match of text.matchAll(SYM_RE)) {
    const start = match.index ?? 0;
    if (start > last) out.push(text.slice(last, start));
    out.push(<span key={`${key}y${n++}`} className="rt-sym">{match[0]}</span>);
    last = start + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function withVectors(text: string, key: string): ReactNode[] {
  if (!text.includes("\u20D7")) return withSymbols(text, key);
  const out: ReactNode[] = [];
  let last = 0;
  let n = 0;
  for (const match of text.matchAll(VEC_RE)) {
    const start = match.index ?? 0;
    if (start > last) out.push(...withSymbols(text.slice(last, start), `${key}v${n}`));
    const name = match[1];
    const sub = [...match[2]].map((ch) => SUB_DIGITS.indexOf(ch)).join("");
    const tex = `${name.length > 1 ? `\\overrightarrow{${name}}` : `\\vec{${name}}`}${sub ? `_{${sub}}` : ""}`;
    out.push(<MathView key={`${key}V${n++}`} tex={tex} inline className="rt-vec" label={`Vektor ${name}${sub}`} />);
    last = start + match[0].length;
  }
  // übrige Pfeile (z. B. hinter einem Wort) bleiben stehen
  if (last < text.length) out.push(...withSymbols(text.slice(last), `${key}w`));
  return out;
}

function withMarks(text: string, key: string): ReactNode[] {
  if (!/[\u2713\u2714\u2717\u2718]/.test(text)) return withVectors(text, key);
  const out: ReactNode[] = [];
  let last = 0;
  let n = 0;
  for (const match of text.matchAll(MARK_RE)) {
    const start = match.index ?? 0;
    if (start > last) out.push(...withVectors(text.slice(last, start), `${key}t${n}`));
    out.push(isCheck(match[0])
      ? <Check key={`${key}m${n++}`} className="rt-mark ok" size="1em" strokeWidth={3} role="img" aria-label="richtig" />
      : <X key={`${key}m${n++}`} className="rt-mark bad" size="1em" strokeWidth={3} role="img" aria-label="falsch" />);
    last = start + 1;
  }
  if (last < text.length) out.push(...withVectors(text.slice(last), `${key}r`));
  return out;
}

/**
 * Bruch im Fließtext: „3/4“, „2 1/3“, „87,5/100“ – nicht in Zellnamen/Formeln („=B2/100“), Datumsangaben („1/2/3“),
 * vor Dezimalzahlen oder Hochzahlen hinter dem Strich („1/2⁵“ ist 1 durch 2⁵)
 */
const TEXT_FRACTION_RE = /(?<![\p{L}\d/,.=])(?:(\d+)[ \u00A0\u202F])?(\d+(?:,\d+)?)\/(\d{1,3}(?:[ \u202F]\d{3})+|\d+)(?![\d/⁰¹²³⁴⁵⁶⁷⁸⁹⁻ⁿ^]|,\d)/gu;
/** Ziffern eines Bruchteils als TeX: Komma, Zifferngruppen „10 000“ */
const texDigits = (digits: string) => digits.replace(",", "{,}").replace(/[ \u202F]/g, "\\,");

/** Brüche aus Ziffern im Fließtext als MathML-Bruch (Temml, Textstil wie \tfrac – die Zeilenhöhe bleibt ruhig) – Aufgabentexte, Tipps, Rückmeldungen, Lösungswege */
function withFractions(text: string, key: string): ReactNode[] {
  if (!text.includes("/")) return withMarks(text, key);
  const out: ReactNode[] = [];
  let last = 0;
  let n = 0;
  for (const match of text.matchAll(TEXT_FRACTION_RE)) {
    const start = match.index ?? 0;
    if (start > last) out.push(...withMarks(text.slice(last, start), `${key}t${n}`));
    out.push(<MathView key={`${key}f${n++}`} tex={`${match[1] ?? ""}\\frac{${texDigits(match[2])}}{${texDigits(match[3])}}`} inline className="rt-frac" />);
    last = start + match[0].length;
  }
  if (last < text.length) out.push(...withMarks(text.slice(last), `${key}r`));
  return out;
}

function withPeriods(text: string, key: string): ReactNode[] {
  if (!text.includes(OVERLINE)) return withFractions(text, key);
  const out: ReactNode[] = [];
  let last = 0;
  let n = 0;
  for (const match of text.matchAll(PERIOD_RE)) {
    const start = match.index ?? 0;
    if (start > last) out.push(...withFractions(text.slice(last, start), `${key}s${n}`));
    const digits = match[0].replaceAll(OVERLINE, "");
    out.push(<span key={`${key}p${n++}`} className="period" aria-label={`Periode ${digits}`}>{digits}</span>);
    last = start + match[0].length;
  }
  if (last < text.length) out.push(...withFractions(text.slice(last).replaceAll(OVERLINE, ""), `${key}e`));
  return out;
}

/** **fett** (Lösungswege, Erklärungen): Stellen zwischen doppelten Sternchen als <strong> */
const BOLD_RE = /\*\*(.+?)\*\*/g;
function withBold(text: string, key: string): ReactNode[] {
  if (!text.includes("**")) return withPeriods(text, key);
  const out: ReactNode[] = [];
  let last = 0;
  let n = 0;
  for (const match of text.matchAll(BOLD_RE)) {
    const start = match.index ?? 0;
    if (start > last) out.push(...withPeriods(text.slice(last, start), `${key}b${n}`));
    out.push(<strong key={`${key}B${n}`}>{withPeriods(match[1], `${key}i${n}`)}</strong>);
    n++;
    last = start + match[0].length;
  }
  if (last < text.length) out.push(...withPeriods(text.slice(last), `${key}z`));
  return out;
}

function StackedFraction({ whole, num, den }: { whole?: string; num: string; den: string }) {
  const body = (
    <span className="frac" role="group" aria-label={`Bruch ${whole ? whole + " ganze und " : ""}${num} durch ${den}`}>
      <span className="frac-num">{num}</span>
      <span className="frac-bar" aria-hidden="true" />
      <span className="frac-den">{den}</span>
    </span>
  );
  if (!whole) return body;
  return <span className="mixed"><span className="mixed-whole">{whole}</span>{body}</span>;
}

/** Text mit Periodenstrich; mit fractions zusätzlich „a/b“ und „n a/b“ als gestapelte Brüche. */
/** Einheiten, die nicht von ihrer Zahl getrennt werden dürfen („5 mm“, „0,5 cm“, „1 Kästchen“, „25 %“) */
const UNIT_RE = /(\d)[ ](?=(?:mm|cm|dm|km|m|mg|g|kg|t|ml|cl|dl|l|hl|h|min|s|€|ct|%|‰|°|ha|Kästchen|Stück|Grad|Uhr|Liter|Meter|Euro|Cent|Minuten?|Sekunden?|Stunden?|Tagen?|Tage|Jahren?|Jahre|Wochen?|Monaten?|Monate)(?![A-Za-zÄÖÜäöüß]))/g;
/** Zifferngruppen „3 470“ zusammenhalten (schmales geschütztes Leerzeichen) */
const GROUP_RE = /(\d) (?=\d{3}(?!\d))/g;

/** Intervall „[−2; 0]“, „]0; 1[“, „[a; ∞[“: nie innen umbrechen (Umbruch nur zwischen Intervallen) */
const INTERVAL_RE = /([[\]])([^\s;[\]]{1,12});\s+([^\s;[\]]{1,12})([[\]])/g;

/** Einzelbuchstabe mit Bindestrich („x-Achse“, „y-Wert“): geschützter Bindestrich, die Variable bricht nicht vom Wort weg */
const LETTER_HYPHEN_RE = /(?<![\p{L}\d])([A-Za-z])-(?=\p{L})/gu;

/** Verhältnis/Maßstab „1 : 50 000“, „2 : 5“: nie am Doppelpunkt umbrechen */
const RATIO_RE = /(\d) : (?=\d)/g;

/** Typografie: geschützte Leerzeichen zwischen Zahl und Einheit, in großen Zahlen, Verhältnissen und in Intervallen */
export const typo = (text: string) => text.replace(GROUP_RE, "$1\u202F").replace(RATIO_RE, "$1\u00A0:\u00A0").replace(UNIT_RE, "$1\u00A0").replace(INTERVAL_RE, "$1$2;\u00A0$3$4").replace(LETTER_HYPHEN_RE, "$1\u2011");

/** Satzzeichen bzw. Wortrest („$x$-Achse“) direkt hinter einer Formel: bleibt an ihr hängen */
const MATH_TAIL = /^(?:[.,:;!?)]+|-\p{L}+)/u;
/** Formel beginnt mit \text{…} (ohne geschachtelte Klammern) */
const LEAD_TEXT = /^\\text\{([^{}]*)\}/;

/** bekannte Einheitenzeichen für Klartext wie „5 m/s“ oder „km/h“ (nur diese werden zum Bruch, nicht „und/oder“) */
const EINHEIT_TXT = "(?:km|dm|cm|mm|µm|m|kg|mg|g|t|ms|min|s|h|kN|mN|N|kJ|MJ|J|kWh|Wh|MW|kW|mW|W|kV|mV|V|mA|kA|A|kΩ|Ω|hPa|Pa|bar|ml|l|L|°C|K|Hz|mol|C)";
const EINHEIT_SLASH_RE = new RegExp(`(\\d\\s?)?(?<![\\p{L}/])(${EINHEIT_TXT}(?:[²³])?)/(${EINHEIT_TXT}(?:[²³])?)(?![\\p{L}/])`, "gu");
const texEinheit = (u: string) => u.replace("²", "^2").replace("³", "^3").replace("µ", "\\mu ");
/** Klartext-Einheit mit Schrägstrich als Bruch (außerhalb von $…$); Physik: Einheiten nie mit Querstrich */
function einheitenAlsBruch(raw: string): string {
  if (!raw.includes("/")) return raw;
  return raw.split(/(\$[^$\n]+\$)/).map((teil) => (teil.startsWith("$") ? teil
    : teil.replace(EINHEIT_SLASH_RE, (m0, zahl: string | undefined, a: string, b: string) => {
      // zwei Einzelbuchstaben (s/t, v/a) sind meist eine Rechnung: nur hinter einer Zahl oder als „m/s“ eine Einheit
      const einzeln = a.replace(/[²³]/, "").length === 1 && b.replace(/[²³]/, "").length === 1;
      if (einzeln && !zahl && !(a === "m" && /^s[²³]?$/.test(b))) return m0;
      return `${zahl ?? ""}$\\mathsf{\\tfrac{${texEinheit(a)}}{${texEinheit(b)}}}$`;
    }))).join("");
}

export function RichText({ text: rawIn, fractions = false, formulas = false }: { text: string | undefined | null; fractions?: boolean; formulas?: boolean | "calc" | "text" }) {
  const raw = rawIn ? einheitenAlsBruch(rawIn) : rawIn;
  const lenient = useFormulaLenient();
  // Klartext-Rechnung als Formel (Rechenzeile: ganze Zeile inkl. $…$-Stücken; Fließtext: nur eindeutige Stellen)
  if (formulas && raw) {
    const mode = formulas === "calc" ? "calc" : "text";
    const parts = mode === "calc" || !raw.includes("$") ? formulaParts(raw, mode, lenient) : null;
    if (parts) return <FormulaParts parts={parts} chain={mode === "calc"} renderText={(text, key) => <RichText key={key} text={text} fractions={fractions} formulas={mode === "calc" ? "text" : false} />} />;
  }
  // $…$ = Formel (TeX-Teilmenge, siehe src/content/math.ts)
  if (raw && raw.includes("$") && /\$[^$\n]+\$/.test(raw)) {
    // Satzzeichen direkt hinter einer Formel bleiben an ihr hängen (kein Zeilenumbruch vor „:“ oder „.“)
    const ps = splitMath(raw);
    const sub = (text: string, key: string | number) => <RichText key={key} text={text} fractions={fractions} formulas={formulas ? "text" : false} />;
    return <>{ps.map((part, index) => {
      if (!part.math) {
        const prev = ps[index - 1], lead = prev?.math ? MATH_TAIL.exec(part.value) : null;
        return lead ? (part.value.length > lead[0].length ? sub(part.value.slice(lead[0].length), index) : null) : sub(part.value, index);
      }
      const next = ps[index + 1], lead = next && !next.math ? MATH_TAIL.exec(next.value) : null;
      // Formel, die mit einem langen \text{…} beginnt (z. B. „$\text{Es gibt keinen solchen Wert für }k$“): den Text als
      // Fließtext setzen, damit er umbricht (eine Formel bricht nicht um und läuft am Handy über) – nur Anzeige
      const lt = LEAD_TEXT.exec(part.value);
      if (lt && lt[1].length >= 16) {
        const rest = part.value.slice(lt[0].length).trim();
        return <span key={index}>{sub(lt[1], "lt")}{rest ? <span className="punct-glue"><MathView tex={rest} inline />{lead ? lead[0] : ""}</span> : lead ? lead[0] : null}</span>;
      }
      return lead ? <span key={index} className="punct-glue"><MathView tex={part.value} inline />{lead[0]}</span> : <MathView key={index} tex={part.value} inline />;
    })}</>;
  }
  const text = typo(raw ?? "");
  if (!fractions || !text.includes("/")) {
    return <>{withBold(text, "t")}</>;
  }
  const out: ReactNode[] = [];
  let last = 0;
  let n = 0;
  for (const match of text.matchAll(FRACTION_RE)) {
    const start = match.index ?? 0;
    if (start > last) out.push(...withBold(text.slice(last, start), "s" + n));
    out.push(<StackedFraction key={"f" + n} whole={match[1]} num={match[2]} den={match[3]} />);
    n++;
    last = start + match[0].length;
  }
  if (last < text.length) out.push(...withBold(text.slice(last), "e"));
  return <>{out}</>;
}
