// Jahrgang 12/13 · Kapitel 8 (Zufallsexperimente und Zufallsgrößen): gemeinsame Bausteine für k12-k8a, -k8b, -k8c.
// Siehe scratchpad q/DESIGN-KAP8.md, Abschnitt 0.3. Erweiterungen NUR additiv am Dateiende (neue Exporte), nie Signaturen ändern.
//
// §1 Rationales (Rat) und Zahlenanzeige (Text, TeX, Inline für Tabellen/Äste)
// §2 Verteilung (Dist) mit E, V, σ, a·X + b, Ereignisse P(X ≥ k) usw.
// §3 Darstellung: Tabellen (tabH/tabV/tabAuto), Säulendiagramm (distBars), Verteilungsdiagramm (distCoord), Baum (growTree/treeContent)
// §4 Lücken: Zahlfeld (nf), Bruchfeld (bf), Formel mit Lücken (fml), Fehlerhinweise
// §5 Lösungsweg-Bausteine (Summen, Einheiten, Geld) und Auswahl-Helfer
// Regeln: alle Wahrscheinlichkeiten exakte Brüche (kein Gleitkomma), Dezimalzahl nur, wenn endlich und ≤ 3 Nachkommastellen.

import { formatNumber } from "../check";
import type { BarGap, Content, Inline, MathContent, MathGroup, MathSlot, Mistake, NumberGap, Rng, SelectGap, TreeBranch } from "../types";
import { N, pm, cl, blk, choiceOf, selGap } from "./util-k12-k2c";
import { mcq, mcqMulti } from "./util-k12-k2";
import { WHEEL_COLORS } from "./util-f7-k6";
import { coin, fmt, mk, pick, randInt, retry, sample, shuffle, step, text, wl, type Coord, type Draft } from "./util-k8-k4";

export { N, pm, cl, blk, choiceOf, selGap, mcq, mcqMulti, coin, fmt, mk, pick, randInt, retry, sample, shuffle, step, text, wl };
export type { Coord, Draft };
export { WHEEL_COLORS } from "./util-f7-k6";

// ===========================================================================
// §1 Rationales

export interface Rat { n: number; d: number }
const gcd = (a: number, b: number): number => { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; };
/** Bruch n/d, gekürzt, Nenner > 0 */
export const rat = (n: number, d = 1): Rat => {
  if (!Number.isInteger(n) || !Number.isInteger(d) || d === 0) throw new Error(`rat: ${n}/${d}`);
  const g = gcd(n, d);
  const s = d < 0 ? -1 : 1;
  return { n: (s * n) / g + 0, d: (s * d) / g };
};
export const R0: Rat = { n: 0, d: 1 };
export const R1: Rat = { n: 1, d: 1 };
export const rAdd = (a: Rat, b: Rat): Rat => rat(a.n * b.d + b.n * a.d, a.d * b.d);
export const rSub = (a: Rat, b: Rat): Rat => rat(a.n * b.d - b.n * a.d, a.d * b.d);
export const rMul = (a: Rat, b: Rat): Rat => rat(a.n * b.n, a.d * b.d);
export const rDiv = (a: Rat, b: Rat): Rat => rat(a.n * b.d, a.d * b.n);
export const rNeg = (a: Rat): Rat => rat(-a.n, a.d);
export const rAbs = (a: Rat): Rat => rat(Math.abs(a.n), a.d);
export const rPow = (a: Rat, k: number): Rat => { let r = R1; for (let i = 0; i < k; i++) r = rMul(r, a); return r; };
export const rVal = (a: Rat): number => cl(a.n / a.d);
export const rEq = (a: Rat, b: Rat): boolean => a.n === b.n && a.d === b.d;
export const rCmp = (a: Rat, b: Rat): number => a.n * b.d - b.n * a.d;
export const rLt = (a: Rat, b: Rat): boolean => rCmp(a, b) < 0;
export const rIsInt = (a: Rat): boolean => a.d === 1;
export const rSign = (a: Rat): -1 | 0 | 1 => (a.n === 0 ? 0 : a.n > 0 ? 1 : -1);
export const rSum = (list: readonly Rat[]): Rat => list.reduce(rAdd, R0);
export const rProd = (list: readonly Rat[]): Rat => list.reduce(rMul, R1);
/** Rat aus Dezimalzahl mit höchstens 4 Nachkommastellen */
export const rDec = (v: number): Rat => rat(Math.round(v * 10000), 10000);
/** Anzahl Nachkommastellen, wenn abbrechend (sonst −1) */
export function rPlaces(a: Rat): number {
  let d = a.d, t = 0, f = 0;
  while (d % 2 === 0) { d /= 2; t++; }
  while (d % 5 === 0) { d /= 5; f++; }
  return d === 1 ? Math.max(t, f) : -1;
}
/** endlich und höchstens `max` Nachkommastellen? */
export const rIsDec = (a: Rat, max = 3): boolean => { const p = rPlaces(a); return p >= 0 && p <= max; };

