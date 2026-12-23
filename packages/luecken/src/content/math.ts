// Formeln: eine TeX-Teilmenge → natives MathML (Temml). Gemeinsam für Browser (MathView), Selbsttest und MCP-Text.
//
// Autorensprache (siehe MathContent in types.ts): normales TeX (\frac, \cdot, aligned …) plus
//   \slot{i}  Lücke slots[i]           \err{…}  Fehlerstelle (Koralle)      \cmd{op}{x}  Rechenbefehl „| op x“
//   \mk{id}{…} benannte Stelle          \lbl{…}  leise Zeilennummer „(1)“
// Generatoren kleben TeX nicht von Hand zusammen, sondern nutzen m`…` und tex.* (Zahlen deutsch, Lücken → \slot{i}).
// Plan B (falls Safari MathML zu ungenau setzt): dieselben TeX-Strings mit KaTeX als HTML setzen – nur renderMath/MathView tauschen.

import temml from "temml";
import type { FracInline, Inline, MathContent, MathInline, MathSlot, NumberGap, PowInline } from "./types";

/** eigene Befehle – nur über \data und \class, beide per trust freigeschaltet (kein \href, kein \style) */
export const MATH_MACROS: Readonly<Record<string, string>> = {
  "\\slot": "\\data{slot=#1}{\\text{?}}",
  "\\err": "\\class{mm-err}{#1}",
  "\\cmd": "\\class{mm-cmd}{\\vert\\enspace{#1}\\,#2}",
  "\\mk": "\\data{mk=#1}{#2}",
  "\\lbl": "\\class{mm-lbl}{\\text{#1}}",
};

/**
 * Freigabe für \class und \data (Werkstatt-Vorlagen sind fremder Text): \class nur mit Klassen im eigenen Namensraum mm-…
 * (nicht z. B. tryout-layer), \data nur für die intern genutzten Attribute slot und mk mit einfachen Werten.
 */
const trust = (context: { command: string; class?: string; attributes?: Record<string, string> }) => {
  if (context.command === "\\class") return typeof context.class === "string" && context.class.trim().split(/\s+/).every((c) => /^mm-[a-z0-9-]+$/.test(c));
  if (context.command === "\\data") {
    const entries = Object.entries(context.attributes ?? {});
    return entries.length > 0 && entries.every(([k, v]) => (k === "data-slot" || k === "data-mk") && /^[\w.-]{1,80}$/.test(v));
  }
  return false;
};

/** Einheiten mit Schrägstrich als Bruch setzen (\mathsf{m/s} → Bruch m über s). Physik schaltet das beim Start ein: Schüler sollen
 *  Einheiten nie mit Querstrich schreiben (Lehrkraft 18.11.2026). Nur Darstellung, Fingerabdrücke bleiben. */
let einheitenAlsBruch = false;
export function setEinheitenAlsBruch(an: boolean): void { einheitenAlsBruch = an; }
export const istEinheitenAlsBruch = () => einheitenAlsBruch;
/** ein Einheitenzeichen: Buchstaben (auch µ, Ω, °), optional mit Hochzahl */
const EINHEIT_TEX = String.raw`(?:\\mu\s*[A-Za-z]{1,3}|\\Omega|[A-Za-zµμΩ°]{1,4})(?:\^\{?[0-9]\}?|[²³])?`;
/** im Zähler auch die 1: 1/s, 1/min */
const MATHSF_SLASH = new RegExp(String.raw`\\mathsf\{(1|${EINHEIT_TEX})\s*/\s*(${EINHEIT_TEX})\}`, "g");
/** ein Faktor mit eigener Hülle, wie unitToLatex ihn setzt: \mathsf{s}^{-2} */
const FAKTOR_TEX = String.raw`\\mathsf\{[A-Za-zµμΩ°]{1,4}\}(?:\^\{-?[0-9]\})?`;
const FAKTOREN_NEG = new RegExp(String.raw`(?:${FAKTOR_TEX}\s*\\cdot\s*)*${FAKTOR_TEX}(?:\s*\\cdot\s*${FAKTOR_TEX})*`, "g");
/** \mathsf{m}\cdot \mathsf{s}^{-2} → Bruch m über s²; ohne negative Hochzahl unverändert */
const negativAlsBruch = (kette: string) => {
  if (!kette.includes("^{-")) return kette;
  const oben: string[] = [], unten: string[] = [];
  for (const f of kette.split(/\s*\\cdot\s*/)) {
    if (f.includes("^{-")) unten.push(f.replace(/\^\{-1\}/, "").replace("^{-", "^{"));
    else oben.push(f);
  }
  return `\\tfrac{${oben.join("\\cdot ") || "1"}}{${unten.join("\\cdot ")}}`;
};
export const einheitenBruchTex = (tex: string) => tex
  .replace(MATHSF_SLASH, (_m, a: string, b: string) => `\\mathsf{\\tfrac{${a}}{${b}}}`)
  .replace(FAKTOREN_NEG, negativAlsBruch);

