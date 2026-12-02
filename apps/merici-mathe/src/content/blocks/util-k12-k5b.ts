// Jahrgang 12/13 · Kapitel 5 (Teil B: Geraden 5.4, Ebenen 5.7, Pfeilbild/Quader/Beweis 5.3): gemeinsame Helfer für util-k12-k5b-*.ts.
// Baut auf util-k12-k5.ts auf (nur importieren); Siehe scratchpad q/DESIGN-KAP5.md und q/INFRA-VEK.md.

import type { BlockDef, Content, MathContent, Rng, VecRule } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  breakEq, fixMinus, wl, addV, blk, byLevel, choiceOf, cl, fm, mt, mulV, mx, retry, subV, tn, tp, texCol, texVec, unitTex, type V3, type Wrong, type Mx,
  isZeroV, randDir, randV, randInt, pick, crossV, onLine, onPlane, isCollinear,
} from "./util-k12-k5";

export const gen = (g: (rng: Rng) => Draft | null) => (_l: number, rng: Rng) => retry(() => g(rng));
export const regIn = (list: BlockDef[]) => (id: string, g1: (r: Rng) => Draft | null, g2: (r: Rng) => Draft | null, g3: (r: Rng) => Draft | null) => list.push(blk(id, byLevel(gen(g1), gen(g2), gen(g3))));
export const colTxt = (v: readonly number[], unit?: string) => `(${v.map(fm).join(" | ")})ᵀ${unit ? " " + unit : ""}`;
export const ptTxt = (name: string, p: readonly number[], unit?: string) => `${name}(${p.map((x) => fm(x) + (unit ? " " + unit : "")).join(" | ")})`;

export interface Gl { p: V3; u: V3 }
export interface Pl { p: V3; u: V3; w: V3 }
export const lineAt = (g: Gl, t: number): V3 => addV(g.p, mulV(g.u, t));
export const planeAt = (E: Pl, r: number, s: number): V3 => addV(E.p, addV(mulV(E.u, r), mulV(E.w, s)));
export { onLine, onPlane, isCollinear };

/** Formel in Option/Text: $…$ */
export const dl = (tex: string): string => `$${tex}$`;
/** Spaltenvektor als Optionstext */
export const optVec = (v: readonly number[]): string => dl(texVec(v));

/** Zufällige Gerade: Stützvektor in [pLo, pHi], Richtung teilerfremd */
export function randGl(rng: Rng, o: { pLo?: number; pHi?: number; dMax?: number; maxZeros?: number; minZeros?: number } = {}): Gl {
  return retry(() => {
    const u = randDir(rng, o.dMax ?? 3, { maxZeros: o.maxZeros ?? 1 });
    if (o.minZeros !== undefined && u.filter((x) => x === 0).length < o.minZeros) return null;
    return { p: randV(rng, o.pLo ?? -4, o.pHi ?? 6), u };
  });
}
/** Zufällige Ebene mit unabhängigen Spannvektoren */
export function randPl(rng: Rng, o: { pLo?: number; pHi?: number; dLo?: number; dHi?: number; maxZeros?: number } = {}): Pl {
  return retry(() => {
    const u = randV(rng, o.dLo ?? -3, o.dHi ?? 4, { maxZeros: o.maxZeros ?? 1 });
    const w = randV(rng, o.dLo ?? -3, o.dHi ?? 4, { maxZeros: o.maxZeros ?? 1 });
    if (isZeroV(u) || isZeroV(w) || isZeroV(crossV(u, w))) return null;
    return { p: randV(rng, o.pLo ?? -4, o.pHi ?? 6), u, w };
  });
}

// ---------------------------------------------------------------------------
// Gleichungsfelder: g: x = (☐ ☐ ☐) + t·(☐ ☐ ☐) bzw. E: x = … + r·… + s·…

