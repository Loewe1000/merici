// Eingabe-Labor: gemeinsames Tastenmodell. Die Tastenlogik (applyKey / applyTermKey) wird nur importiert.
import { formatRaw, applyKey, type PadKey as NumKey } from "../NumberPad";
import { applyTermKey } from "../TermPad";
import { formatTerm, parseTerm, type TermNode } from "../../content/term";
import { renderMath } from "../../content/math";

export type Mode = "number" | "term";

/** Welche Tasten die Aufgabe hat (wie die Props von TermPad/NumberPad – nicht aus der Lösung abgeleitet). */
export interface Spec {
  mode: Mode;
  decimal?: boolean;
  signed?: boolean;
  vars: readonly string[];
  fraction?: boolean;
  powers?: boolean;
  roots?: boolean;
  trig?: boolean;
  pi?: boolean;
  /** Taste „e^“ (Klasse 12): e-Funktion mit Term als Exponent */
  exp?: boolean;
  /** Taste „ln“ (Klasse 12) */
  ln?: boolean;
  equation?: boolean;
}

export interface Example {
  id: number;
  title: string;
  grade: string;
  lead: string;
  prefix: string;
  unit?: string;
  spec: Spec;
  /** Tippfolge für „Beispiel eintippen“ */
  demo: string[];
}

export const EXAMPLES: Example[] = [
  {
    id: 1, title: "Zahlenlücke", grade: "Kl. 6–7",
    lead: "Die Temperatur liegt bei 3,5 °C und fällt um 7,2 °C. Wie warm ist es danach?",
    prefix: "Neue Temperatur:", unit: "°C",
    spec: { mode: "number", decimal: true, signed: true, vars: [] },
    demo: ["minus", "3", ",", "7"],
  },
  {
    id: 2, title: "Term Klasse 8", grade: "Kl. 8",
    lead: "Fasse zusammen: (x² + 2x) + (2x² − 4x + 5).",
    prefix: "Term:",
    spec: { mode: "term", vars: ["x", "y"] },
    demo: ["3", "x", "²", "-", "2", "x", "+", "5"],
  },
  {
    id: 3, title: "Gleichung", grade: "Kl. 8",
    lead: "Das Dreifache einer Zahl und 5 ergeben zusammen 20. Stelle die Gleichung auf.",
    prefix: "Gleichung:",
    spec: { mode: "term", vars: ["x"], equation: true },
    demo: ["3", "x", "+", "5", "=", "2", "0"],
  },
  {
    id: 4, title: "Klasse 11 (viele Sondertasten)", grade: "Kl. 11",
    lead: "Gib eine Funktionsgleichung an, die Wurzel, Hochzahl und Sinus enthält.",
    prefix: "f(x) =",
    spec: { mode: "term", vars: ["x"], fraction: true, powers: true, roots: true, trig: true, pi: true },
    demo: ["2", "sin", "x", ")", "+", "√", "x", "+", "x", "^", "3", "/", "π"],
  },
];

export type Group = "digit" | "comma" | "sign" | "op" | "paren" | "var" | "special" | "fn" | "back";

export interface PadKey {
  id: string;
  value: string;
  label: string;
  aria: string;
  group: Group;
}

export interface KeySet {
  d: PadKey[]; // 0–9
  comma?: PadKey;
  sign?: PadKey;
  back: PadKey;
  ops: PadKey[]; // + − · :
  parens: PadKey[];
  vars: PadKey[];
  /** nach Häufigkeit sortiert: = ² xⁿ √ / sin cos π */
  specials: PadKey[];
}

const mk = (value: string, group: Group, aria: string, label?: string): PadKey => ({ id: group + ":" + value, value, label: label ?? (value === "-" ? "−" : value), aria, group });