/** Darstellungsart: "auto" = ganze/endliche Dezimalzahl (≤ 3 Stellen), sonst Bruch · "frac" = Bruch · "dec" = Dezimalzahl · "pct" = Prozent */
export type Sty = "auto" | "frac" | "dec" | "pct";
const mn = (s: string): string => s.replace(/-/g, "−");
const decOf = (a: Rat): string => {
  const p = rPlaces(a);
  if (p < 0) throw new Error(`Dezimaldarstellung unmöglich: ${a.n}/${a.d}`);
  const v = Math.abs(a.n) / a.d;
  return (a.n < 0 ? "-" : "") + v.toFixed(p).replace(".", "{,}");
};
const useDec = (a: Rat, sty: Sty): boolean => (a.d === 1 ? true : sty === "dec" ? true : sty === "frac" ? false : rIsDec(a, 3));
/** TeX: 3, 0{,}25, \frac{3}{8}, -\frac{1}{2} */
export function rTex(a: Rat, sty: Sty = "auto"): string {
  if (sty === "pct") { const p = rMul(a, rat(100)); return `${decOfFlex(p)}\\,\\%`; }
  if (useDec(a, sty)) return a.d === 1 ? String(a.n) : decOf(a);
  return `${a.n < 0 ? "-" : ""}\\frac{${Math.abs(a.n)}}{${a.d}}`;
}
function decOfFlex(a: Rat): string { return a.d === 1 ? String(a.n) : decOf(a); }
/** TeX, bei negativen Zahlen in Klammern */
export const rTexP = (a: Rat, sty: Sty = "auto"): string => (a.n < 0 ? `\\left(${rTex(a, sty)}\\right)` : rTex(a, sty));
/** Text mit Minus „−“ und Dezimalkomma: 3, 0,25, 3/8 */
export function rText(a: Rat, sty: Sty = "auto"): string {
  if (sty === "pct") { const p = rMul(a, rat(100)); return mn(decOfFlex(p).replace("{,}", ",")) + " %"; }
  if (useDec(a, sty)) return mn(a.d === 1 ? String(a.n) : decOf(a).replace("{,}", ","));
  return `${a.n < 0 ? "−" : ""}${Math.abs(a.n)}/${a.d}`;
}
/** für Tabellenzellen und Äste: Zahl/Dezimalzahl als Text, sonst Bruch-Inline (mit Einheit hinter dem Wert) */
export function rIn(a: Rat, sty: Sty = "auto", unit?: string): Inline[] {
  const u = unit ? [` ${unit}`] : [];
  if (sty === "pct" || useDec(a, sty)) return [rText(a, sty), ...u];
  return [{ frac: { num: a.n, den: a.d } }, ...u];
}
/** Bruch zum Eintippen/als Bruch ohne Lücke (immer Bruch, auch ganze Zahl als Zahl) */
export const rFracIn = (a: Rat): Inline => (a.d === 1 ? String(a.n) : { frac: { num: a.n, den: a.d } });
/** ganze Zahl als Text mit Minus */
export const iText = (v: number): string => mn(String(v));

