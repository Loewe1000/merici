// Nachbearbeitung der Texte (Tipp, Erklärung, Lösungsweg, Rückmeldungen) eines Generators: Formelstellen, die die zentrale
// Anzeige (src/content/formula.ts) als Text stehen lässt, werden als $…$ gesetzt – einzelne Potenzen („4⁵“, „b^3“),
// n-te Wurzeln in Worten („dritte Wurzel aus 27“), Lösungsmengen („L = { }“), Zahlenbrüche und Buchstabenbrüche im Satz
// („2/100“, „n/2“), einzelne Terme („5n“). Was die Anzeige schon als Formel setzt, bleibt unverändert (Klartext in den Daten).
// Aufruf: texFixBlocks([...]) um die Block-Liste einer Datei. Aufgabentexte, Anweisung und Antworten bleiben unberührt,
// damit die taskKeys gleich bleiben.

import { formulaParts } from "@schule/luecken/src/content/formula";
import type { BlockDef, Step, WorkedLine } from "../types";

const SUP: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "ⁿ": "n", "⁻": "-", "ᵐ": "m", "ᵘ": "u", "ᵀ": "T", "ˣ": "x" };
const SUPS = Object.keys(SUP).join("");
const ORD: Record<string, number> = { dritte: 3, vierte: 4, fünfte: 5, sechste: 6, siebte: 7, achte: 8, neunte: 9, zehnte: 10 };
const num = (t: string) => t.replace(/−/g, "-").replace(/(\d),(\d)/g, "$1{,}$2");
const expTex = (e: string) => num(e.replace(/^\((.*)\)$/, "$1"));

function baseTex(b: string): string {
  if (!b.startsWith("(")) return num(b);
  const inner = b.slice(1, -1).replace(/−/g, "-");
  const f = inner.match(/^(-?)(\d+(?:,\d+)?)\/(\d+)$/);
  return `\\left(${f ? `${f[1]}\\frac{${num(f[2])}}{${f[3]}}` : num(inner)}\\right)`;
}

/** Regeln nacheinander auf Text außerhalb von $…$ */
const RULES: ((s: string) => string)[] = [
  // Lösungsmenge L = { } / L = {1; 2}
  (s) => s.replace(/\bL = \{([^{}]*)\}/g, (_m, c: string) => `$L = \\{${c.trim() ? num(c.trim()) : "\\,"}\\}$`),
  // n-te Wurzel in Worten
  (s) => s.replace(/(?:(Quadratwurzel)|(\p{L}+te|\d+-te|\p{L}-te) Wurzel) aus (\([^()]*\)|\d+(?:,\d+)?(?:\/\d+)?|\p{L}(?![\p{L}]))/gu, (m, sq: string | undefined, ord: string | undefined, rad: string) => {
    const n = sq ? 2 : ORD[ord!.toLowerCase()] ?? (/^\d+-te$/.test(ord!) ? Number(ord!.slice(0, -3)) : /-te$/.test(ord!) ? ord![0] : undefined);
    if (n === undefined) return m;
    const r = rad.startsWith("(") ? rad.slice(1, -1) : rad;
    const rt = rad.includes("/") && !rad.startsWith("(") ? r.replace(/^(\d+)\/(\d+)$/, "\\frac{$1}{$2}") : num(r);
    return `$${n === 2 ? "\\sqrt" : `\\sqrt[${n}]`}{${rt}}$`;
  }),
  // b^3, 1,8^4, b^(−3)
  (s) => s.replace(/(\d+(?:,\d+)?|\p{L}|\([^()]+\))\^(\([^()]+\)|−?\d+(?:,\d+)?|\p{L})/gu, (_m, b: string, e: string) => `$${baseTex(b)}^{${expTex(e)}}$`),
  // Brüche aus Ziffern/Buchstaben im Satz: 2/100, n/2 (nicht m/s, km/h)
  (s) => s.replace(/(?<![\p{L}\d,.\/])(\d+(?:,\d+)?|\p{L})\/(\d+|\p{L})(?![\p{L}\d\/])/gu, (m, a: string, b: string) => (/^\d+$/.test(a) || /^\d+$/.test(b) ? `$\\frac{${num(a)}}{${b}}$` : m)),
  // Zinsrechnung ohne Zinseszins: 3000,00 € · (1 + 2 · 2,5 %), 520 · (1 − 3 · 10 %)
  (s) => s.replace(new RegExp(`(?<![\\p{L}\\d,.])(?:(${NUMR})( €)? · )?\\(1 ([+−]) (${NUMR}) · (${NUMR}) %\\)`, "gu"), (_m, a: string | undefined, eur: string | undefined, sg: string, n: string, p: string) =>
    `$${a ? `${num(a).replace(/[ \u00a0\u202f]/g, "\\,")}${eur ? "\\,\\text{€}" : ""} \\cdot ` : ""}(1 ${sg === "−" ? "-" : "+"} ${num(n)} \\cdot ${num(p)}\\,\\%)$`),
  // Rechenkette ohne „=“: 2 · 30 · 4, 1 + 0,07, 10 000 : 3
  (s) => s.replace(/(?<![\p{L}\d,.])(?:\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:,\d+)?|\d+(?:,\d+)?)(?: [·:+−] (?:\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:,\d+)?|\d+(?:,\d+)?))+(?![\p{L}\d,])/gu, (m) =>
    `$${m.replace(/[ \u00a0\u202f](?=\d{3})/g, "\\,").replace(/ · /g, " \\cdot ").replace(/ : /g, " \\mathbin{:} ").replace(/ − /g, " - ").replace(/(\d),(\d)/g, "$1{,}$2")}$`),
  // einzelne Potenzen: 4⁵, (−2)³, 10⁻ⁿ, aᵐ
  (s) => s.replace(new RegExp(`(?<![\\p{L}\\d)^_])(−?)(\\d+(?:,\\d+)?|\\([^()]+\\)|\\p{L})([${SUPS}]+)`, "gu"), (_m, minus: string, b: string, e: string) => `$${minus ? "-" : ""}${baseTex(b)}^{${[...e].map((c) => SUP[c]).join("")}}$`),
  // einzelne Terme: 5n, −2x
  (s) => s.replace(/(?<![\p{L}\d,.])(−?)(\d+(?:,\d+)?)([a-zA-Z])(?![\p{L}\d])/gu, (m, minus: string, n: string, v: string) => (/[mshlgtd]/.test(v) ? m : `$${minus ? "-" : ""}${num(n)}${v}$`)),
];