export interface GlOpts {
  par?: string;
  /** Unit hinter jedem Vektor (\text{m}) */
  unit?: string;
  pWrongs?: readonly Wrong[];
  uWrongs?: readonly Wrong[];
  /** Regeln statt fester Lösung (Prüfung der Bedingung) */
  pRule?: VecRule;
  uRule?: VecRule;
  pNot?: number[][];
  uNot?: number[][];
  /** ganze Gleichung als „dieselbe Gerade“ */
  line?: { of: { p: readonly number[]; u: readonly number[] }; differ?: boolean };
}
/** Geradengleichung mit Feldern; ohne Regeln feste Lösung p, u (Musterlösung bei Regeln) */
export function glInput(name: string, p: readonly number[], u: readonly number[], o: GlOpts = {}): MathContent {
  const f = mx().t(`${name}\\colon\\ \\vec{x}=`);
  const i0 = f.slots.length;
  f.col(p, { wrongs: o.pWrongs, rule: o.pRule, not: o.pNot, name: "Stützvektor", width: 3 });
  f.t(unitTex(o.unit)).t(`+${o.par ?? "t"}\\cdot `);
  const i1 = f.slots.length;
  f.col(u, { wrongs: o.uWrongs, rule: o.uRule, not: o.uNot, name: "Richtungsvektor", width: 3 });
  f.t(unitTex(o.unit));
  const out = f.done("left");
  if (o.line) {
    out.groups = [...(out.groups ?? []), { kind: "line", p: [i0, i0 + 1, i0 + 2], u: [i1, i1 + 1, i1 + 2], of: { p: [...o.line.of.p], u: [...o.line.of.u] }, ...(o.line.differ ? { differ: true } : {}) }];
  }
  return out;
}

export interface PlOpts {
  pars?: [string, string];
  unit?: string;
  pWrongs?: readonly Wrong[];
  uWrongs?: readonly Wrong[];
  wWrongs?: readonly Wrong[];
  /** ganze Gleichung als „dieselbe Ebene“ */
  plane?: { of: { p: readonly number[]; u: readonly number[]; w: readonly number[] }; differ?: boolean };
  pRule?: VecRule;
  uRule?: VecRule;
  wRule?: VecRule;
}
/** Ebenengleichung in zwei Zeilen (schmale Bildschirme): E: x = Stützvektor / + r·… + s·… */
export function plInput(name: string, p: readonly number[], u: readonly number[], w: readonly number[], o: PlOpts = {}): MathContent {
  const [r, s] = o.pars ?? ["r", "s"];
  const f = mx().t(`\\begin{aligned}${name}\\colon\\ \\vec{x}&=`);
  const i0 = f.slots.length;
  f.col(p, { wrongs: o.pWrongs, rule: o.pRule, width: 3 });
  f.t(`${unitTex(o.unit)}\\\\&\\quad+${r}\\cdot `);
  const i1 = f.slots.length;
  f.col(u, { wrongs: o.uWrongs, rule: o.uRule, width: 3 });
  f.t(`${unitTex(o.unit)}${o.unit ? `\\\\&\\quad` : ""}+${s}\\cdot `);
  const i2 = f.slots.length;
  f.col(w, { wrongs: o.wWrongs, rule: o.wRule, width: 3 });
  f.t(`${unitTex(o.unit)}\\end{aligned}`);
  const out = f.done("left");
  if (o.plane) {
    out.groups = [...(out.groups ?? []), { kind: "plane", p: [i0, i0 + 1, i0 + 2], u: [i1, i1 + 1, i1 + 2], w: [i2, i2 + 1, i2 + 2], of: { p: [...o.plane.of.p], u: [...o.plane.of.u], w: [...o.plane.of.w] }, ...(o.plane.differ ? { differ: true } : {}) }];
  }
  return out;
}

/** Gegebene Gerade/Ebene als Formelzeile (ohne Lücken), Ebenen in zwei Zeilen */
export const lineGiven = (name: string, p: readonly number[], u: readonly number[], o: { par?: string; unit?: string; punit?: string } = {}): Content =>
  mt(`${name}\\colon\\ \\vec{x}=${texVec(p, { unit: o.punit ?? o.unit })}+${o.par ?? "t"}\\cdot ${texVec(u, { unit: o.unit })}`);