// Zahlen in Text und TeX
export const num2 = (v: number, places = 2): string => mn(v.toFixed(places).replace(".", ","));
/** Zahl (Dezimalzahl) als Text mit Komma, ohne Endnullen */
export const fn = (v: number): string => fmt(cl(v));
/** Geldbetrag als Text: 1,50 € (zwei Stellen) */
export const moneyText = (v: number, unit = "€"): string => `${num2(v, 2)} ${unit}`;
/** Geldbetrag als TeX: 1{,}50\,\text{€} (mit Minus als „-“) */
export const moneyTex = (v: number, unit = "€"): string => `${(v < 0 ? "-" : "") + Math.abs(v).toFixed(2).replace(".", "{,}")}\\,\\text{${unit}}`;
/** Zahl als TeX (Dezimalkomma, Minus „-“) */
export const nTex = (v: number): string => { const r = cl(v); const [i, f] = String(Math.abs(r)).split("."); return (r < 0 ? "-" : "") + i + (f ? `{,}${f}` : ""); };
/** Zahl mit Einheit als TeX: 3\,\text{€} */
export const uTex = (tex: string, unit?: string): string => (unit ? `${tex}\\,\\text{${unit}}` : tex);
/** negativer Wert in Klammern (TeX) für Einsetzen */
export const wrapNeg = (tex: string): string => (tex.startsWith("-") ? `\\left(${tex}\\right)` : tex);
/** Summe aus TeX-Gliedern: ["a", "-b", "c"] → a-b+c */
export const joinSum = (parts: string[]): string => parts.reduce((s, t, i) => s + (i > 0 && !t.startsWith("-") ? "+" : "") + t, "");
/** TeX-Produkt, Faktor 1 entfällt nicht (Wahrscheinlichkeiten und Werte werden gezeigt) */
export const joinProd = (parts: string[]): string => parts.join("\\cdot ");

// ===========================================================================
// §2 Verteilung

export interface Dist { xs: number[]; ps: Rat[] }
const xr = (x: number): Rat => rat(Math.round(x * 1000), 1000);
/** Verteilung mit Prüfung: Summe 1, alle p ∈ [0; 1], gleiche Länge, xs verschieden und aufsteigend */
export function dist(xs: number[], ps: Rat[]): Dist {
  if (xs.length !== ps.length || !xs.length) throw new Error("dist: Längen");
  for (let i = 1; i < xs.length; i++) if (!(xs[i] > xs[i - 1])) throw new Error("dist: xs nicht aufsteigend");
  if (ps.some((p) => rLt(p, R0) || rLt(R1, p))) throw new Error("dist: p außerhalb [0; 1]");
  if (!rEq(rSum(ps), R1)) throw new Error(`dist: Summe ${rSum(ps).n}/${rSum(ps).d}`);
  return { xs, ps };
}
/** Verteilung aus Anzahlen (günstig/alle), xs aufsteigend */
export const distOfCounts = (xs: number[], counts: number[]): Dist => { const t = counts.reduce((a, b) => a + b, 0); return dist(xs, counts.map((c) => rat(c, t))); };
export const pmf = (d: Dist, k: number): Rat => { const i = d.xs.indexOf(k); return i < 0 ? R0 : d.ps[i]; };
/** Erwartungswert (exakt) */
export const E = (d: Dist): Rat => rSum(d.xs.map((x, i) => rMul(xr(x), d.ps[i])));
/** Varianz (exakt) = Σ (x − μ)² · P(x) */
export function V(d: Dist): Rat {
  const mu = E(d);
  return rSum(d.xs.map((x, i) => rMul(rMul(rSub(xr(x), mu), rSub(xr(x), mu)), d.ps[i])));
}
export interface Sigma { tex: string; inp: string; val: number; exact?: { coef: number; rad: number; den: number }; rat?: Rat }
/** Standardabweichung: vereinfachte Wurzel c√r/den (r quadratfrei), rational, wenn der Radikand ein Quadrat ist */
export function sigmaOf(v: Rat): Sigma {
  const m = v.n * v.d;
  let c = 1, r = m;
  for (let t = Math.floor(Math.sqrt(m)); t >= 1; t--) if (m % (t * t) === 0) { c = t; r = m / (t * t); break; }
  const g = gcd(c, v.d);
  const coef = c / g, den = v.d / g;
  const val = cl(Math.sqrt(v.n / v.d), 9);
  if (r === 1) { const q = rat(coef, den); return { tex: rTex(q, "frac"), inp: rText(q, "frac"), val, rat: q }; }
  const head = `${coef === 1 ? "" : coef}\\sqrt{${r}}`;
  return { tex: den === 1 ? head : `\\frac{${head}}{${den}}`, inp: `${coef === 1 ? "" : coef}√${r}${den === 1 ? "" : "/" + den}`, val, exact: { coef, rad: r, den } };
}
export const sigma = (d: Dist): Sigma => sigmaOf(V(d));
/** Verteilung von a · X + b (gleiche Werte werden zusammengefasst, aufsteigend) */
export function shiftScale(d: Dist, a: number, b: number): Dist {
  if (a === 0) throw new Error("shiftScale: a = 0");
  const m = new Map<number, Rat>();
  d.xs.forEach((x, i) => { const y = cl(a * x + b, 6); m.set(y, rAdd(m.get(y) ?? R0, d.ps[i])); });
  const ys = [...m.keys()].sort((p, q) => p - q);
  return dist(ys, ys.map((y) => m.get(y)!));
}
/** Verteilung aus Pfaden: Werte und Wahrscheinlichkeiten je Pfad, gleiche Werte werden addiert */
export function distOfPaths(items: { x: number; p: Rat }[]): Dist {
  const m = new Map<number, Rat>();
  for (const it of items) m.set(it.x, rAdd(m.get(it.x) ?? R0, it.p));
  const xs = [...m.keys()].sort((p, q) => p - q);
  return dist(xs, xs.map((x) => m.get(x)!));
}

