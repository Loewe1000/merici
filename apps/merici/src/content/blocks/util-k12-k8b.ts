// Jahrgang 12/13 · Kapitel 8 (Teil B: 8.3 Varianz, 8.4 bedingte Wahrscheinlichkeit): gemeinsame Bausteine
// Siehe scratchpad q/DESIGN-KAP8.md. Alles Exakte läuft über Brüche (Q); Dezimalzahlen nur, wenn sie abbrechen.
//
// §1 Brüche Q            §2 Zahlen als Text/TeX     §3 Verteilung Dist (E, V, σ)
// §4 Lösungsweg-Zeilen   §5 Lücken (Zahl, Bruch)    §6 Tabellen   §7 Kontexte (Spiele) · Auswahl-Helfer

import type { Content, Inline, Level, Mistake, MistakeDetail, NumberGap, Rng, Step, TreeBranch } from "../types";
import { formatNumber } from "../check";
import { pairMistakes } from "./util-k8-k6";
import { coin, mcq, mk, num as numK, pick, randInt, retry, sample, sel, shuffle, step, t as tNum, text, wl, type Draft, type Opt } from "./util-k12-k2";

export { coin, mcq, mk, pick, randInt, retry, sample, sel, shuffle, step, text, wl, type Draft, type Opt };

/** Tex-Zeichenkette ohne Escape-Probleme: tex`\frac{1}{2}` */
export const tex = String.raw;

// ===========================================================================
// §1 Brüche (immer gekürzt, Nenner > 0)