function wrap(text: string): string {
  let cur = text;
  for (const rule of RULES) cur = cur.split(/(\$[^$]*\$)/).map((seg, i) => (i % 2 ? seg : rule(seg))).join("");
  return cur;
}

const NEEDS = new RegExp(`L = \\{|\\(1 [+−] |[Ww]urzel aus|\\d [·:+−] \\d|\\^|[${SUPS}]|\\d/\\d|\\d/\\p{L}|\\p{L}/\\d|\\d[a-zA-Z](?![\\p{L}\\d])`, "u");

export function texFixText(text: string, o?: RunOpts): string;
export function texFixText(text: string | undefined, o?: RunOpts): string | undefined;
export function texFixText(text: string | undefined, o?: RunOpts): string | undefined {
  // Texte, die schon $…$ enthalten, hat der Generator selbst gesetzt
  if (!text || text.includes("$") || text.includes("¤")) return text;
  if (o && RUN_GATE.test(text)) {
    // Läufe nur, wenn die Anzeige die Stelle nicht selbst als Formel setzt
    const left = (formulaParts(text, "text") ?? [{ text }]).map((p) => ("text" in p ? p.text : "")).join(" ");
    if (RUN_GATE.test(left)) return wrapRuns(text, o);
  }
  if (!NEEDS.test(text)) return text;
  text = [RULES[0], RULES[1]].reduce((cur, rule) => cur.split(/(\$[^$]*\$)/).map((seg, i) => (i % 2 ? seg : rule(seg))).join(""), text);
  const parts = formulaParts(text, "text");
  if (!parts) return wrap(text);
  let pos = 0, out = "";
  for (const part of parts) {
    if (!("text" in part)) continue;
    const at = text.indexOf(part.text, pos);
    if (at < 0) return text;
    out += text.slice(pos, at) + wrap(part.text);
    pos = at + part.text.length;
  }
  return out + text.slice(pos);
}


// ---------------------------------------------------------------------------
// Formel-Läufe (nur mit Option runs): Terme, Trigonometrie und Gleichungsketten, die die Anzeige nicht erkennt
// („3s“, „ab²“, „sin⁻¹(0,38)“, „sin β = Gegenkathete : Hypotenuse = b : c“). Ein Lauf ist eine Folge von Bausteinen mit
// Rechenzeichen dazwischen und wird als ein $…$ gesetzt.