export const planeGiven = (name: string, p: readonly number[], u: readonly number[], w: readonly number[], o: { unit?: string } = {}): Content =>
  mt(`\\begin{aligned}${name}\\colon\\ \\vec{x}&=${texVec(p, o)}\\\\&\\quad+r\\cdot ${texVec(u, o)}+s\\cdot ${texVec(w, o)}\\end{aligned}`);

/** Zeilenzeichen I, II, III */
export const ROW = ["\\text{I}", "\\text{II}", "\\text{III}"];
export const ROWS_T = ["I", "II", "III"];

/** Summand f·x mit Vorzeichen: Faktor 1 entfällt, f = 0 oder x = 0 entfällt ganz; negative Werte als Minuszeichen */
export function sumTerm(f: number, x: number): string {
  if (f === 0 || x === 0) return "";
  if (Math.abs(f) === 1) return `${(f < 0) !== (x < 0) ? "-" : "+"}${tn(Math.abs(x))}`;
  return `${f < 0 ? "-" : "+"}${tn(Math.abs(f))}\\cdot ${tp(x)}`;
}
/** Zeile a + t·b (Faktor 1 und Nullsummanden entfallen) */
export const rowTex = (a: number, t: number, b: number): string => `${tn(a)}${sumTerm(t, b)}`;
/** Summand f·(TeX-Stück) mit Vorzeichen: f = 0 entfällt, 1 ohne Faktor, negative Faktoren als Minus */
export function addTerm(f: number, tex: string): string {
  if (f === 0) return "";
  if (f === 1) return `+${tex}`;
  if (f === -1) return `-${tex}`;
  return `${f < 0 ? "-" : "+"}${tn(Math.abs(f))}\\cdot ${tex}`;
}
/** Faktor vor einem Stück TeX: 1 entfällt, −1 als Minus */
export const mulTex = (t: number, tex: string): string => (t === 1 ? tex : t === -1 ? `-${tex}` : `${tp(t)}\\cdot ${tex}`);
/** Zeile „a + c·t“ mit Vorzeichenregeln: c = ±1 ohne Faktor, a = 0 ohne Summand */
export function rowEqTex(a: number, c: number, v = "t"): string {
  const abs = Math.abs(c) === 1 ? v : `${tn(Math.abs(c))}\\cdot ${v}`;
  if (a === 0) return c < 0 ? `-${abs}` : abs;
  return `${tn(a)}${c < 0 ? "-" : "+"}${abs}`;
}
/** Lösung von p + c·t = rhs nach t: Bruch nur, wenn der Faktor nicht 1 ist */
export function tSolve(rhs: number, p: number, c: number, t: number): string {
  const num = rhs === 0 ? tn(-p) : p === 0 ? tn(rhs) : `${tn(rhs)}-${tp(p)}`;
  const numOnly = rhs === 0 && p === 0 ? "0" : num;
  if (c === 1) return rhs === 0 || p === 0 ? `t=${tn(t)}` : `t=${numOnly}=${tn(t)}`;
  return `t=\\frac{${numOnly}}{${tp(c)}}=${tn(t)}`;
}
/** Zeile a + r·b + s·c (Faktor 1 und Nullsummanden entfallen) */
export const rowTex2 = (a: number, r: number, b: number, s: number, c: number): string => `${tn(a)}${sumTerm(r, b)}${sumTerm(s, c)}`;
/** Verhältnis r = n/d = k, ohne Bruch bei d = 1 */
export const ratioTex = (v: string, n: number, d: number, k: number): string => (d === 1 ? `${v}=${tn(k)}` : `${v}=\\frac{${tn(n)}}{${tp(d)}}=${tn(k)}`);