/**
 * TeX → MathML-String. display = Brüche und Ketten in voller Größe (\displaystyle), aber als Inline-MathML gesetzt:
 * So bestimmt der umgebende Block die Ausrichtung (mittig/links) und die Breite lässt sich messen.
 */
export function renderMath(tex: string, { display = true, throwOnError = false }: { display?: boolean; throwOnError?: boolean } = {}): string {
  if (einheitenAlsBruch) tex = einheitenBruchTex(tex);
  // \vec{v}_1: Der Pfeil ist als Akzent breiter als der Buchstabe und schob den Index je nach Browser/Schrift weit nach rechts
  // (msub über mover). Mit dem Index unter dem Pfeil (\vec{v_1}) sitzt er überall dicht am Buchstaben.
  tex = tex.replace(/\\vec\{([A-Za-z])\}_(\{[^{}]*\}|[A-Za-z0-9])/g, (_m, base: string, sub: string) => `\\vec{${base}_${sub.startsWith("{") ? sub : `{${sub}}`}}`);
  // Grad: ^\circ setzt einen kleinen hochgestellten Kringel (∘ in Indexgröße) – stattdessen das echte Gradzeichen in voller Größe
  tex = tex.replace(/\^\s*\{\s*\\circ\s*\}|\^\s*\\circ(?![A-Za-z])/g, "\\degree ");
  let html: string;
  try {
    html = temml.renderToString(display ? `\\displaystyle ${tex}` : tex, { displayMode: false, macros: { ...MATH_MACROS }, trust, throwOnError: true, annotate: false });
  } catch (error) {
    if (throwOnError) throw error;
    // kaputte Formel (nur im Ausnahmefall, der Prüflauf verhindert das beim Freigeben): kein Fehlertext des Setzers für Kinder,
    // sondern ein ruhiger Platzhalter
    // In der Werkstatt sieht die Autorin den Grund
    const hash = (globalThis as { location?: { hash?: string } }).location?.hash ?? "";
    const workshop = hash.startsWith("#/lehrkraft/werkstatt");
    const why = workshop ? `Formel lässt sich nicht setzen: ${String((error as Error)?.message ?? error).slice(0, 160)}` : "Formel lässt sich gerade nicht anzeigen – melde die Aufgabe bitte";
    return `<span class="math-broken">(${why.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)})</span>`;
  }
  // \cancel: <menclose> zeichnen die Browser verschieden (Chromium gar nicht, Safari nicht immer) – eigener roter
  // Kürzungsstrich per CSS (.mm-cancel in math.css), überall gleich
  return html
    .replace(/<menclose notation="updiagonalstrike">([\s\S]*?)<mrow class="tml-cancel upstrike"><\/mrow><\/menclose>/g, '<mrow class="mm-cancel">$1</mrow>')
    // Ableitungsstrich (u', f''): temml setzt ′ als Hochzahl (<msup>) – das Zeichen ′ ist in Mathe-Schriften aber schon
    // hochgestellt und sitzt dann doppelt zu hoch. Stattdessen ′ direkt hinter dem Buchstaben.
    .replace(/<msup>(<mi[^>]*>[^<]*<\/mi>)<mo[^>]*class="tml-prime[^"]*"[^>]*>(′+|″|‴)<\/mo><\/msup>/g, '$1<mo lspace="0em" rspace="0em" class="mm-prime">$2</mo>')
    .replace(/<msup>(<mi[^>]*>[^<]*<\/mi>)<mrow[^>]*>((?:<mo[^>]*class="tml-prime[^"]*"[^>]*>′<\/mo>)+)<\/mrow><\/msup>/g,
      (_m, base: string, primes: string) => `${base}<mo lspace="0em" rspace="0em" class="mm-prime">${"′".repeat((primes.match(/′/g) ?? []).length)}</mo>`);
}

// ---------------------------------------------------------------------------
// Bausteine

/** Zahl in deutschem TeX: 2,5 → "2{,}5", −3 → "-3", 12 345 → "12\,345" */
export function texNum(value: number): string {
  if (!Number.isFinite(value)) throw new Error("texNum: keine Zahl " + value);
  const rounded = Math.round(value * 1e9) / 1e9;
  const [int, frac] = String(Math.abs(rounded)).split(".");
  const grouped = int.length > 4 ? int.replace(/\B(?=(\d{3})+(?!\d))/g, "\\,") : int;
  return (rounded < 0 ? "-" : "") + grouped + (frac ? "{,}" + frac : "");
}

/** Ein Stück TeX: Text ist TeX, Zahl → texNum, Lücke → \slot{i}, MathContent → eingebettet (Lücken neu nummeriert) */
export type TexArg = string | number | MathSlot | MathContent | MathInline;

const isMathContent = (value: object): value is MathContent => (value as MathContent).t === "math" && typeof (value as MathContent).tex === "string";
const isMathInline = (value: object): value is MathInline => typeof (value as MathInline).math === "string";

function piece(value: TexArg, slots: MathSlot[]): string {
  if (typeof value === "number") return texNum(value);
  if (typeof value === "string") return value;
  if (isMathContent(value) || isMathInline(value)) {
    const own = value.slots ?? [];
    const body = isMathContent(value) ? value.tex : value.math;
    return body.replace(/\\slot\{(\d+)\}/g, (_, index: string) => `\\slot{${slots.push(own[Number(index)]) - 1}}`);
  }
  return `\\slot{${slots.push(value) - 1}}`;
}

const build = (strings: readonly string[], values: readonly TexArg[]): MathContent => {
  const slots: MathSlot[] = [];
  let tex = "";
  strings.forEach((part, index) => { tex += part + (index < values.length ? piece(values[index], slots) : ""); });
  return slots.length ? { t: "math", tex, slots } : { t: "math", tex };
};

/** Formel mit Lücken: m`x = ${gap}` → { t: "math", tex: "x = \\slot{0}", slots: [gap] } */
export function m(strings: TemplateStringsArray, ...values: TexArg[]): MathContent {
  return build(strings.raw, values);
}

/** dasselbe als Inline-Teil für den Fließtext */
export function mi(strings: TemplateStringsArray, ...values: TexArg[]): MathInline {
  const { tex, slots } = build(strings.raw, values);
  return slots ? { math: tex, slots } : { math: tex };
}

/** mehrere Stücke hintereinander (Lücken bleiben in Reihenfolge) */
export function join(values: readonly TexArg[], sep = " "): MathContent {
  const slots: MathSlot[] = [];
  const tex = values.map((value) => piece(value, slots)).join(sep);
  return slots.length ? { t: "math", tex, slots } : { t: "math", tex };
}

/** Zeile einer Umformungskette */
export interface ChainLine {
  l: TexArg;
  r: TexArg;
  /** Rechenbefehl hinter dem Strich: [op, x] (TeX) oder fertiges TeX (z. B. eine Auswahl-Lücke) */
  cmd?: [string, TexArg] | TexArg;
  /** Zeilennummer, z. B. "(1)" */
  label?: string;
}

/**
 * Umformungskette mit ausgerichteten Gleichheitszeichen und Rechenbefehl hinter dem Strich.
 * Jede Zeile hat gleich viele Spalten (sonst setzt Temml leere Zellen mit kaputten Styles).
 */
export function chainTex(lines: readonly ChainLine[], opts: { align?: "center" | "left" } = {}): MathContent {
  const slots: MathSlot[] = [];
  const labels = lines.some((line) => line.label);
  const rows = lines.map((line) => {
    // Reihenfolge der Auswertung = Reihenfolge im Dokument (Lücken-Nummern aufsteigend = Tab-Reihenfolge)
    const lead = labels ? `\\lbl{${line.label ?? ""}} && ` : "";
    const l = piece(line.l, slots);
    const r = piece(line.r, slots);
    const cmd = line.cmd === undefined ? "" : Array.isArray(line.cmd) ? `\\cmd{${line.cmd[0]}}{${piece(line.cmd[1], slots)}}` : piece(line.cmd, slots);
    return `${lead}${l} &= ${r} && ${cmd}`;
  });
  const out: MathContent = { t: "math", tex: `\\begin{aligned}${rows.join(" \\\\ ")}\\end{aligned}` };
  if (slots.length) out.slots = slots;
  if (opts.align) out.align = opts.align;
  return out;
}

/** Position des ersten „=“ auf oberster Ebene (nicht in {…}, \\left…\\right-Klammern oder Umgebungen); −1 wenn keines */
export function topLevelEq(tex: string): number {
  let depth = 0;
  for (let i = 0; i < tex.length; i++) {
    const ch = tex[i];
    if (ch === "\\") {
      const word = /^\\(begin|end)\{/.exec(tex.slice(i));
      if (word) { depth += word[1] === "begin" ? 1 : -1; i = tex.indexOf("}", i); if (i < 0) return -1; continue; }
      i++; continue;
    }
    if (ch === "{") depth++;
    else if (ch === "}") depth--;
    else if (ch === "=" && depth === 0) return i;
  }
  return -1;
}

/**
 * Nummerierte Rechenzeilen („(1) d² = …“, „(2) = …“): Nummern-Spalte (Koralle, \\lbl), dann linke Seite rechtsbündig,
 * dann „=“ in einer Spalte, rechte Seiten linksbündig – die Gleichheitszeichen stehen untereinander.
 * Zeilen sind TeX-Strings wie bisher („d^{2}=…“, „=…“); enthält eine Zeile schon & oder \\\\, bleibt sie unverändert in der rechten Spalte.
 */
export function numberedRows(rows: readonly string[], opts: { label?: (index: number) => string } = {}): string {
  const label = opts.label ?? ((i) => `(${i + 1})`);
  const body = rows.map((row, i) => {
    const lead = `\\lbl{${label(i)}}\\quad && `;
    if (/&|\\\\/.test(row)) return `${lead}& ${row}`;
    const at = topLevelEq(row);
    if (at < 0) return `${lead}& ${row}`;
    return `${lead}${row.slice(0, at)} &= ${row.slice(at + 1)}`;
  });
  return `\\begin{alignedat}{2}${body.join(" \\\\ ")}\\end{alignedat}`;
}

/**
 * Zweizeilige Fassung einer einzeiligen Gleichung für schmale Bildschirme: „E\colon\ ☐x₁+☐x₂+☐x₃=☐“ →
 * „E: ☐x₁+☐x₂+☐x₃ / = ☐“ (aligned, Umbruch vor dem letzten „=“ der obersten Ebene; Name mit \colon bleibt links davor).
 * null, wenn die Formel schon mehrzeilig ist oder kein „=“ enthält. Lücken-Nummern bleiben gleich.
 */
export function narrowEquationTex(tex: string): string | null {
  if (/\\begin\{|\\\\/.test(tex)) return null;
  let depth = 0, at = -1;
  for (let i = 0; i < tex.length; i++) {
    const ch = tex[i];
    if (ch === "\\") { i++; continue; }
    if (ch === "{") depth++;
    else if (ch === "}") depth--;
    else if (ch === "=" && depth === 0) at = i;
  }
  if (at <= 0) return null;
  const left = tex.slice(0, at).trimEnd(), right = tex.slice(at + 1).trim();
  if (!right) return null;
  const colon = /^(.*?\\colon(?:\\[ ,;:]|\s)*)(.*)$/s.exec(left);
  const [name, body] = colon ? [colon[1], colon[2]] : ["", left];
  return `\\begin{aligned}${name}&${body}\\\\&=${right}\\end{aligned}`;
}

/** Rechenzeichen (Anzeige „+ − · :“) → TeX für \cmd */
export const opTex = (op: string): string => ({ "+": "+", "−": "-", "-": "-", "·": "\\cdot", ":": ":" } as Record<string, string>)[op] ?? op;

// ---------------------------------------------------------------------------
// Anzeige-Text (wie ihn die Generatoren schreiben) → TeX

const SYMBOLS: Record<string, string> = {
  "−": "-", "-": "-", "–": "-", "+": "+", "·": "\\cdot ", "⋅": "\\cdot ", "*": "\\cdot ", "×": "\\cdot ", ":": "\\mathbin{:}",
  "=": "=", "<": "<", ">": ">", "≤": "\\le ", "≥": "\\ge ", "≠": "\\ne ", "≈": "\\approx ",
  "(": "(", ")": ")", "[": "[", "]": "]", "²": "^2", "³": "^3", "|": "\\vert ", "→": "\\rightarrow ", "⇒": "\\Rightarrow ",
  "✓": "\\checkmark ", "%": "\\%", "°": "^\\circ", ",": ",\\;", ";": ";\\;", "…": "\\ldots ",
};

/** weitere Zeichen für plainToTex (π, ±, ∞, √ ohne Argument) */
const EXTRA_SYMBOLS: Record<string, string> = { "π": "\\pi ", "±": "\\pm ", "∓": "\\mp ", "∞": "\\infty ", "√": "\\surd ", "≙": "\\mathrel{\\hat{=}}" };
const SUP_PLAIN: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-", "⁺": "+", "ⁿ": "n" };
/** Inhalt einer Klammer ab text[open] = „(“ (ohne die Klammern), null wenn sie nicht schließt */
function balanced(text: string, open: number): string | null {
  if (text[open] !== "(") return null;
  let depth = 0;
  for (let j = open; j < text.length; j++) {
    if (text[j] === "(") depth++;
    else if (text[j] === ")" && --depth === 0) return text.slice(open + 1, j);
  }
  return null;
}

const escapeText = (text: string) => text.replace(/[\\{}$&#^_%~]/g, (ch) => `\\${ch === "\\" ? "backslash" : ch}`);

/**
 * Anzeige-Text wie „1,5a + 0,2“, „| : (−8)“, „1/4a − 1/2 = 1/2a − 7/2“ → TeX. Zahlen mit Komma, „a/b“ aus Ziffern als
 * echter Bruch, einzelne Buchstaben als Variablen (kursiv), Wörter als \text.
 */
export function plainToTex(text: string): string {
  let out = "";
  let i = 0;
  while (i < text.length) {
    const rest = text.slice(i);
    const space = rest.match(/^\s+/);
    if (space) { i += space[0].length; continue; }
    const num = rest.match(/^\d+(?:[  ]\d{3})*(?:,\d+)?/);
    if (num) {
      const body = num[0].replace(",", "{,}").replace(/[  ]/g, "\\,");
      const frac = text.slice(i + num[0].length).match(/^\/(\d+)/);
      if (frac && !num[0].includes(",")) {
        out += `\\frac{${body}}{${frac[1]}}`;
        i += num[0].length + frac[0].length;
      } else {
        out += body;
        i += num[0].length;
      }
      continue;
    }
    const word = rest.match(/^[A-Za-zÄÖÜäöüß]+/);
    if (word) {
      out += /^[a-z]{1,2}$/.test(word[0]) ? `{${word[0]}}` : `\\text{${escapeText(word[0])}}`;
      i += word[0].length;
      continue;
    }
    // Wurzel „√(…)“ / „√7“, Hochzahl „^(…)“ / „^−2“, Unicode-Hochzahlen „⁻¹“, „ⁿ“ (Rechenzeilen-Schreibweise, siehe formula.ts)
    const root = rest.match(/^([√∛])(?:\(|([\d,]+|[A-Za-z]))/);
    if (root) {
      const index = root[1] === "∛" ? "[3]" : "";
      if (root[2]) { out += `\\sqrt${index}{${plainToTex(root[2])}}`; i += root[0].length; continue; }
      const inner = balanced(text, i + 1);
      if (inner !== null) { out += `\\sqrt${index}{${plainToTex(inner)}}`; i += inner.length + 3; continue; }
    }
    const caret = rest.match(/^\^(?:\(|([−-]?[\d,]+|[A-Za-z]))/);
    if (caret) {
      if (caret[1]) { out += `^{${plainToTex(caret[1])}}`; i += caret[0].length; continue; }
      const inner = balanced(text, i + 1);
      if (inner !== null) { out += `^{${plainToTex(inner)}}`; i += inner.length + 3; continue; }
    }
    const sup = rest.match(/^[⁰¹⁴⁵⁶⁷⁸⁹⁻⁺ⁿ²³]{2,}|^[⁰¹⁴⁵⁶⁷⁸⁹⁻⁺ⁿ]/);
    if (sup) { out += `^{${[...sup[0]].map((c) => SUP_PLAIN[c]).join("")}}`; i += sup[0].length; continue; }
    const ch = rest[0];
    out += SYMBOLS[ch] ?? EXTRA_SYMBOLS[ch] ?? `\\text{${escapeText(ch)}}`;
    i += 1;
  }
  return out;
}

/**
 * wie plainToTex, aber jeder Quotient aus einfachem Zähler und Zahl-Nenner wird ein echter Bruch: „x/42“, „(x + 2)/5“, „1,2/0,8“
 * (Verhältnisgleichungen: „x : 42“ bedeutet \frac{x}{42}). Zähler: Zahl, einzelner Buchstabe oder Klammer; davor darf kein Zeichen stehen,
 * das zum Zähler gehören könnte („2x/3“ bleibt Text-Schrägstrich).
 */
export function plainFracToTex(text: string): string {
  const re = /(?<![\wÄÖÜäöüß,)])(\([^()]*\)|[A-Za-z]|\d+(?:,\d+)?)\/(\d+(?:,\d+)?)/g;
  let out = "", last = 0;
  for (const match of text.matchAll(re)) {
    const at = match.index ?? 0;
    out += plainToTex(text.slice(last, at));
    const top = match[1].startsWith("(") ? match[1].slice(1, -1) : match[1];
    out += `\\frac{${plainToTex(top)}}{${plainToTex(match[2])}}`;
    last = at + match[0].length;
  }
  return out + plainToTex(text.slice(last));
}

/** Rechenbefehl-Text „| − 7“, „| : (−8)“ → \cmd{-}{7}; anderes → null */
export function cmdTextToTex(text: string): string | null {
  const match = text.trim().match(/^\|\s*([+−\-·:])\s*(.+)$/);
  return match ? `\\cmd{${opTex(match[1])}}{${plainToTex(match[2])}}` : null;
}

/** Inline-Teile (Text, Bruch, Potenz, Lücken) → Formel; Text wird mit plainToTex übersetzt */
export function inlineToTex(parts: readonly Inline[]): MathContent {
  const values: TexArg[] = [];
  for (const part of parts) {
    if (typeof part === "string") values.push(plainToTex(part));
    else if ("bold" in part) values.push(`\\mathbf{${plainToTex(part.bold)}}`);
    else if ("frac" in part) values.push(fracTex(part.frac));
    else if ("pow" in part) values.push(powTex(part.pow));
    else if (part.gap === "equation") throw new Error("Gleichungslücke in einer Formel wird nicht unterstützt");
    else if (part.gap === "interval") throw new Error("Intervall-Lücke in einer Formel wird nicht unterstützt");
    else values.push(part);
  }
  return join(values, "");
}

function fracTex(frac: FracInline["frac"]): MathContent {
  const slots: MathSlot[] = [];
  const whole = frac.whole === undefined ? "" : piece(frac.whole as number | NumberGap, slots);
  const tex = `${whole}\\frac{${piece(frac.num, slots)}}{${piece(frac.den, slots)}}`;
  return slots.length ? { t: "math", tex, slots } : { t: "math", tex };
}

function powTex(pow: PowInline["pow"]): MathContent {
  const slots: MathSlot[] = [];
  const tex = `{${piece(pow.base, slots)}}^{${piece(pow.exp, slots)}}`;
  return slots.length ? { t: "math", tex, slots } : { t: "math", tex };
}

// ---------------------------------------------------------------------------
// TeX → lesbarer Text (MCP, Aufgaben-Dump, Screenreader-Rückfall)

const TEXT_CMDS: Record<string, string> = {
  cdot: "·", times: "·", le: "≤", leq: "≤", ge: "≥", geq: "≥", ne: "≠", neq: "≠", approx: "≈", pm: "±",
  quad: "  ", qquad: "    ", enspace: " ", ",": " ", ";": " ", ":": " ", "!": "", vert: "|", rightarrow: "→", Rightarrow: "⇒",
  to: "→", checkmark: "✓", ldots: "…", cdots: "…", dots: "…", "%": "%", displaystyle: "", left: "", right: "", pi: "π", alpha: "α", beta: "β",
  perp: "⊥", parallel: "∥", lambda: "λ", mu: "μ", varphi: "φ", phi: "φ", gamma: "γ", theta: "θ", rho: "ρ", sigma: "σ", angle: "∠", in: "∈", notin: "∉", mapsto: "↦", top: "ᵀ",
  infty: "∞", Delta: "Δ", delta: "δ", int: "∫", lim: "lim", circ: "°", sin: "sin", cos: "cos", tan: "tan", ln: "ln", log: "log", prime: "′", backslash: "\\", "{": "{", "}": "}",
  cap: "∩", cup: "∪", Leftrightarrow: "⇔", iff: "⇔", Phi: "Φ", Sigma: "Σ", Omega: "Ω", omega: "ω", sum: "Σ", emptyset: "∅", varnothing: "∅", subset: "⊂", setminus: "∖", mid: "|",
  // weitere griechische Buchstaben (Winkel, Parameter): ε, κ, τ, …
  varepsilon: "ε", epsilon: "ε", kappa: "κ", tau: "τ", eta: "η", nu: "ν", vartheta: "ϑ", zeta: "ζ", xi: "ξ", chi: "χ", psi: "ψ", iota: "ι", upsilon: "υ", varrho: "ϱ", varsigma: "ς",
  Gamma: "Γ", Theta: "Θ", Lambda: "Λ", Pi: "Π", Psi: "Ψ", Xi: "Ξ", Upsilon: "Υ",
  // Funktionsnamen und Pfeile
  arcsin: "arcsin", arccos: "arccos", arctan: "arctan", max: "max", min: "min", exp: "exp", lg: "lg", det: "det", sinh: "sinh", cosh: "cosh", tanh: "tanh",
  mp: "∓", sim: "~", equiv: "≡", surd: "√", colon: ":", longrightarrow: "→", leftarrow: "←", leftrightarrow: "↔", Longleftrightarrow: "⇔", Longrightarrow: "⇒", longleftrightarrow: "↔",
  lfloor: "⌊", rfloor: "⌋", lvert: "|", rvert: "|", nparallel: "∦", sphericalangle: "∢", searrow: "↘", nearrow: "↗", uparrow: "↑", downarrow: "↓",
  hline: "", phantom: "", bigl: "", bigr: "", Bigl: "", Bigr: "", big: "", Big: "", middle: "",
};

const SUB: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "+": "₊", "−": "₋", "-": "₋", a: "ₐ", e: "ₑ", h: "ₕ", i: "ᵢ", j: "ⱼ", k: "ₖ", l: "ₗ", m: "ₘ", n: "ₙ", o: "ₒ", p: "ₚ", r: "ᵣ", s: "ₛ", t: "ₜ", u: "ᵤ", v: "ᵥ", x: "ₓ" };
const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "+": "⁺", "−": "⁻", "-": "⁻", a: "ᵃ", b: "ᵇ", c: "ᶜ", d: "ᵈ", e: "ᵉ", f: "ᶠ", g: "ᵍ", h: "ʰ", i: "ⁱ", j: "ʲ", k: "ᵏ", l: "ˡ", m: "ᵐ", n: "ⁿ", o: "ᵒ", p: "ᵖ", r: "ʳ", s: "ˢ", t: "ᵗ", u: "ᵘ", v: "ᵛ", w: "ʷ", x: "ˣ", y: "ʸ", z: "ᶻ" };
/** Grenze als Unicode-Index (alle Zeichen vorhanden), sonst null */
function limitScript(body: string, low: boolean): string | null {
  if (!body) return null;
  const map = low ? SUB : SUP;
  let out = "";
  for (const ch of body) { const m = map[ch]; if (!m) return null; out += m; }
  return out;
}

/** \slot{i} → slot(i); Brüche als a/b (mit Klammern, wenn nötig), Ketten zeilenweise */
export function mathToText(tex: string, slot: (index: number) => string = (index) => `[${index + 1}]`): string {
  let i = 0;
  const group = (): string => {
    while (tex[i] === " ") i++;
    if (tex[i] !== "{") { const ch = tex[i++] ?? ""; return ch === "\\" ? command() : ch; }
    i++;
    const start = i;
    let depth = 1;
    while (i < tex.length && depth) { if (tex[i] === "\\") i++; else if (tex[i] === "{") depth++; else if (tex[i] === "}") depth--; i++; }
    return tex.slice(start, i - 1);
  };
  const paren = (text: string) => (/^\([^()]*\)$/.test(text.trim()) ? text.trim() : /[+\-−·: ]|^[0-9A-Za-zα-ωΑ-Ω]+√|^[0-9]+[A-Za-zα-ωΑ-Ω]/.test(text.trim()) ? `(${text.trim()})` : text.trim());
  const command = (): string => {
    const name = tex.slice(i).match(/^[A-Za-z]+|^./)?.[0] ?? "";
    i += name.length;
    switch (name) {
      case "slot": return slot(Number(group()));
      case "frac": case "dfrac": case "tfrac": { const a = mathToText(group(), slot), b = mathToText(group(), slot); return `${paren(a)}/${paren(b)}`; }
      case "cmd": { const op = mathToText(group(), slot).trim(), x = mathToText(group(), slot).trim(); return `| ${op} ${x}`; }
      case "mk": case "class": case "data": group(); return mathToText(group(), slot);
      case "text": case "lbl": return ` ${mathToText(group(), slot)} `;
      case "err": case "mathbf": case "mathrm": case "mathit": case "mathbin": case "mathrel": case "operatorname": case "textbf": case "boldsymbol": case "hat": case "widehat": case "underbrace": case "overbrace": return mathToText(group(), slot);
      case "phantom": group(); return "";
      case "sqrt": {
        // n-te Wurzel \sqrt[3]{x} → ∛(x), \sqrt[n]{x} → ⁿ√(x)
        let index = "";
        if (tex[i] === "[") { const close = tex.indexOf("]", i); index = tex.slice(i + 1, close).trim(); i = close + 1; }
        const body = mathToText(group(), slot);
        return index === "3" ? `∛(${body})` : index === "4" ? `∜(${body})` : `${index ? limitScript(index, false) ?? `(${index})` : ""}√(${body})`;
      }
      case "binom": case "dbinom": case "tbinom": { const a = mathToText(group(), slot).trim(), b = mathToText(group(), slot).trim(); return `(${a} über ${b})`; }
      // Spaltenvektor/Matrix: (a | b | c)ᵀ bzw. Zeilen „(a b ; c d)“
      case "begin": {
        const env = group();
        if (/^[pbBv]matrix$/.test(env)) {
          const close = `\\end{${env}}`;
          const end = tex.indexOf(close, i);
          if (end >= 0) {
            const body = tex.slice(i, end);
            i = end + close.length;
            const rows = body.split(/\\\\/).map((row) => row.split("&").map((cell) => mathToText(cell, slot).replace(/\s+/g, " ").trim()));
            const cols = Math.max(...rows.map((row) => row.length));
            // „−“ vor dem Aufräumen schützen (sonst „| − 3“ wie ein Rechenbefehl)
            const text = cols === 1 ? `(${rows.map((row) => row[0]).join(" | ")})ᵀ` : `(${rows.map((row) => row.join(" ")).join(" ; ")})`;
            return text.replace(/−/g, "\uE000");
          }
        }
        return "";
      }
      case "end": group(); return "";
      // Vektorpfeil: a⃗, AB⃗
      case "vec": case "overrightarrow": return mathToText(group(), slot).trim() + "\u20D7";
      // Gegenereignis: Ē (Überstrich über jedes Zeichen)
      case "overline": case "bar": return [...mathToText(group(), slot).trim()].map((ch) => ch + "\u0305").join("");
      // \left. / \right. = unsichtbare Klammer (z. B. \left. F(x) \right|_a^b)
      case "left": case "right": if (tex[i] === ".") i++; return "";
      case "\\": return "\n";
      default: return TEXT_CMDS[name] ?? "";
    }
  };
  let out = "";
  while (i < tex.length) {
    const ch = tex[i];
    if (ch === "\\") { i++; out += command(); }
    else if (ch === "{" ) { out += mathToText(group(), slot); }
    else if (ch === "}" || ch === "&") i++;
    else if (ch === "^" || ch === "_") {
      i++;
      const body = mathToText(group(), slot);
      // Grenzen am Integralzeichen bzw. an ] und |: tiefer/hochgestellt (∫ₐᵇ, [F(x)]ₐᵇ), sonst _a / ^b
      const atLimit = /(∫|\]|\|)\s*$/.test(out);
      if (atLimit || /[₀-₉ₐ-ₜ]$/.test(out)) {
        const mapped = limitScript(body.trim(), ch === "_");
        if (mapped) { out = out.replace(/\s+$/, "") + mapped; continue; }
        if (atLimit) { out = out.replace(/\s+$/, "") + `${ch}${body.trim().length > 1 ? `(${body.trim()})` : body.trim()}`; continue; }
      }
      out += ch === "^" && body === "2" ? "²" : ch === "^" && body === "3" ? "³" : `${ch}${body.replace(/\u0305/g, "").length > 1 ? `(${body})` : body}`;
    } else if (ch === "-") { out += "−"; i++; }
    else { out += ch; i++; }
  }
  return out
    .replace(/\{,\}/g, ",")
    .split("\n")
    .map((line) => line
      .replace(/\s*([=+−·:<>≤≥≠|→⇒])\s*/g, " $1 ").replace(/\s+/g, " ").trim()
      // Vorzeichen (am Anfang, nach Klammer, Relation oder Rechenzeichen) ohne Leerzeichen dahinter
      .replace(/(^|[(=<>≤≥≠·:] ?|[(])([−+]) (?=[\d\p{L}(√])/gu, "$1$2")
      .replace(/\( /g, "(").replace(/ \)/g, ")")
      // Klammern um Stammfunktionen und Grenzen: „[ F(x) ]ₐᵇ“ → „[F(x)]ₐᵇ“, „F(x) |ₐᵇ“
      .replace(/\[ /g, "[").replace(/ \](?=[_^₀-₉₊₋ₐ-ₜ⁰-⁹⁺⁻ᵃ-ᶻ]| |$)/g, "]")
      .replace(/ \| (?=[_^₀-₉₊₋ₐ-ₜ⁰-⁹⁺⁻ᵃ-ᶻ])/g, "|")
      .replace(/^(\(\d+\)) ([−+]) /, "$1 $2")
      .replace(/\uE000/g, "−"))
    .join("\n");
}

/** Texte mit $…$-Formeln → lesbarer Text */
export const textWithMath = (text: string) => text.replace(/\$([^$\n]+)\$/g, (_, tex: string) => mathToText(tex));