export type Q = [number, number];
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const q = (n: number, d = 1): Q => {
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(Math.abs(n), d) || 1;
  return [n / g + 0, d / g];
};
export const qadd = (a: Q, b: Q): Q => q(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
export const qsub = (a: Q, b: Q): Q => q(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
export const qmul = (a: Q, b: Q): Q => q(a[0] * b[0], a[1] * b[1]);
export const qdiv = (a: Q, b: Q): Q => q(a[0] * b[1], a[1] * b[0]);
export const qneg = (a: Q): Q => q(-a[0], a[1]);
export const qsq = (a: Q): Q => qmul(a, a);
export const qeq = (a: Q, b: Q): boolean => a[0] === b[0] && a[1] === b[1];
export const qv = (a: Q): number => a[0] / a[1];
export const qsum = (xs: readonly Q[]): Q => xs.reduce<Q>((s, x) => qadd(s, x), q(0));
export const qint = (a: Q): boolean => a[1] === 1;
export const qpos = (a: Q): boolean => a[0] > 0;
export const qzero = (a: Q): boolean => a[0] === 0;
export const qcmp = (a: Q, b: Q): number => a[0] * b[1] - b[0] * a[1];
/** Dezimalzahl aus Hundertstel o. Ä.: qd(0.35) = 7/20 */
export const qd = (x: number, scale = 10000): Q => q(Math.round(x * scale), scale);
/** Anzahl Nachkommastellen, falls abbrechend und höchstens max, sonst −1 */
export function decPlaces(a: Q, max = 3): number {
  for (let k = 0; k <= max; k++) if ((a[0] * 10 ** k) % a[1] === 0) return k;
  return -1;
}
export const isDecQ = (a: Q, max = 3): boolean => decPlaces(a, max) >= 0;

// ===========================================================================
// §2 Zahlen als Text und TeX

export type Sty = "auto" | "frac" | "dec";
const useDec = (a: Q, sty: Sty): boolean => (qint(a) ? true : sty === "frac" ? false : sty === "dec" ? decPlaces(a, 8) >= 0 : decPlaces(a, 3) >= 0);

/** Text („−3/5“, „0,25“, „2“) */
export function qText(a: Q, sty: Sty = "auto"): string {
  if (useDec(a, sty)) return formatNumber(Math.round(qv(a) * 1e9) / 1e9);
  return (a[0] < 0 ? "−" : "") + Math.abs(a[0]) + "/" + a[1];
}
/** Zahl als Text mit Dezimalkomma (aus Zahlenwert) */
export const nText = (v: number): string => formatNumber(Math.round(v * 1e9) / 1e9);
/** TeX („-\frac{3}{5}“, „0{,}25“, „2“) */
export function qTex(a: Q, sty: Sty = "auto"): string {
  if (useDec(a, sty)) {
    const r = Math.round(qv(a) * 1e9) / 1e9;
    const [i, f] = String(Math.abs(r)).split(".");
    const grouped = i.length > 4 ? i.replace(/\B(?=(\d{3})+(?!\d))/g, "\\,") : i;
    return (r < 0 ? "-" : "") + grouped + (f ? "{,}" + f : "");
  }
  return (a[0] < 0 ? "-" : "") + `\\frac{${Math.abs(a[0])}}{${a[1]}}`;
}
/** in Klammern, wenn negativ */
export const qTexP = (a: Q, sty: Sty = "auto"): string => (a[0] < 0 ? `\\left(${qTex(a, sty)}\\right)` : qTex(a, sty));
/** TeX einer ganzen oder Dezimalzahl (Zahlenwert) */
export const nTex = (v: number): string => qTex(qd(v));
export const nTexP = (v: number): string => (v < 0 ? `\\left(${nTex(v)}\\right)` : nTex(v));

/** Einheit als TeX: € → \text{€}, min² → \text{min}^{2} */
export function utex(u: string): string {
  const m = u.match(/^(.*?)([²³])$/);
  return m ? `\\text{${m[1]}}^{${m[2] === "²" ? 2 : 3}}` : `\\text{${u}}`;
}
/** Wert (TeX) mit Einheit */
export const withU = (valueTex: string, unit?: string): string => (unit ? `${valueTex}\\,${utex(unit)}` : valueTex);
/** Einheit hoch 2 */
export const sqUnit = (unit?: string): string | undefined => (unit ? (unit.endsWith("²") ? unit + "²" : unit + "²") : undefined);

/** Summe aus vorzeichenbehafteten TeX-Termen: ["-1", "\\frac{1}{6}", "-2"] → „-1+\frac{1}{6}-2“ */
export const joinTerms = (terms: readonly string[]): string => terms.map((s, i) => (i === 0 ? s : s.startsWith("-") ? s : "+" + s)).join("");
/** ausgerichtete Zeilen: erste Zeile „lhs &= rhs“, weitere „&= rhs“ */
export const al = (lhs: string, rows: readonly string[]): string => `\\begin{aligned}${lhs} &= ${rows[0]}${rows.slice(1).map((r) => ` \\\\ &= ${r}`).join("")}\\end{aligned}`;

// ===========================================================================
// §3 Verteilung

export interface Dist { xs: number[]; ps: Q[] }
export const distOk = (d: Dist): boolean => d.xs.length === d.ps.length && qeq(qsum(d.ps), q(1)) && d.ps.every((p) => p[0] >= 0 && qcmp(p, q(1)) <= 0);
/** Verteilung aus Werten und Gewichten (Anzahlen), Summe = total */
export const distOf = (xs: number[], counts: number[], total = counts.reduce((a, b) => a + b, 0)): Dist => ({ xs, ps: counts.map((c) => q(c, total)) });
export const distE = (d: Dist): Q => qsum(d.xs.map((x, i) => qmul(q(x), d.ps[i])));
/** Varianz um μ (Standard: Erwartungswert) */
export const distV = (d: Dist, mu: Q = distE(d)): Q => qsum(d.xs.map((x, i) => qmul(qsq(qsub(q(x), mu)), d.ps[i])));
/** (x − μ)² je Wert */
export const distSq = (d: Dist, mu: Q = distE(d)): Q[] => d.xs.map((x) => qsq(qsub(q(x), mu)));
/** Verteilung von a·X + b */
export const distAff = (d: Dist, a: number, b: number): Dist => ({ xs: d.xs.map((x) => a * x + b), ps: d.ps });
/** Zusammenfassen gleicher Werte, aufsteigend */
export function distMerge(xs: number[], ps: Q[]): Dist {
  const m = new Map<number, Q>();
  xs.forEach((x, i) => m.set(x, qadd(m.get(x) ?? q(0), ps[i])));
  const keys = [...m.keys()].sort((a, b) => a - b);
  return { xs: keys, ps: keys.map((k) => m.get(k)!) };
}

/** σ = √V exakt: s·√r / den (r quadratfrei, r = 1: rational) */
export interface Sigma { coef: number; rad: number; den: number; val: number; tex: string; rational: boolean }
export function sigmaOf(v: Q): Sigma {
  if (v[0] === 0) return { coef: 0, rad: 1, den: 1, val: 0, tex: "0", rational: true };
  const n = v[0] * v[1];
  let s = 1, r = n;
  for (let f = 2; f * f <= r; f++) while (r % (f * f) === 0) { r /= f * f; s *= f; }
  let den = v[1];
  const g = gcd(s, den);
  s /= g; den /= g;
  const val = Math.sqrt(v[0] / v[1]);
  const top = r === 1 ? String(s) : `${s === 1 ? "" : s}\\sqrt{${r}}`;
  const tex = den === 1 ? top : `\\frac{${top}}{${den}}`;
  return { coef: s, rad: r, den, val, tex, rational: r === 1 };
}
/** σ als Lesetext: „√10/6“, „3/5“, „2√5“ */
export function sigText(sg: Sigma): string {
  const top = sg.rational ? String(sg.coef) : `${sg.coef === 1 ? "" : sg.coef}√${sg.rad}`;
  return sg.den === 1 ? top : `${top}/${sg.den}`;
}
/** Näherung auf `digits` Nachkommastellen (als Zahl) */
export const roundTo = (v: number, digits: number): number => { const f = 10 ** digits; return Math.round(v * f + (v >= 0 ? 1e-9 : -1e-9)) / f; };

// ===========================================================================
// §4 Lösungsweg-Zeilen (TeX, ausgerichtet; Einheiten in jeder Zeile)

export interface Wopt { /** Name der Zufallsgröße, z. B. "X" oder "G" */ name?: string; unit?: string; sty?: Sty; /** Bezeichnungen: Erwartungswert/Mittelwert und Varianz */ mean?: string; varName?: string; meanName?: string }

/** x mit Einheit, in Klammern wenn negativ und mit Einheit/Faktor */
const xTex = (x: number, unit?: string): string => (x < 0 ? `\\left(${withU(nTex(x), unit)}\\right)` : withU(nTex(x), unit));

/** Erwartungswert: E(X) = x₁·P₁ + … = Produkte = Ergebnis */
export function eWorked(d: Dist, o: Wopt = {}): string {
  const name = o.name ?? "X", sty = o.sty ?? "auto", u = o.unit;
  const lhs = o.meanName ?? `E(${name})`;
  const first = d.xs.map((x, i) => {
    const p = qTexP(d.ps[i], sty);
    return `${xTex(x, u)}\\cdot ${p}`;
  });
  const prods = d.xs.map((x, i) => qmul(q(x), d.ps[i])).filter((p) => !qzero(p));
  const second = prods.length ? joinTerms(prods.map((p) => withU(qTex(p, sty), u))) : withU("0", u);
  const rows = [joinTerms(first), second, withU(qTex(distE(d), sty), u)];
  return rows[1] === rows[2] ? al(lhs, [rows[0], rows[2]]) : al(lhs, rows);
}
/** (x − μ) als TeX-Klammerinhalt */
const diffTex = (x: number, mu: Q, sty: Sty): string => {
  if (qzero(mu)) return nTex(x);
  return nTex(x) + (mu[0] > 0 ? "-" + qTex(mu, sty) : "+" + qTex(qneg(mu), sty));
};
/** Varianz: V = (x₁−μ)²·P₁ + … = Produkte = Ergebnis */
export function vWorked(d: Dist, o: Wopt = {}, mu: Q = distE(d)): string {
  const name = o.name ?? "X", sty = o.sty ?? "auto", u = o.unit;
  const lhs = o.varName ?? `V(${name})`;
  const su = sqUnit(u);
  const base = (x: number): string => (qzero(mu) && x >= 0 ? nTex(x) : `\\left(${diffTex(x, mu, sty)}\\right)`);
  const first = d.xs.map((x, i) => `${base(x)}^{2}${su ? `\\,${utex(su)}` : ""}\\cdot ${qTexP(d.ps[i], sty)}`);
  const prods = distSq(d, mu).map((s, i) => qmul(s, d.ps[i])).filter((p) => !qzero(p));
  const second = prods.length ? joinTerms(prods.map((p) => withU(qTex(p, sty), su))) : withU("0", su);
  const res = withU(qTex(distV(d, mu), sty), su);
  return second === res ? al(lhs, [first.join("+"), res]) : al(lhs, [first.join("+"), second, res]);
}
/** σ = √V = exakt (≈ Näherung auf `digits` Stellen) */
export function sWorked(v: Q, o: Wopt = {}, digits?: number): string {
  const name = o.name ?? "X", sty = o.sty ?? "auto", u = o.unit;
  const sg = sigmaOf(v);
  const vTex = withU(qTex(v, sty), sqUnit(u));
  const lhs = o.varName ? "s" : "\\sigma";
  const parts = [`\\sqrt{${o.varName ?? `V(${name})`}}`, `\\sqrt{${vTex}}`];
  const exact = withU(sg.tex, u);
  if (parts[1] !== exact) parts.push(exact);
  let line = `${lhs} &= ${parts.join(" = ")}`;
  if (!sg.rational && digits !== undefined) line += ` \\approx ${withU(nTex(roundTo(sg.val, digits)), u)}`;
  return `\\begin{aligned}${line}\\end{aligned}`;
}

// ===========================================================================
// §5 Lücken

/** Zahlenfeld: gleiche Tasten überall (signed + decimal), Fehlerwerte ohne Doppelungen */
export function ng(answer: number, extra: Partial<NumberGap> = {}): NumberGap {
  return numK(answer, { width: 5, ...extra });
}
/** Zahlenfeld aus Bruch (muss abbrechen) */
export function ngq(a: Q, extra: Partial<NumberGap> = {}): NumberGap {
  if (!isDecQ(a, 4)) throw new Error("ngq: nicht abbrechend " + a);
  return ng(qv(a), extra);
}
/** Fehlerwert aus Bruch */
export const mq = (a: Q, message: string, why?: string, code?: string, more: MistakeDetail = {}): Mistake => mk(Math.round(qv(a) * 1e9) / 1e9, message, why, code, more);

type FHint = { pairs: [number, number, string][] };
/** Fehlerbrüche (Wert, Meldung) für Bruchfelder */
export const fh = (...items: [Q, string][]): FHint => ({ pairs: items.map(([a, m]) => [a[0], a[1], m] as [number, number, string]) });

/** Bruchfeld im Text/Tabelle/Baum (Zähler/Nenner-Lücken), nach dem Wert geprüft; signed für negative Brüche */
export function fgq(a: Q, hint: FHint = { pairs: [] }, o: { signed?: boolean; reduce?: "remark" | "error" } = {}): Inline {
  const pm = pairMistakes([a[0], a[1]], hint);
  const mkNum = (v: number, ms: Mistake[]): NumberGap => ({ gap: "number", answer: v, width: 3, signed: true, decimal: true, ...(ms.length ? { mistakes: ms } : {}) });
  return { frac: { num: mkNum(a[0], pm.num), den: mkNum(a[1], pm.den), reduce: o.reduce ?? "remark" } };
}
/** Bruch ohne Lücken (Inline) */
export const fq = (a: Q): Inline => ({ frac: { num: a[0], den: a[1] } });
/** Anzeige einer Wahrscheinlichkeit (Zelle): ganze/Dezimalzahl als Text, sonst Bruch */
export const pcell = (a: Q, sty: Sty = "auto"): Inline => (useDec(a, sty) ? qText(a, sty) : { frac: { num: Math.abs(a[0]), den: a[1] } });

// ===========================================================================
// §6 Tabellen

/** Wertzelle: Text oder Lücke */
export type Cell = Inline[];
const xText = (x: number) => formatNumber(x);

/** Verteilungstabelle: waagerecht („x | x₁ | x₂ …“, „P | p₁ …“) bei höchstens 4 Werten, sonst senkrecht (zwei Spalten) – nie mehr als 5 Spalten */
export function tabH(d: Dist, p: (i: number) => Cell, o: { xHead?: string; pHead?: string; xUnit?: string } = {}): Content {
  const xl = (x: number) => xText(x) + (o.xUnit ? "\u00a0" + o.xUnit : "");
  if (d.xs.length > 4) return { t: "table", head: [[o.xHead ?? "x"], [o.pHead ?? "P"]], rows: d.xs.map((x, i) => [[xl(x)], p(i)]) };
  return {
    t: "table", rowHeads: true,
    head: [[o.xHead ?? "x"], ...d.xs.map((x) => [xl(x)])],
    rows: [[[o.pHead ?? "P"], ...d.xs.map((_, i) => p(i))]],
  };
}
/** senkrechte Tabelle: Kopfzeile und je Wert eine Zeile (Spalten frei) */
export function tabV(head: string[], rows: Cell[][]): Content {
  return { t: "table", head: head.map((h) => [h]), rows };
}
export const textC = (s: string): Content => ({ t: "text", parts: [s] });

// ===========================================================================
// §7 Kontexte und Auswahl-Hilfen

/** Spielstand (Gewinnspiele): Nomen mit Genus, Ort */
export interface Game { noun: string; g: "m" | "f" | "n"; where: string }
export const GAMES: Game[] = [
  { noun: "Glücksrad", g: "n", where: "Beim Schulfest" },
  { noun: "Losbude", g: "f", where: "Auf dem Weihnachtsmarkt" },
  { noun: "Würfelspiel", g: "n", where: "Bei der Kirmes" },
  { noun: "Dosenwerfen", g: "n", where: "Beim Sommerfest" },
  { noun: "Tombola", g: "f", where: "Beim Vereinsfest" },
  { noun: "Spielautomat", g: "m", where: "In einer Spielhalle" },
];
export const gArt = (g: Game["g"], kas: "nom" | "akk" | "dat" = "nom"): string => ({ m: { nom: "der", akk: "den", dat: "dem" }, f: { nom: "die", akk: "die", dat: "der" }, n: { nom: "das", akk: "das", dat: "dem" } })[g][kas];
export const eArt = (g: Game["g"], kas: "nom" | "akk" | "dat" = "nom"): string => ({ m: { nom: "ein", akk: "einen", dat: "einem" }, f: { nom: "eine", akk: "eine", dat: "einer" }, n: { nom: "ein", akk: "ein", dat: "einem" } })[g][kas];

/** Optionen: richtige Position gleichmäßig, doppelte Texte entfernt */
export { mcq as choiceOne };

/** Minus statt Bindestrich in Lesetext */
export const mn = (s: string | number): string => String(s).replace(/(^|[\s(=;])-(?=\d)/g, "$1−");

/** Kurzform: Schritt aus Teilen */
export type { Content, Inline, Level, Rng, Step, TreeBranch };
export const tN = tNum;
export const ALL: Level[] = [1, 2, 3];

// ===========================================================================
// §8 Kombinatorik (klein) und Potenzen von Brüchen

export const qpow = (a: Q, k: number): Q => { let r = q(1); for (let i = 0; i < k; i++) r = qmul(r, a); return r; };
export const choose = (n: number, k: number): number => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r); };
/** Binomialverteilung (n Versuche, Trefferwahrscheinlichkeit p) mit Werten 0…n */
export function binomDist(n: number, p: Q): Dist {
  const xs = Array.from({ length: n + 1 }, (_, k) => k);
  return { xs, ps: xs.map((k) => qmul(q(choose(n, k)), qmul(qpow(p, k), qpow(qsub(q(1), p), n - k)))) };
}
/** Potenz als TeX: Exponent 1 ohne Hochzahl, 0 → leer */
export const powTex = (base: string, e: number): string => (e === 0 ? "" : e === 1 ? base : `\\left(${base}\\right)^{${e}}`);