/** typische Fehler beim Berechnen von p + t·u (für Punktfelder) */
export function atWrongs(p: readonly number[], u: readonly number[], t: number): Wrong[] {
  const w: Wrong[] = [];
  w.push({ v: u, message: "Das ist nur der Richtungsvektor; der Stützvektor gehört dazu.", next: "Setze den Parameterwert ein und addiere das Ergebnis zum Stützvektor." });
  if (t !== 1) w.push({ v: addV(p, u), message: "Das ist der Punkt für einen anderen Parameterwert (einmal den Richtungsvektor addiert); hier wird mit dem gegebenen Wert multipliziert.", next: "Multipliziere zuerst den Richtungsvektor mit dem Parameterwert." });
  if (t !== 0) w.push({ v: subV(p, mulV(u, t)), message: "Prüfe das Vorzeichen: Der Richtungsvektor wird mit dem Parameterwert multipliziert und zum Stützvektor addiert.", next: "Multipliziere Zeile für Zeile, dann addiere." });
  w.push({ v: p.map((x) => x + t), message: "Der Parameterwert wird mit dem Richtungsvektor multipliziert, nicht zu den Komponenten addiert.", next: "Multipliziere jede Komponente des Richtungsvektors mit dem Parameterwert." });
  return w;
}
/** Verbindungsvektor-Fehler: Gegenvektor, Summe */
export function diffWrongs(A: readonly number[], B: readonly number[], from = "A", to = "B"): Wrong[] {
  return [
    { v: subV(A, B), message: `Das ist der Gegenvektor (von ${to} nach ${from}); „Spitze minus Fuß“ heißt ${to} − ${from}.`, next: "Der Vektor zeigt vom Fuß zur Spitze: Spitze minus Fuß." },
    { v: addV(A, B), message: "Du hast addiert; ein Verbindungsvektor entsteht durch Subtrahieren.", next: "Spitze minus Fuß, Zeile für Zeile." },
  ];
}

/** Ja/Nein-Auswahl in zufälliger Reihenfolge: o = [Text A, Text B], rightIdx = Index der richtigen Option; m = Rückmeldung für die falsche */
export function ynChoice(rng: Rng, o: readonly [string, string], rightIdx: number, m: { message: string; next: string; row?: number; short?: string; why?: string }): Content {
  return choiceOf(rng, o[rightIdx], [{ text: o[1 - rightIdx], message: m.message, next: m.next, ...(m.short ? { short: m.short } : {}), ...(m.why ? { why: m.why } : {}) }], m.row ?? 0);
}
/** Auswahlzahl-Zeilen: Zahl mit Nachkommastellen ≤ 2 */
export const half = (x: number): boolean => Math.abs(x * 2 - Math.round(x * 2)) < 1e-9;
export type { Draft, V3, Wrong, Mx };
export { cl, mt, texCol, texVec, tn, tp, choiceOf, pick, randInt, subV, addV, mulV, fm };

/** Lösungsweg-Zeile: Ketten mit „=“ und lange Aufzählungen (`,\\quad`) werden in Zeilen gesetzt (375 px) */
function splitQuad(tex: string): string {
  if (tex.length < 60 || /\\begin\{aligned\}/.test(tex)) return tex;
  const parts: string[] = [];
  let depth = 0, cur = "";
  for (let i = 0; i < tex.length; i++) {
    const ch = tex[i];
    if (ch === "{") depth++;
    if (ch === "}") depth--;
    if (depth === 0 && tex.startsWith(",\\quad", i) && !/\\(left|right)$/.test(cur)) { parts.push(cur.trim()); cur = ""; i += 5; continue; }
    cur += ch;
  }
  parts.push(cur.trim());
  return parts.length < 2 ? tex : `\\begin{aligned}${parts.map((p) => `&${p}`).join("\\\\")}\\end{aligned}`;
}
export const W = (title: string, t: string, math?: string, calc?: string[]) => wl(title, t, math ? breakEq(splitQuad(fixMinus(math))) : math, calc);
