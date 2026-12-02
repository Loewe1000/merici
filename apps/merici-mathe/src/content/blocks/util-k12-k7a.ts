// Jahrgang 12/13 · Kapitel 7, Datei k12-k7a (7.1 Abstand Punkt–Ebene, Streifzug Kugelgeometrie): Bausteine für util-k12-k7a-*.ts.
// Baut auf util-k12-k7.ts auf (nur importieren). Siehe scratchpad q/DESIGN-KAP7.md.

import type { Content, Mistake, MathContent, Rng, WorkedLine } from "../types";
import {
  N, V3, type Pl, W as W0, cl, fm, mx, mt, step, pm, tn, tp, texPt, texVec, texLhs, texPl, dotV, n2V, subV, addV, mulV, choiceOf, pick, shuffle, coin, randInt, retry,
  distForm, distFormOfNum, formField, texDistForm, distText, texDistNumer, distValue, type DistForm, type Dist, distOfNum, texSurd, fixMinus, aligned,
} from "./util-k12-k7";

export { fixMinus };
export { distPointPlane, footPointPlane, rvInts, distPointLine } from "./util-k12-k7";

/** Fehlerkarte für ein Zahlfeld: Wert, kurze Meldung, nächster Handgriff (ohne Lösung), Zeile im Lösungsweg;
 *  why = Denkfehler (ohne Lösung), short = korrigierte Zeile (erst nach dem 2. Versuch), tag/rule = Stichwort und Regelsatz */
export const fe = (value: number, message: string, next: string, row = 0, why?: string, short?: string, tag?: string, rule?: string): Mistake => ({
  ...pm(cl(value), message, why, next, row, short),
  ...(tag ? { tag } : {}),
  ...(rule ? { rule } : {}),
});

/** Zahlfeld-Schritt: `lead ☐ trail` mit Fehlerkarten, Tipp, Antworttext und Lösungsweg */
export interface NumStepOpts {
  instr: string;
  lead: string;
  trail?: string;
  answer: number;
  mistakes?: Mistake[];
  hint: string;
  expl?: string;
  worked: WorkedLine[];
  unit?: string;
  width?: number;
  round?: number;
  roundLabel?: string;
  before?: Content[];
}
export function numStep(o: NumStepOpts) {
  const extra: Partial<Parameters<typeof N>[2]> = { width: o.width ?? 3, ...(o.unit ? { unit: o.unit } : {}), ...(o.round !== undefined ? { round: o.round } : {}), ...(o.roundLabel ? { roundLabel: o.roundLabel } : {}) };
  const f = mx().t(o.lead).num(o.answer, o.mistakes ?? [], extra as never).t(o.trail ?? "");
  return step(o.instr, [...(o.before ?? []), f.done("left")], o.hint, o.expl ?? o.hint, o.worked);
}
/** Abstandsfeld-Schritt (Zahl, Bruch, a√b …) – Fehlerkarten nur bei ganzzahliger Form (Zahlfeld) */
export function formStep(o: { instr: string; lead: string; form: DistForm; trail?: string; unit?: string; mistakes?: Mistake[]; hint: string; expl?: string; worked: WorkedLine[]; before?: Content[] }) {
  const f = formField(o.lead, o.form, { trail: o.trail, unit: o.unit, mistakes: o.mistakes });
  return step(o.instr, [...(o.before ?? []), f], o.hint, o.expl ?? o.hint, o.worked);
}

/** Gegenprobe im Generator: bei Abweichung Ausnahme (der Selbsttest zeigt sie sofort) */
export function ensure(cond: boolean, msg: string): void {
  if (!cond) throw new Error("K7A-Gegenprobe: " + msg);
}