const GREEK: Record<string, string> = { α: "\\alpha", β: "\\beta", γ: "\\gamma", δ: "\\delta", ε: "\\varepsilon", φ: "\\varphi", κ: "\\kappa", λ: "\\lambda", μ: "\\mu", ρ: "\\rho", σ: "\\sigma", τ: "\\tau", θ: "\\theta", ω: "\\omega", π: "\\pi", η: "\\eta", ν: "\\nu", ϑ: "\\vartheta" };
const G = "αβγδεφκλμρστθωπην";
const STOP = new Set(["in", "an", "ab", "am", "zu", "so", "da", "um", "es", "er", "wo", "ob", "je", "du", "ja", "im", "die", "der", "das", "und", "ist", "für", "von", "mit", "wie", "wir", "man", "nur", "auch", "oder", "als", "bei", "aus", "nach", "dann", "also", "wenn", "dem", "den", "des", "ein", "eine", "sie", "ihr", "uns", "pro", "mal", "zum", "zur", "vom", "was", "kg", "cm", "mm", "dm", "km", "ml", "mg", "wir", "wird", "sin", "cos", "tan", "min", "max", "ggt", "kgv"]);
const NUMR = "(?:\\d{1,3}(?:[ \\u00a0\\u202f]\\d{3})+(?:,\\d+)?|\\d+(?:,\\d+)?)";
const TRIGR = "(?:sin|cos|tan)(?:⁻¹)?";
const ARGR = "\\((?:[^()]|\\([^()]*\\))*\\)";
const WORDR = "(?:Gegenkathete|Ankathete|Hypotenuse)";
const VARR = `(?:[a-z${G}][²³⁴⁵]?){1,3}′?`;
const FRACR = `(?:${NUMR}|${VARR})\\/(?:${NUMR}|${VARR})`;

export interface RunOpts { units: boolean }

function buildRunRe(o: RunOpts): RegExp {
  const unit = o.units ? "(?: ?(?:cm²|cm|mm|dm|km|m|kg|g|€|%))?" : "";
  const numAtom = `${NUMR}(?:…)?(?:°C?)?${unit}`;
  const trigAtom = `${TRIGR}(?:${ARGR}| ?${NUMR}°| ?[a-z${G}](?![\\p{L}]))`;
  const atom = `\\(*−?(?:${trigAtom}|${WORDR}|${FRACR}|${NUMR}${VARR}|${numAtom}|${VARR})\\)*[²³⁴⁵]?`;
  return new RegExp(`${atom}(?: (?:=|:|·|\\+|−|→|≈) ${atom})*`, "gu");
}
const RUN_RES = new Map<string, RegExp>();

function runTex(r: string, o: RunOpts): string {
  let t = r.replace(/([^\s()=:·+−→≈/]+)\/([^\s()=:·+−→≈/]+)/g, "\\frac{$1}{$2}").replace(/…/g, "\\ldots ").replace(/(?<![\p{L}])(sin|cos|tan)(?![\p{L}])/gu, "\\$1").replace(/⁻¹/g, "^{-1}");
  t = t.replace(/(Gegenkathete|Ankathete|Hypotenuse)/g, "\\text{$1}");
  if (o.units) t = t.replace(/(\d) ?(cm²|cm|mm|dm|km|m|kg|g|€|%)(?![\p{L}\\])/gu, (_m, d: string, u: string) => `${d}\\,${u === "%" ? "\\%" : `\\text{${u.replace("²", "")}}`}${u.endsWith("²") ? "^{2}" : ""}`);
  t = t.replace(/°C/g, "^\\circ\\text{C}").replace(/°/g, "^\\circ ");
  t = t.replace(new RegExp(`[${G}]`, "gu"), (c) => `${GREEK[c]} `);
  t = t.replace(/([A-Za-z)}])([²³⁴⁵]+)/g, (_m, b: string, e: string) => `${b}^{${[...e].map((c) => SUP[c]).join("")}}`);
  t = t.replace(/′/g, "'").replace(/ · /g, " \\cdot ").replace(/ : /g, " \\mathbin{:} ").replace(/ → /g, " \\to ").replace(/ ≈ /g, " \\approx ").replace(/−/g, "-");
  t = t.replace(/(\d{1,3})(?:[ \u00a0\u202f](\d{3}))+/g, (m) => m.replace(/[ \u00a0\u202f]/g, "\\,")).replace(/(\d),(\d)/g, "$1{,}$2");
  return t.replace(/ {2,}/g, " ").trim();
}

/** Klartext-Formel („sin ε = a : c“, „cos 84°“, „−2 · 3 cm · cos 84°“) als TeX-Stück, Einheiten aufrecht; für Texte in $…$ */
export function plainTex(text: string): string {
  return runTex(text, { units: true }).replace(/≠/g, "\\ne ").replace(/≤/g, "\\le ").replace(/≥/g, "\\ge ").replace(/½/g, "\\frac{1}{2}").replace(/√(\d+|[a-z])/g, "\\sqrt{$1}");
}