// Ereignisse P(X ≥ k) usw.
export type Op = "=" | "<=" | ">=" | "<" | ">";
export const opHolds = (op: Op, k: number, x: number): boolean => (op === "=" ? x === k : op === "<=" ? x <= k : op === ">=" ? x >= k : op === "<" ? x < k : x > k);
/** Wahrscheinlichkeit P(X op k) */
export const pEv = (d: Dist, op: Op, k: number): Rat => rSum(d.ps.filter((_, i) => opHolds(op, k, d.xs[i])));
/** Werte, die zum Ereignis gehören */
export const evXs = (d: Dist, op: Op, k: number): number[] => d.xs.filter((x) => opHolds(op, k, x));
const OP_TEX: Record<Op, string> = { "=": "=", "<=": "\\le ", ">=": "\\ge ", "<": "<", ">": ">" };
const OP_TXT: Record<Op, string> = { "=": "=", "<=": "≤", ">=": "≥", "<": "<", ">": ">" };
/** P(X \le 2) als TeX (Zahl mit Minus „-“) */
export const evTex = (op: Op, k: number | string, name = "X"): string => `P(${name}${OP_TEX[op]}${typeof k === "number" ? nTex(k) : k})`;
/** P(X ≤ 2) als Text */
export const evText = (op: Op, k: number | string, name = "X"): string => `P(${name} ${OP_TXT[op]} ${typeof k === "number" ? iText(k) : k})`;
/** in Worten: „höchstens 2“ */
export const evWords = (op: Op, k: number | string): string => `${({ "=": "genau", "<=": "höchstens", ">=": "mindestens", "<": "weniger als", ">": "mehr als" } as const)[op]} ${typeof k === "number" ? iText(k) : k}`;
export const P_EQ = (k: number | string, name = "X"): string => evTex("=", k, name);

/** Binomialkoeffizient (klein) */
export const choose = (n: number, k: number): number => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r); };
/** Binomialverteilung als Dist (exakte Brüche), p Rat */
export function binomDist(n: number, p: Rat, xs0 = 0): Dist {
  const q = rSub(R1, p);
  const ks = Array.from({ length: n + 1 }, (_, k) => k);
  return dist(ks.map((k) => k + xs0), ks.map((k) => rMul(rat(choose(n, k)), rMul(rPow(p, k), rPow(q, n - k)))));
}

// ===========================================================================
// §3 Darstellung

const xText = (x: number): string => fmt(cl(x));
/** Zelle einer Wahrscheinlichkeit (Dezimalzahl/Bruch/Prozent) */
export const pCell = (r: Rat, sty: Sty = "auto"): Inline[] => rIn(r, sty);