/** Zeilen untereinander, linksbündig (Gegebenes: Ebene, Punkt, Gerade) */
export const givenLines = (rows: readonly string[]): MathContent => mt(`\\begin{aligned}${rows.map((r) => `&${r}`).join("\\\\")}\\end{aligned}`);
/** Punkt als Formel R\left(1\,|\,2\,|\,3\right), mit Einheit hinter jeder Koordinate */
export const pt = (name: string, p: readonly number[], unit?: string): string => texPt(name, p, { unit });
/** Koordinatengleichung als Formel (E\colon\ …) */
export const eqn = (E: Pl, name = "E"): string => texPl(E, name);
/** Normalengleichung (x⃗ − p⃗) · n⃗ = 0 */
export const normalForm = (p: readonly number[], n: readonly number[], name = "E"): string => `${name}\\colon\\ \\left(\\vec{x}-${texVec(p)}\\right)\\cdot ${texVec(n)}=0`;
/** Wert mit Betragsstrichen: \left|…\right| */
export const ab = (x: string): string => `\\left|${x}\\right|`;
/** √(n₁² + n₂² + n₃²) mit eingesetzten Zahlen und Ergebnis: `\sqrt{1^{2}+2^{2}+2^{2}}=\sqrt{9}=3` */
export function texNormTerm(n: readonly number[]): string {
  const sq = n.map((c) => `${tp(c)}^{2}`).join("+");
  const n2 = n2V(n);
  const r = Math.sqrt(n2);
  return Number.isInteger(r) ? `\\sqrt{${sq}}=\\sqrt{${tn(n2)}}=${tn(r)}` : `\\sqrt{${sq}}=\\sqrt{${tn(n2)}}`;
}
/** Betrag |n| als Text „3“ oder „√6“ */
export const normText = (n: readonly number[]): string => { const n2 = n2V(n); const r = Math.sqrt(n2); return Number.isInteger(r) ? String(r) : `√${n2}`; };
/** Reihenfolge der Spalten/Tipps: Zeilen eines aligned-Blocks */
export { aligned };


/** a + c·v als TeX (c ≠ 0): 7+2t, -t, 2t (a = 0 entfällt), 4-3t */
export function linT(a: number, c: number, v = "t"): string {
  const cs = Math.abs(c) === 1 ? v : `${tn(Math.abs(c))}${v}`;
  if (a === 0) return c < 0 ? `-${cs}` : cs;
  return `${tn(a)}${c < 0 ? "-" : "+"}${cs}`;
}
/** Summanden zu einer Summe verbinden (zwischen Summanden „+“, wenn der nächste nicht mit „-“ beginnt) */
export function joinTerms(ts: readonly string[]): string {
  return ts.filter((x) => x !== "").reduce((acc, x, i) => (i === 0 ? x : acc + (x.startsWith("-") ? "" : "+") + x), "");
}
/** n₁(R₁ + n₁t) + n₂(R₂ + n₂t) + n₃(R₃ + n₃t): Lotgerade in die Koordinatengleichung eingesetzt (Faktor 1 entfällt, Nullkoeffizienten entfallen) */
export function texSubst(E: Pl, R: readonly number[], v = "t"): string {
  return joinTerms(E.n.map((ni, i) => {
    if (ni === 0) return "";
    const inner = `\\left(${linT(R[i], ni, v)}\\right)`;
    return ni === 1 ? inner : ni === -1 ? `-${inner}` : `${tn(ni)}${inner}`;
  }));
}
/** Zeilen zur Lösung der linearen Gleichung `nR + |n|²·t = d₀`; mit unit (z. B. "m") steht die Einheit in jeder Zeile (t ist dimensionslos, die Einheit kürzt sich) */
export function tSolveLines(E: Pl, R: readonly number[], unit?: string): string[] {
  const nR = dotV(E.n, R), n2 = n2V(E.n);
  const t = (E.d - nR) / n2;
  const U = unit ? `\\,\\text{${unit}}` : "";
  if (!unit) {
    return [
      `${texSubst(E, R)}=${tn(E.d)}`,
      `${linT(nR, n2)}=${tn(E.d)}`,
      `${n2 === 1 ? "" : tn(n2)}t=${tn(E.d)}-${tp(nR)}=${tn(E.d - nR)}`,
      `t=\\frac{${tn(E.d - nR)}}{${tn(n2)}}=${tn(t)}`,
    ];
  }
  return [
    `\\left[${texSubst(E, R)}\\right]${U}=${tn(E.d)}${U}`,
    `\\left(${linT(nR, n2)}\\right)${U}=${tn(E.d)}${U}`,
    `${n2 === 1 ? "" : tn(n2)}t${U}=\\left(${tn(E.d)}-${tp(nR)}\\right)${U}=${tn(E.d - nR)}${U}`,
    `t=\\frac{${tn(E.d - nR)}${U}}{${tn(n2)}${U}}=${tn(t)}`,
  ];
}