const STRONG = /(?<![\p{L}])(?:sin|cos|tan)(?![\p{L}])|Gegenkathete|Ankathete|Hypotenuse|\d[a-zα-ω]|[a-zα-ω][²³⁴⁵]|−[a-z]{2}|[α-ω]/u;
/** Läufe in $…$ setzen; o = Optionen (units: „m“, „cm“ nach Zahlen sind Einheiten) */
function wrapRuns(text: string, o: RunOpts): string {
  const key = String(o.units);
  let re = RUN_RES.get(key);
  if (!re) { re = buildRunRe(o); RUN_RES.set(key, re); }
  return text.split(/(\$[^$]*\$|¤[^¤]*¤)/).map((seg, i) => (i % 2 ? seg : seg.replace(re!, (m, off: number) => {
    const s = m.trim();
    if (!s) return m;
    const words = s.split(/ (?:=|:|·|\+|−|→|≈) /);
    if (words.some((w) => /^[a-z]{2,4}$/.test(w.replace(/[()]/g, "")) && STOP.has(w.replace(/[()]/g, "")))) return m;
    const ops = words.length > 1;
    const varAtoms = words.filter((w) => /^\(*−?[a-z]\)*$/.test(w)).length;
    if (!STRONG.test(s) && !(ops && varAtoms >= 1)) return m;
    if (!ops && !/\d[a-zα-ω]|[a-zα-ω][²³⁴⁵]|⁻¹|(?<![\p{L}])(?:sin|cos|tan)(?![\p{L}])|^−[a-z]{2}/u.test(s)) return m;
    // Wörter außerhalb von Formeln nicht verschlucken: Lauf muss an Wortgrenzen stehen
    const before = seg[off - 1] ?? " ", after = seg[off + m.length] ?? " ";
    if (/[\p{L}\d]/u.test(before) || /[\p{L}\d/]/u.test(after)) return m;
    // nicht geschlossene Klammern am Rand bleiben draußen
    let body = m, pre = "", post = "";
    while (body.endsWith(")") && (body.match(/\)/g) ?? []).length > (body.match(/\(/g) ?? []).length) { post = ")" + post; body = body.slice(0, -1); }
    while (body.startsWith("(") && (body.match(/\(/g) ?? []).length > (body.match(/\)/g) ?? []).length) { pre += "("; body = body.slice(1); }
    return `${pre}$${runTex(body, o)}$${post}`;
  }))).join("");
}

/** Quelltext-Glitches in Rechentexten: „-4“ → „−4“, „5 - 3“ → „5 − 3“, „1x²“ → „x²“ (außerhalb von $…$) */
export function fixGlitches(text: string): string;
export function fixGlitches(text: string | undefined): string | undefined;
export function fixGlitches(text: string | undefined): string | undefined {
  if (!text || !/[-]|1[xyz]/.test(text)) return text;
  return text.split(/(\$[^$]*\$|¤[^¤]*¤)/).map((seg, i) => (i % 2 ? seg : seg
    .replace(/(?<![\p{L}\d)])-(?=\d)/gu, "−").replace(/(?<=\d) - (?=\d)/g, " − ")
    .replace(/(?<![\p{L}\d,.^])1(?=[xyz](?![\p{L}\d]))/gu, ""))).join("");
}

const fixAll = (t: string, o?: RunOpts): string => fixGlitches(texFixText(t, o));

const RUN_GATE = /(?<![\p{L}\d])\d+[a-zα-ω]{1,3}[²³⁴⁵]?(?![\p{L}\d])|[a-zα-ω][²³⁴⁵]|(?<![\p{L}])(?:sin|cos|tan)(?![\p{L}])|⁻¹|[α-ω]|(?<![\p{L}])−[a-z]{1,3}(?![\p{L}])/u;

const MIST_KEYS = ["message", "why", "rule", "next", "short", "remark"];
function fixMistakes(node: unknown, o?: RunOpts): void {
  if (Array.isArray(node)) { node.forEach((n) => fixMistakes(n, o)); return; }
  if (!node || typeof node !== "object") return;
  const obj = node as Record<string, unknown>;
  if (Array.isArray(obj.mistakes)) for (const m of obj.mistakes as Record<string, unknown>[]) for (const k of MIST_KEYS) if (typeof m[k] === "string") m[k] = fixAll(m[k] as string, o);
  for (const [k, v] of Object.entries(obj)) if (k !== "worked") fixMistakes(v, o);
}

function fixStep(st: Step, o?: RunOpts): Step {
  fixMistakes(st.content, o);
  fixMistakes(st.hintShow, o);
  const worked = st.worked?.map((w: WorkedLine) => ({ ...w, ...(w.title ? { title: fixAll(w.title, o) } : {}), text: fixAll(w.text, o) }));
  return { ...st, hint: fixAll(st.hint, o), explanation: fixAll(st.explanation, o), ...(worked ? { worked } : {}) };
}

/** Block-Liste mit nachbearbeiteten Texten (nur Tipp, Erklärung, Lösungsweg, Rückmeldungen) */
export function texFixBlocks(defs: BlockDef[], o?: RunOpts): BlockDef[] {
  return defs.map((def) => ({ ...def, generate: (level, rng) => { const t = def.generate(level, rng); return { ...t, steps: t.steps.map((st) => fixStep(st, o)) }; } }));
}