export interface TabOpts {
  sty?: Sty;
  /** Kopf der x-Zeile (Standard „k“) */
  xHead?: string;
  /** Beschriftung der P-Zeile bzw. -Spalte (Standard „P(X = k)“) */
  pHead?: string;
  /** eigene Zellen statt der Wahrscheinlichkeiten (z. B. mit Lücken); sonst pCell */
  pCells?: Inline[][];
  /** x-Werte als eigene Zellen (z. B. mit Einheit) */
  xCells?: Inline[][];
  /** weitere Zeilen (waagerecht) bzw. Spalten (senkrecht): Kopf + eine Zelle je Wert */
  extra?: { head: string; cells: Inline[][] }[];
}
/** Waagerechte Tabelle: Kopfzeile k, dann eine Zeile je Beschriftung; bis 4 Werte (Kopfspalte + ≤ 4 Wertspalten = 5 Spalten) */
export function tabH(d: Dist, o: TabOpts = {}): Content {
  if (d.xs.length > 4 && !o.xCells) throw new Error("tabH: mehr als 4 Werte, tabV nutzen");
  const xs = o.xCells ?? d.xs.map((x) => [xText(x)]);
  const pc = o.pCells ?? d.ps.map((p) => pCell(p, o.sty));
  return {
    t: "table", head: [[o.xHead ?? "k"], ...xs], rowHeads: true,
    rows: [[[o.pHead ?? "P(X = k)"], ...pc], ...(o.extra ?? []).map((e) => [[e.head], ...e.cells])],
  };
}
/** Senkrechte Tabelle: Spalten k | P(X = k) | weitere Spalten (2–4 Spalten); beliebig viele Zeilen */
export function tabV(d: Dist, o: TabOpts = {}): Content {
  const xs = o.xCells ?? d.xs.map((x) => [xText(x)]);
  const pc = o.pCells ?? d.ps.map((p) => pCell(p, o.sty));
  const ex = o.extra ?? [];
  if (2 + ex.length > 5) throw new Error("tabV: mehr als 5 Spalten");
  return {
    t: "table", head: [[o.xHead ?? "k"], [o.pHead ?? "P(X = k)"], ...ex.map((e) => [e.head])],
    rows: d.xs.map((_, i) => [xs[i], pc[i], ...ex.map((e) => e.cells[i])]),
  };
}
/** waagerecht bis 4 Werte, sonst senkrecht */
export const tabAuto = (d: Dist, o: TabOpts = {}): Content => (d.xs.length <= 4 && !o.xCells ? tabH(d, o) : tabV(d, o));
/** beliebige Tabelle: Kopf + Zeilen */
export function tableOf(head: Inline[][] | undefined, rows: Inline[][][], rowHeads = false): Content {
  const c: Content = { t: "table", rows, ...(rowHeads ? { rowHeads: true } : {}) };
  if (head) c.head = head;
  return c;
}

/** Achsenschritt und -maximum eines Säulendiagramms: Maximum 0,1–0,25 über der höchsten Säule, nie am Rand */
export function barAxis(rng: Rng, ps: Rat[], step0?: number): { axisStep: number; max: number } {
  const pmax = Math.max(...ps.map(rVal));
  const axisStep = step0 ?? (ps.every((p) => rPlaces(rMul(p, rat(10))) === 0) && pmax <= 0.5 ? 0.1 : 0.05);
  const extra = (2 + Math.floor(rng() * 4)) * 0.05;
  const max = cl(Math.ceil((pmax + extra) / axisStep - 1e-9) * axisStep, 4);
  return { axisStep, max };
}
export interface BarOpts {
  /** Säulen ziehen (alle) statt Anzeige; nur bei Zehnteln/Zwanzigsteln */
  draw?: boolean;
  /** Achsenschritt und -maximum festlegen */
  axisStep?: number;
  max?: number;
  title?: string;
  /** Fehlerhinweise je Säule (nur draw) */
  mistakes?: (i: number) => Mistake[];
}
/** Säulendiagramm der Verteilung (Beschriftung nur k); beim Ziehen keine Wertanzeige, Startlage 0 */
export function distBars(rng: Rng, d: Dist, o: BarOpts = {}): Content {
  const ax = o.axisStep !== undefined && o.max !== undefined ? { axisStep: o.axisStep, max: o.max } : barAxis(rng, d.ps, o.axisStep);
  const values: (number | BarGap)[] = d.ps.map((p, i) => (o.draw ? { gap: "bar", answer: rVal(p), snap: ax.axisStep, ...(o.mistakes?.(i)?.length ? { mistakes: o.mistakes(i) } : {}) } as BarGap : rVal(p)));
  return { t: "bars", orientation: "vertical", labels: d.xs.map(xText), values, axisStep: ax.axisStep, max: ax.max, ...(o.title ? { title: o.title } : {}) };
}
/** Verteilung als Rechtecke im Koordinatensystem (Anzeige), optional mit μ-Marke; Fenster enthält alle Säulen mit Rand */
export function distCoord(d: Dist, o: { mu?: number | null; xLabel?: string; yLabel?: string; yStep?: number; yMax?: number } = {}): Coord {
  const pmax = Math.max(...d.ps.map(rVal));
  const yStep = o.yStep ?? (pmax <= 0.5 ? 0.1 : 0.2);
  const yMax = o.yMax ?? cl(Math.ceil((pmax + yStep * 0.3) / yStep - 1e-9) * yStep, 4);
  const xMin = Math.min(...d.xs) - 1, xMax = Math.max(...d.xs) + 1;
  return {
    t: "coord", xMin, xMax, yMin: 0, yMax, xStep: 1, yStep, xLabelEvery: Math.ceil((xMax - xMin) / 14), yLabelEvery: yStep,
    xLabel: o.xLabel ?? "k", yLabel: o.yLabel ?? "P(X = k)",
    polygons: d.xs.map((x, i) => ({ points: [[x - 0.4, 0], [x + 0.4, 0], [x + 0.4, rVal(d.ps[i])], [x - 0.4, rVal(d.ps[i])]] as [number, number][], fill: true })),
    ...(o.mu !== null && o.mu !== undefined ? { vlines: [{ x: o.mu, label: "μ", color: "coral" as const, solid: true }] } : {}),
  };
}