/** Punktfeld P(☐ | ☐ | ☐) mit Bedingung (Gruppe vec, z. B. onPlane): sample = Musterlösung */
export function ptRule(name: string, sample: readonly number[], rule: NonNullable<MathContent["groups"]>[number] extends infer G ? (G extends { kind: "vec"; rule: infer R } ? R : never) : never, o: { gname?: string; unit?: string } = {}): MathContent {
  const f = mx().t(`${name}\\left(`);
  const i0 = f.slots.length;
  sample.forEach((x, i) => { if (i) f.t("\\,|\\,"); f.num(x, [], { width: 3 }); });
  f.t("\\right)");
  f.groups.push({ kind: "vec", v: [i0, i0 + 1, i0 + 2], rule, ...(o.gname ? { name: o.gname } : {}) });
  return f.done("left");
}

/** Satz mit Einheit für Maße: „x₁, x₂, x₃ in m“ */
export const UNIT_NOTE = "Koordinaten in m";

/** Rechenzeile für das Skalarprodukt n · R mit Zahlen (negative Zahlen in Klammern) */
export const texDotNum = (n: readonly number[], r: readonly number[]): string => n.map((c, i) => `${tp(c)}\\cdot ${tp(r[i])}`).join("+");

/** n·R − d₀ mit Einsetzen, Einzelprodukten und Ergebnis: `2·(−3)+… − (−5) = −6 − 3 − … = −18` (negative Zahlen in Klammern, d₀ = 0 entfällt) */
export function texNumerChain(n: readonly number[], R: readonly number[], d0: number): string {
  const prods = n.map((x, i) => x * R[i]);
  const expr = n.map((x, i) => `${tp(x)}\\cdot ${tp(R[i])}`).join("+");
  const num = prods.reduce((a, b) => a + b, 0) - d0;
  if (d0 === 0) return `${expr}=${joinTerms(prods.map((x) => tn(x)))}=${tn(num)}`;
  const d0Part = d0 < 0 ? `-\\left(${tn(d0)}\\right)` : `-${tn(d0)}`;
  const mid = joinTerms(prods.map((x) => tn(x))) + (d0 < 0 ? `+${tn(-d0)}` : `-${tn(d0)}`);
  return `${expr}${d0Part}=${mid}=${tn(num)}`;
}

// ---------------------------------------------------------------------------
// Lösungsweg-Zeilen: lange Summen von Produkten (3 und mehr) werden nach dem zweiten „+“ umgebrochen, „=“-Ketten zeilenweise (≤ 450 px bei 375 px)

/** oberste „=“ bzw. „+“ (außerhalb von { }, \left…\right) */
function topSplit(tex: string, ch: "=" | "+"): number[] {
  const at: number[] = [];
  let depth = 0;
  for (let i = 0; i < tex.length; i++) {
    if (tex.startsWith("\\left", i)) { depth++; i += 4; continue; }
    if (tex.startsWith("\\right", i)) { depth--; i += 5; continue; }
    const c = tex[i];
    if (c === "{") depth++;
    else if (c === "}") depth--;
    else if (c === ch && depth === 0 && i > 0) at.push(i);
  }
  return at;
}
/** Summe mit mindestens drei Produkten: nach dem zweiten Plus in zwei Zeilen */
function breakSum(tex: string, prefix = 0): string[] {
  const plus = topSplit(tex, "+");
  const prods = (tex.match(/\\cdot/g) ?? []).length;
  if (prefix > 14 && plus.length >= 2 && prods >= 3) return [tex.slice(0, plus[0]), `\\quad ${tex.slice(plus[0])}`];
  if (plus.length >= 2 && prods >= 3) return [tex.slice(0, plus[1]), `\\quad ${tex.slice(plus[1])}`];
  return [tex];
}
export function breakChain(math: string): string {
  if (math.includes("\\begin{aligned}")) return math;
  const eq = topSplit(math, "=");
  const pieces: string[] = [];
  let last = 0;
  for (const i of eq) { pieces.push(math.slice(last, i)); last = i; }
  pieces.push(math.slice(last));
  const rows: string[] = [];
  pieces.forEach((pc, k) => {
    const lines = breakSum(pc, k === 1 ? rows[rows.length - 1].length : 0);
    if (k === 0) rows.push(...lines);
    else if (k === 1) { rows[rows.length - 1] += lines[0]; rows.push(...lines.slice(1)); }
    else { rows.push(`{}${lines[0]}`, ...lines.slice(1)); }
  });
  const needs = rows.length > 1 && (rows.some((r, i) => i > 0 && r.startsWith("\\quad")) );
  return needs ? `\\begin{aligned}${rows.map((r) => `&${r}`).join("\\\\")}\\end{aligned}` : math;
}
export const W = (title: string, t: string, math?: string, calc?: string[]) => W0(title, t, math ? breakChain(math) : math, calc);