export function keysFor(spec: Spec): KeySet {
  const d = Array.from({ length: 10 }, (_, i) => mk(String(i), "digit", String(i)));
  const back = mk("back", "back", "Löschen", "⌫");
  if (spec.mode === "number") {
    return {
      d, back, ops: [], parens: [], vars: [], specials: [],
      comma: spec.decimal ? mk(",", "comma", "Komma") : undefined,
      sign: spec.signed ? mk("minus", "sign", "Vorzeichen Minus", "−") : undefined,
    };
  }
  const specials: PadKey[] = [];
  if (spec.equation) specials.push(mk("=", "special", "ist gleich"));
  specials.push(mk("²", "special", "hoch 2", "x²"));
  if (spec.powers) specials.push(mk("^", "special", "hoch (Exponent eingeben)", "xⁿ"));
  if (spec.roots) specials.push(mk("√", "special", "Wurzel"));
  if (spec.fraction) specials.push(mk("/", "special", "Bruchstrich"));
  if (spec.trig) { specials.push(mk("sin", "fn", "Sinus")); specials.push(mk("cos", "fn", "Kosinus")); }
  if (spec.pi) specials.push(mk("π", "fn", "Kreiszahl Pi"));
  if (spec.exp) specials.push(mk("e^", "fn", "e hoch (Exponent als Term)", "eˣ"));
  if (spec.ln) specials.push(mk("ln", "fn", "natürlicher Logarithmus"));
  return {
    d, back, specials,
    comma: mk(",", "comma", "Komma"),
    ops: [mk("+", "op", "plus"), mk("-", "op", "minus"), mk("·", "op", "mal"), mk(":", "op", "geteilt durch")],
    parens: [mk("(", "paren", "Klammer auf"), mk(")", "paren", "Klammer zu")],
    vars: spec.vars.slice(0, 4).map((v) => mk(v, "var", "Variable " + v)),
  };
}

export function allKeys(k: KeySet): PadKey[] {
  return [...k.d, ...(k.comma ? [k.comma] : []), ...(k.sign ? [k.sign] : []), k.back, ...k.ops, ...k.parens, ...k.vars, ...k.specials];
}

export function applyKeyValue(spec: Spec, raw: string, value: string): string {
  if (spec.mode === "number") return applyKey(raw, value as NumKey, !!spec.decimal, !!spec.signed);
  return applyTermKey(raw, value, spec.vars, !!spec.fraction, !!spec.equation, !!spec.powers, !!spec.exp, !!spec.ln);
}

export function displayRaw(spec: Spec, raw: string): string {
  if (spec.mode === "number") return formatRaw(raw);
  return formatTerm(raw);
}

// ---------------------------------------------------------------------------
// „wird gelesen als“

const num = (v: number) => String(v).replace(".", ",");

function tex(n: TermNode): string {
  switch (n.type) {
    case "num": return num(n.value);
    case "var": return n.name;
    case "neg": return "-" + tex(n.arg);
    case "paren": return "\\left(" + tex(n.arg) + "\\right)";
    case "const": return n.name === "e" ? "\\mathrm{e}" : "\\pi";
    case "exp": return "\\mathrm{e}^{" + tex(n.arg) + "}";
    case "tpow": return (n.base.type === "bin" || n.base.type === "neg" ? "\\left(" + tex(n.base) + "\\right)" : tex(n.base)) + "^{" + tex(n.exp) + "}";
    case "sqrt": return "\\sqrt{" + tex(n.arg) + "}";
    case "fn": return "\\" + n.name + "\\left(" + tex(n.arg) + "\\right)";
    case "pow": {
      const b = tex(n.base);
      return (n.base.type === "bin" || n.base.type === "neg" ? "\\left(" + b + "\\right)" : b) + "^{" + n.exp + "}";
    }
    case "bin":
      if (n.op === "/") return "\\frac{" + tex(n.left) + "}{" + tex(n.right) + "}";
      if (n.op === "*") return n.implicit ? tex(n.left) + tex(n.right) : tex(n.left) + " \\cdot " + tex(n.right);
      return tex(n.left) + (n.op === "-" ? " - " : " + ") + tex(n.right);
  }
}

export interface Reading { status: "leer" | "unvollständig" | "gelesen"; text: string; html?: string }

export function readingOf(spec: Spec, raw: string): Reading {
  if (raw === "") return { status: "leer", text: "" };
  if (spec.mode === "number") {
    if (raw === "-" || raw.endsWith(",")) return { status: "unvollständig", text: formatRaw(raw) };
    return { status: "gelesen", text: formatRaw(raw) + (spec.decimal ? " (Dezimalzahl)" : " (ganze Zahl)") };
  }
  const sides = raw.split("=");
  const parts: string[] = [];
  for (const side of sides) {
    const parsed = parseTerm(side, { exp: spec.exp, ln: spec.ln });
    if (!parsed.ok) return { status: "unvollständig", text: formatTerm(raw) };
    parts.push(tex(parsed.node));
  }
  try { return { status: "gelesen", text: "", html: renderMath(parts.join(" = ")) }; } catch { return { status: "unvollständig", text: formatTerm(raw) }; }
}