/** Glücksrad mit Sektoren der Größe weights (Winkel oder Anteile) und Beschriftung */
export function wheelOf(weights: number[], labels: (string | undefined)[] = []): Content {
  return { t: "wheel", pointer: true, sectors: weights.map((w, i) => ({ color: WHEEL_COLORS[i % WHEEL_COLORS.length], weight: w, ...(labels[i] ? { label: labels[i] } : {}) })) };
}

// --- Baum -----------------------------------------------------------------

export interface TN { label: string; p: Rat; children?: TN[] }
/** Baum aus Stufen: outcomes(path) liefert die Ergebnisse (Beschriftung, Wahrscheinlichkeit) nach dem bisherigen Pfad */
export function growTree(depth: number, outcomes: (path: TN[]) => { label: string; p: Rat }[], path: TN[] = []): TN[] {
  return outcomes(path).map((o) => {
    const node: TN = { label: o.label, p: o.p };
    const next = [...path, node];
    return next.length < depth ? { ...node, children: growTree(depth, outcomes, next) } : node;
  });
}
/** Baum mit gleichen Ergebnissen auf jeder Stufe (mit Zurücklegen / unabhängig) */
export const treeFor = (stages: number, outs: { label: string; p: Rat }[]): TN[] => growTree(stages, () => outs);
/** alle Pfade (Blätter von oben nach unten) */
export function pathsOf(nodes: TN[], path: TN[] = []): TN[][] {
  return nodes.flatMap((n) => (n.children?.length ? pathsOf(n.children, [...path, n]) : [[...path, n]]));
}
export const pathP = (path: TN[]): Rat => rProd(path.map((n) => n.p));
export const pathName = (path: TN[], sep = ""): string => path.map((n) => n.label).join(sep);
export interface TreeO {
  sty?: Sty;
  /** Beschriftung am Ast; null = unbeschriftet (Standard: Wahrscheinlichkeit) */
  p?: (path: TN[]) => Inline[] | null;
  label?: (path: TN[]) => Inline[];
  end?: (path: TN[]) => Inline[] | null;
  endHead?: string;
  root?: string;
  /** Pfade antippen: Indizes der Blätter von oben */
  pick?: number[];
  pickMistakes?: { option: number; message: string; why?: string; next?: string }[];
}
function branches(nodes: TN[], o: TreeO, path: TN[] = []): TreeBranch[] {
  return nodes.map((n) => {
    const here = [...path, n];
    const p = o.p ? o.p(here) : rIn(n.p, o.sty);
    const b: TreeBranch = { label: o.label ? o.label(here) : [n.label] };
    if (p) b.p = p;
    if (n.children?.length) b.children = branches(n.children, o, here);
    else if (o.end) { const e = o.end(here); if (e) b.end = e; }
    return b;
  });
}
/** Baumdiagramm (waagerecht) mit Lücken an Ästen und Pfadenden */
export function treeContent(nodes: TN[], o: TreeO = {}): Content {
  const c: Content = { t: "tree", children: branches(nodes, o) };
  if (o.endHead) c.endHead = o.endHead;
  if (o.root) c.root = o.root;
  if (o.pick) { c.pick = { answer: o.pick }; if (o.pickMistakes?.length) c.pick.mistakes = o.pickMistakes; }
  return c;
}

// ===========================================================================
// §4 Lücken