/** Gegenvektor-Schreibweise: Wert mit Vorzeichen als Zahl für Formeln */
export const sg = (x: number): string => (x < 0 ? `-${tn(-x)}` : `+${tn(x)}`);

export type { WorkedLine, Rng, Pl, V3, Dist };
export { cl, fm, mx, mt, step, pm, tn, tp, texPt, texVec, texLhs, texPl, dotV, n2V, subV, addV, mulV, choiceOf, pick, shuffle, coin, randInt, retry, distForm, distFormOfNum, formField, texDistForm, distText, texDistNumer, distValue, distOfNum, texSurd };
export type { DistForm };

// ===========================================================================
// Gleichartige, voneinander unabhängige Teilschritte zu EINEM Schritt (AUFGABEN-REGELN §2.2)

type AnyStep = ReturnType<typeof step>;
/** Zeilen-Verweise (row) der Fehlerkarten um offset verschieben (tief kopiert) */
function shiftRows<T>(x: T, map: (row: number) => number): T {
  if (Array.isArray(x)) return x.map((e) => shiftRows(e, map)) as unknown as T;
  if (x && typeof x === "object") {
    const o: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(x as Record<string, unknown>)) {
      o[k] = k === "mistakes" && Array.isArray(v) ? v.map((m) => ({ ...(m as object), row: map(((m as { row?: number }).row) ?? 0) })) : shiftRows(v, map);
    }
    return o as T;
  }
  return x;
}
/** Formeln mit Lücken (ohne Gruppen) zu einer Zeile verbinden: Lückennummern verschieben */
function joinMathLine(parts: MathContent[], sep: string): MathContent {
  let tex = "";
  const slots: NonNullable<MathContent["slots"]> = [];
  parts.forEach((m, k) => {
    const off = slots.length;
    tex += (k ? sep : "") + m.tex.replace(/\\slot\{(\d+)\}/g, (_s, i) => `\\slot{${Number(i) + off}}`);
    slots.push(...(m.slots ?? []));
  });
  return { t: "math", tex, slots, align: "left" };
}
/**
 * Mehrere voneinander unabhängige, gleichartige Schritte zu einem Schritt zusammenlegen: Inhalte untereinander
 * (mit line = true die Formeln mit Lücken zu EINER Zeile, die auf Handy-Breite umbricht), Tipp/Erklärung zusammengeführt,
 * Lösungsweg mit den Zeilen aller Teile (Zeilen-Verweise der Fehlerkarten werden angepasst).
 */
export function mergeSteps(instruction: string, parts: readonly AnyStep[], o: { hint?: string; expl?: string; line?: boolean; sep?: string; before?: Content[] } = {}): AnyStep {
  const content: Content[] = [...(o.before ?? [])];
  const worked: WorkedLine[] = [];
  const hints: string[] = [];
  const expls: string[] = [];
  const shows: Content[] = [];
  const bodies: Content[][] = [];
  for (const p of parts) {
    // gleiche Lösungsweg-Zeilen (z. B. gemeinsame Gleichung) nur einmal zeigen; Zeilen-Verweise umrechnen
    const idx = (p.worked ?? []).map((w) => {
      const key = JSON.stringify(w);
      const at = worked.findIndex((x) => JSON.stringify(x) === key);
      if (at >= 0) return at;
      worked.push(w);
      return worked.length - 1;
    });
    bodies.push(shiftRows(p.content, (r) => idx[r] ?? r));
    if (!hints.includes(p.hint)) hints.push(p.hint);
    expls.push(p.explanation);
    if (p.hintShow) shows.push(...p.hintShow);
  }
  const maths = bodies.flat();
  const joinable = o.line && maths.length > 0 && maths.every((c) => c.t === "math" && !(c as MathContent).groups);
  if (joinable) content.push(joinMathLine(maths as MathContent[], o.sep ?? "\\qquad "));
  else content.push(...maths);
  const s = step(instruction, content, o.hint ?? hints.join(" "), o.expl ?? expls.join("; "), worked);
  if (shows.length) s.hintShow = shows;
  return s;
}