/** Zahlfeld (Minus- und Komma-Taste immer); Fehlerwerte gleich der Lösung entfallen */
export function nf(answer: number | Rat, o: Partial<NumberGap> = {}): NumberGap {
  const { mistakes, ...rest } = o;
  // Fehlerwerte so, wie ein Kind sie tippt: mehr als 3 Nachkommastellen → auf Hundertstel gerundet
  const places = rest.round !== undefined && rest.round >= 0 ? rest.round : 2;
  const typed = (v: number) => (Math.abs(v * 1000 - Math.round(v * 1000)) > 1e-6 || rest.round !== undefined ? Math.round(v * 10 ** places) / 10 ** places : cl(v));
  const ms = ((mistakes ?? []) as Mistake[]).filter((m) => Number.isFinite(m.value)).map((m) => ({ ...m, value: typed(m.value) }));
  return N(typeof answer === "number" ? answer : rVal(answer), ms, rest);
}
/** Fehlerzahl mit Karte */
export const wrongNum = pm;

/** Bruchfeld: Zähler- und Nenner-Lücke, wertgleiche ungekürzte Brüche geben nur eine Anmerkung; wrong = typische falsche Brüche mit Meldung */
export type WrongFrac = [Rat, string];
function fracMistakes(ans: Rat, wrong: WrongFrac[]): { num: Mistake[]; den: Mistake[] } {
  const numM: Mistake[] = [], denM: Mistake[] = [];
  for (const [w, msg] of wrong) {
    if (rEq(w, ans)) continue;
    if (w.d !== ans.d) { if (!denM.some((m) => m.value === w.d)) denM.push(mk(w.d, msg)); }
    else if (!numM.some((m) => m.value === w.n)) numM.push(mk(w.n, msg));
  }
  return { num: numM, den: denM };
}
export function bf(ans: Rat, wrong: WrongFrac[] = [], o: { reduce?: "remark" | "error" | false } = {}): Inline {
  if (ans.d === 1) throw new Error(`bf: ganze Zahl ${ans.n}`);
  const m = fracMistakes(ans, wrong);
  const num = N(ans.n, m.num, { width: 3 });
  const den = N(ans.d, m.den, { width: 3 });
  return { frac: { num, den, ...(o.reduce === false ? {} : { reduce: o.reduce ?? "remark" }) } };
}
/** Bruch- oder Zahlfeld je nach Aufgabenform: ganze Zahlen werden nie als Bruch gefragt (Aufgabe sorgt dafür) */
export type FP = string | number | NumberGap | SelectGap | { fg: Rat; wrong?: WrongFrac[]; reduce?: "remark" | "error" | false };
/** Formel mit Lücken: Teile = TeX, Lücke oder gemeinsam geprüfter Bruch ({ fg }) */
export function fml(parts: FP[], align?: "left" | "center"): MathContent {
  const slots: MathSlot[] = [];
  const groups: MathGroup[] = [];
  let tex = "";
  for (const part of parts) {
    if (typeof part === "string") tex += part;
    else if (typeof part === "number") tex += nTex(part);
    else if ("fg" in part) {
      const ans = part.fg;
      const m = fracMistakes(ans, part.wrong ?? []);
      const ni = slots.push(N(ans.n, m.num, { width: 3 })) - 1;
      const di = slots.push(N(ans.d, m.den, { width: 3 })) - 1;
      tex += `\\frac{\\slot{${ni}}}{\\slot{${di}}}`;
      groups.push({ kind: "frac", num: ni, den: di, value: [ans.n, ans.d], ...(part.reduce === false ? {} : { reduce: part.reduce ?? "remark" }) });
    } else tex += `\\slot{${slots.push(part) - 1}}`;
  }
  const out: MathContent = { t: "math", tex };
  if (slots.length) out.slots = slots;
  if (groups.length) out.groups = groups;
  if (align) out.align = align;
  return out;
}
/** Formel ohne Lücken */
export const mt = (tex: string): Content => ({ t: "math", tex });
/** Formel ohne Lücken, linksbündig (Ketten) */
export const mtl = (tex: string): Content => ({ t: "math", tex, align: "left" });
export const aligned = (rows: string[]): string => `\\begin{aligned}${rows.join(" \\\\ ")}\\end{aligned}`;

// ===========================================================================
// §5 Auswahl, Texte, Zufall

/** Einfachauswahl mit festen Optionen in gegebener Reihenfolge; msgs = Rückmeldung je falscher Option (Index) */
export function choiceFixed(options: string[], answer: number[], msgs: Record<number, string> = {}, multiple = false): Content {
  const mistakes = Object.entries(msgs).map(([k, message]) => ({ option: Number(k), message })).filter((m) => !answer.includes(m.option));
  return { t: "choice", options, answer, ...(multiple ? { multiple: true } : {}), ...(mistakes.length ? { mistakes } : {}) };
}
/** Optionen mit Text und Meldung, gemischt; richtige Indizes aus ok */
export interface MOpt { text: string; ok: boolean; msg?: string; why?: string; next?: string }
export function choiceOpts(rng: Rng, opts: MOpt[], multiple = false, keepOrder = false): Content {
  const all = keepOrder ? opts : shuffle(rng, opts);
  const mistakes = all.flatMap((o, i) => (o.msg && !o.ok ? [{ option: i, message: o.msg, ...(o.why ? { why: o.why } : {}), ...(o.next ? { next: o.next } : {}) }] : []));
  return { t: "choice", options: all.map((o) => o.text), answer: all.flatMap((o, i) => (o.ok ? [i] : [])), ...(multiple ? { multiple: true } : {}), ...(mistakes.length ? { mistakes } : {}) };
}
/** n verschiedene Werte aus dem Pool */
export const distinctPick = <T,>(rng: Rng, pool: readonly T[], n: number): T[] => sample(rng, pool, n);
export const NAMES = ["Lea", "Mia", "Emma", "Hanna", "Ida", "Lina", "Aylin", "Nele", "Greta", "Karla", "Maja", "Paula", "Tim", "Ole", "Finn", "Jonas", "Paul", "Noah", "Ben", "Milan", "Luca", "Mats", "Emil", "Leon", "Theo", "Yusuf", "Felix", "Anton"];
/** Ganze Zahlen von a bis b */
export const range = (a: number, b: number): number[] => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
/** sortiert aufsteigend (Kopie) */
export const asc = (xs: readonly number[]): number[] => [...xs].sort((a, b) => a - b);
export const capFirst = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
/** Zufällige Zerlegung von total in n positive Summanden (Zähler einer Verteilung mit gemeinsamem Nenner total) */
export function compose(rng: Rng, total: number, n: number, min = 1): number[] {
  const out = new Array(n).fill(min);
  let left = total - min * n;
  if (left < 0) throw new Error("compose: zu klein");
  while (left > 0) { out[Math.floor(rng() * n)]++; left--; }
  return out;
}
/** Wiederholen, bis die Bedingung gilt */
export const until = <T,>(make: () => T, ok: (t: T) => boolean, tries = 3000): T => {
  for (let i = 0; i < tries; i++) { const v = make(); if (ok(v)) return v; }
  throw new Error("until: keine passende Zufallswahl");
};
/** Rundung mit genannter Stelle, nie auf einem Rundungsrand (…5 an der nächsten Stelle) */
export const safeRound = (v: number, places: number): boolean => { const s = v * 10 ** places; return Math.abs(s - Math.floor(s) - 0.5) > 1e-6; };
export { formatNumber };

// ---- additiv (Eigentümer a) ----
export { joinAnd, joinOr } from "./util-f7-k6";

/** Geldbetrag als TeX: ganze Beträge ohne Nachkommastellen (7\,\text{€}), sonst zwei Stellen (1{,}50\,\text{€}); Minus „-“ */
export const eurTex = (v: number, unit = "€"): string => (Number.isInteger(cl(v)) ? `${v < 0 ? "-" : ""}${Math.abs(cl(v))}\\,\\text{${unit}}` : moneyTex(v, unit));
/** Geldbetrag als Text: ganze Beträge ohne Nachkommastellen (7 €), sonst zwei Stellen (1,50 €); Minus „−“ */
export const eurText = (v: number, unit = "€"): string => (Number.isInteger(cl(v)) ? `${iText(cl(v))} ${unit}` : moneyText(v, unit));

/** Potenz als TeX: Exponent 0 → „1“, Exponent 1 → nur die Basis, sonst base^{e} */
export const powTex = (base: string, e: number): string => (e === 0 ? "1" : e === 1 ? base : `${base}^{${e}}`);
/** Produkt aus TeX-Faktoren, Faktoren „1“ entfallen (sind alle 1, steht „1“) */
export const prodTex = (...f: string[]): string => { const l = f.filter((x) => x !== "1"); return l.length ? l.join("\\cdot ") : "1"; };
/** Wahrscheinlichkeit hoch e als TeX: Brüche in Klammern, Exponent 0/1 vereinfacht */
export const probPowTex = (r: Rat, e: number, sty: Sty = "auto"): string => {
  const t = rTex(r, sty);
  return powTex(t.includes("\\frac") ? `\\left(${t}\\right)` : t, e);
};
