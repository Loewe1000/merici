// Jahrgang 12/13 · Kapitel 1 (1.3 Bestimmen ganzrationaler Funktionen, Streifzug Mischungsrechnung): Helfer für k12-k1b-steckbrief.ts
// (und util-k12-k1b-ea.ts / util-k12-k1b-gemisch.ts). Baut auf util-k11-poly.ts (Polynom = Koeffizienten aufsteigend) auf.
//
// STECKBRIEF-BAUSTEINE
//  · Ansatz { exps, L }   Exponenten absteigend + Buchstaben (ax³ + bx² + cx + d → exps [3,2,1,0], L [a,b,c,d]); mkAnsatz(exps, letters?)
//  · Cond { o, x, y }     Bedingung f⁽ᵒ⁾(x) = y (o = 0, 1, 2); condText/condTex/condWord („Hochpunkt“ usw. baut der Block selbst)
//  · coefRow(an, c)       Zeile der Koeffizienten-Gleichung (Zahlen), intRow = auf ganze Zahlen skaliert
//  · derTex/derInput(an, o)  f, f′, f″ des Ansatzes (TeX bzw. Term-Feld-Schreibweise), subTex = x eingesetzt
//  · solveConds(an, conds) Lösung des Systems (null = nicht eindeutig lösbar), polyOf(an, coefs) → Poly
//  · eqAnswer/eqTex/eqText(an, c)  Gleichung der Bedingung (Gleichungs-Feld-Antwort, TeX, Text); eqMistakes(an, c) typische Fehlgleichungen
//  · condWorked(name, an, c, title)  Lösungsweg-Zeile „Bedingung einsetzen“ (Formel, ausgerichtet)
//  · gaussWorked(an, rows) → WorkedLine[]  Lösungsweg eines LGS (Zeilenumformungen mit \cmd, Rückwärts-Einsetzen)
//  · probeWorked(name, p, conds)  Probe aller Bedingungen
// LÖSUNGSFELDER
//  · coefFieldsStep(an, coefs) → Inline[] „a = ☐, b = ☐ …“ (immer alle Buchstaben, Minus- und Komma-Taste)
//  · eqGap(answer, mistakes) Gleichungs-Feld mit Tasten a b c d; tfPoly(p, vars?) Term-Feld für die Funktion (Bruch-Taste)
//  · pickOne / pickMany  Auswahl als Knöpfe (einfach/mehrfach) mit gezielten Rückmeldungen je Option (Reihenfolge gemischt)
//  · coordOf(ps, win) Koordinatensystem mit Polynomgraph
// Regeln wie im Design: Einheiten in Sachzeilen, Formeln als Formel-Baustein (math), keine Gleitkomma-Reste, Brüche statt langer Dezimalzahlen.

import { chainTex } from "@schule/luecken/src/content/math";
import { equivalentEquations, parseEquation } from "@schule/luecken/src/content/term";
import type { Content, EquationGap, Inline, Mistake, NumberGap, Rng, TermGap, WorkedLine } from "../types";
import { at, derive, polyTex, ratio, trim, type Poly } from "./util-k11-poly";
import { fmt, mk, r6, shuffle, wl } from "./util-k8-k4";
import { nn as nnBase, mis as misBase, tf as tfBase, polyWin, polyCoord, type PolyWin } from "./util-k11-k3b";

export { fmt, r6, wl, shuffle, polyWin, polyCoord, type PolyWin };
export { blk, pick, randInt, retry, sample, step, text, coin, sel, choiceFixed, distinctN } from "./util-k11-k3b";

// ---------------------------------------------------------------------------
// Zahlen und TeX

/** TeX-Zahl mit Dezimalkomma bzw. Bruch (Nenner ≤ 12) */
export function tx(v: number): string {
  const value = r6(v);
  if (Number.isInteger(value)) return String(value).replace("-", "-");
  const r = ratio(Math.abs(value));
  if (r && r[1] > 1 && r[1] <= 12 && !isTerminating(Math.abs(value), 1)) return (value < 0 ? "-" : "") + `\\frac{${r[0]}}{${r[1]}}`;
  return String(value).replace(".", "{,}");
}
/** Zahl als TeX: abbrechende Dezimalzahl (bis 3 Stellen) mit Komma, sonst Bruch */
export function txf(v: number): string {
  const value = r6(v);
  if (Number.isInteger(value)) return String(value);
  if (isTerminating(Math.abs(value), 3)) return String(value).replace(".", "{,}");
  const r = ratio(Math.abs(value));
  if (r && r[1] > 1) return (value < 0 ? "-" : "") + `\\frac{${r[0]}}{${r[1]}}`;
  return String(value).replace(".", "{,}");
}
/** eingesetzter Wert in Klammern, wenn negativ oder Bruch */
export const txp = (v: number): string => (v < 0 || !Number.isInteger(r6(v)) ? `\\left(${txf(v)}\\right)` : String(r6(v)));
/** hat v höchstens k Nachkommastellen (abbrechend)? */
export function isTerminating(v: number, k = 3): boolean {
  const s = Math.abs(v) * 10 ** k;
  return Math.abs(s - Math.round(s)) < 1e-7;
}
export const isInt = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;
export const isHalf = (v: number) => Math.abs(v * 2 - Math.round(v * 2)) < 1e-9;
export const gcd = (a: number, b: number): number => { a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b)); while (b) [a, b] = [b, a % b]; return a; };
export const lcm = (a: number, b: number): number => (a && b ? Math.abs(a * b) / gcd(a, b) : a || b);

/** Koeffizient kürzer als Term-Feld-Text: ganz, Halbe/Fünftel/Zehntel dezimal, sonst Bruch */
function inputCoef(v: number): string {
  const r = ratio(Math.abs(v), 40);
  if (!r || r[1] === 1 || isTerminating(Math.abs(v), 3)) return String(r6(Math.abs(v))).replace(".", ",");
  return `${r[0]}/${r[1]}`;
}
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (n: number) => String(n).split("").map((d) => SUP[Number(d)]).join("");
/** Polynom als Term-Feld-Antwort (Halbe als 0,5 · andere Brüche als 1/8) */
export function polyAnswer(p: Poly, v = "x"): string {
  const t = trim(p);
  const ts = t.map((c, i) => [c, i] as [number, number]).filter(([c]) => c !== 0).reverse();
  if (!ts.length) return "0";
  return ts.map(([c, i], k) => {
    const body = i === 0 ? "" : i === 1 ? v : v + sup(i);
    const sign = c < 0 ? "-" : k > 0 ? "+" : "";
    const coef = body && Math.abs(c) === 1 ? "" : inputCoef(c);
    return sign + coef + body;
  }).join("");
}
/** Polynom als TeX (Brüche, wenn der Nenner nicht 1 ist und der Wert nicht abbricht; sonst Dezimalkomma) */
export function polyT(p: Poly, v = "x"): string {
  const t = trim(p);
  const ts = t.map((c, i) => [c, i] as [number, number]).filter(([c]) => c !== 0).reverse();
  if (!ts.length) return "0";
  return ts.map(([c, i], k) => {
    const sign = c < 0 ? "-" : k > 0 ? "+" : "";
    const body = i === 0 ? "" : i === 1 ? v : `${v}^{${i}}`;
    const coef = body && Math.abs(c) === 1 ? "" : tx(Math.abs(c));
    return sign + coef + body;
  }).join("");
}
/** Einsetzen: Polynom p an der Stelle x als TeX (Koeffizient · x^Hochzahl, Stelle in Klammern bei negativen Zahlen und Brüchen) */
export function evalTex(p: Poly, x: number): string {
  const t = trim(p);
  const ts = t.map((c, i) => [c, i] as [number, number]).filter(([c]) => c !== 0).reverse();
  if (!ts.length) return "0";
  return ts.map(([c, i], k) => {
    const sign = c < 0 ? "-" : k > 0 ? "+" : "";
    const abs = Math.abs(c);
    const pwr = i === 0 ? "" : i === 1 ? txp(x) : `${txp(x)}^{${i}}`;
    return sign + (i === 0 ? txf(abs) : (abs === 1 ? "" : txf(abs) + "\\cdot ") + pwr);
  }).join("");
}
/** Polynom als Text („x³ − 3x² + 2“) */
export function polyPlain(p: Poly, v = "x"): string {
  const t = trim(p);
  const ts = t.map((c, i) => [c, i] as [number, number]).filter(([c]) => c !== 0).reverse();
  if (!ts.length) return "0";
  return ts.map(([c, i], k) => {
    const body = i === 0 ? "" : i === 1 ? v : v + sup(i);
    const abs = Math.abs(c);
    const coefText = body && abs === 1 ? "" : fmt(abs);
    return (k === 0 ? (c < 0 ? "−" : "") : c < 0 ? " − " : " + ") + coefText + body;
  }).join("");
}
export { polyTex };

// ---------------------------------------------------------------------------
// Ansatz und Bedingungen

export interface Ansatz { exps: number[]; L: string[] }
export const LETTERS5 = ["a", "b", "c", "d", "e"];
export function mkAnsatz(exps: number[], letters: readonly string[] = LETTERS5): Ansatz {
  const sorted = [...exps].sort((x, y) => y - x);
  return { exps: sorted, L: letters.slice(0, sorted.length) };
}
export interface Cond { o: 0 | 1 | 2; x: number; y: number }
export const cond = (o: 0 | 1 | 2, x: number, y: number): Cond => ({ o, x, y });

/** fallende Faktorielle e·(e−1)·… (o Faktoren) */
export const ff = (e: number, o: number): number => { let r = 1; for (let i = 0; i < o; i++) r *= e - i; return r; };
const pw = (x: number, n: number): number => (n === 0 ? 1 : x ** n);

export const STRICH = ["", "′", "″"];
export const primeTex = (o: number) => "'".repeat(o);
/** f′(2) */
export const lhsText = (name: string, c: Pick<Cond, "o" | "x">) => `${name}${STRICH[c.o]}(${fmt(c.x)})`;
export const lhsTex = (name: string, c: Pick<Cond, "o" | "x">) => `${name}${primeTex(c.o)}(${txf(c.x)})`;
export const condText = (name: string, c: Cond) => `${lhsText(name, c)} = ${fmt(c.y)}`;
export const condTex = (name: string, c: Cond) => `${lhsTex(name, c)}=${txf(c.y)}`;

/** Zeile der Koeffizienten-Gleichung: Faktor je Buchstabe */
export function coefRow(an: Ansatz, c: Cond): number[] {
  return an.exps.map((e) => (e >= c.o ? r6(ff(e, c.o) * pw(c.x, e - c.o)) : 0));
}
/** Zeile und rechte Seite mit dem kleinsten gemeinsamen Nenner ganzzahlig machen */
export function intRow(row: number[], rhs: number): { c: number[]; r: number; k: number } {
  let k = 1;
  for (const v of [...row, rhs]) {
    const r = ratio(Math.abs(v), 64);
    if (r) k = lcm(k, r[1]);
  }
  const c = row.map((v) => r6(v * k));
  const all = [...c, r6(rhs * k)];
  const g = all.reduce((acc, v) => gcd(acc, v), 0);
  const d = g > 1 && all.every((v) => isInt(v)) ? g : 1;
  return { c: c.map((v) => r6(v / d)), r: r6((rhs * k) / d), k: k / d };
}

/** Terme einer Linearkombination der Buchstaben als TeX: 8a+4b+2c+d */
export function leftTex(coefs: number[], L: readonly string[]): string {
  let out = "";
  coefs.forEach((c, i) => {
    if (c === 0) return;
    const abs = Math.abs(c);
    out += (c < 0 ? "-" : out ? "+" : "") + (abs === 1 ? "" : txf(abs)) + L[i];
  });
  return out || "0";
}
export const rowTex = (coefs: number[], rhs: number, L: readonly string[]) => `${leftTex(coefs, L)}=${txf(rhs)}`;
export function leftText(coefs: number[], L: readonly string[]): string {
  let out = "";
  coefs.forEach((c, i) => {
    if (c === 0) return;
    const abs = Math.abs(c);
    out += (c < 0 ? (out ? " − " : "−") : out ? " + " : "") + (abs === 1 ? "" : fmt(abs)) + L[i];
  });
  return out || "0";
}
export const rowText = (coefs: number[], rhs: number, L: readonly string[]) => `${leftText(coefs, L)} = ${fmt(rhs)}`;
/** Term-Feld-Schreibweise der Gleichung */
export function rowInput(coefs: number[], rhs: number, L: readonly string[]): string {
  let out = "";
  coefs.forEach((c, i) => {
    if (c === 0) return;
    const abs = Math.abs(c);
    out += (c < 0 ? "-" : out ? "+" : "") + (abs === 1 ? "" : String(r6(abs))) + L[i];
  });
  return `${out || "0"}=${String(r6(rhs))}`;
}

/** Gleichung einer Bedingung (ganzzahlig skaliert) */
export function eqOf(an: Ansatz, c: Cond): { c: number[]; r: number } {
  const { c: row, r } = intRow(coefRow(an, c), c.y);
  return { c: row, r };
}
export const eqAnswer = (an: Ansatz, c: Cond) => { const e = eqOf(an, c); return rowInput(e.c, e.r, an.L); };
export const eqTex = (an: Ansatz, c: Cond) => { const e = eqOf(an, c); return rowTex(e.c, e.r, an.L); };
export const eqText = (an: Ansatz, c: Cond) => { const e = eqOf(an, c); return rowText(e.c, e.r, an.L); };

// ---------------------------------------------------------------------------
// Ableitungen des Ansatzes

function derTerms(an: Ansatz, o: number): { coef: number; letter: string; p: number }[] {
  return an.exps.map((e, i) => ({ coef: ff(e, o), letter: an.L[i], p: e - o })).filter((t) => t.coef !== 0 && t.p >= 0);
}
/** f, f′, f″ des Ansatzes als TeX: 3ax^{2}+2bx+c */
export function derTex(an: Ansatz, o: number, v = "x"): string {
  const ts = derTerms(an, o);
  if (!ts.length) return "0";
  return ts.map((t, k) => (k ? "+" : "") + (t.coef === 1 ? "" : String(t.coef)) + t.letter + (t.p === 0 ? "" : t.p === 1 ? v : `${v}^{${t.p}}`)).join("");
}
/** dasselbe als Term-Feld-Antwort: 3ax²+2bx+c */
export function derInput(an: Ansatz, o: number, v = "x"): string {
  const ts = derTerms(an, o);
  if (!ts.length) return "0";
  return ts.map((t, k) => (k ? "+" : "") + (t.coef === 1 ? "" : String(t.coef)) + t.letter + (t.p === 0 ? "" : t.p === 1 ? v : v + sup(t.p))).join("");
}
/** dasselbe als Text („3ax² + 2bx + c“) */
export function derText(an: Ansatz, o: number, v = "x"): string {
  const ts = derTerms(an, o);
  if (!ts.length) return "0";
  return ts.map((t, k) => (k ? " + " : "") + (t.coef === 1 ? "" : String(t.coef)) + t.letter + (t.p === 0 ? "" : t.p === 1 ? v : v + sup(t.p))).join("");
}
/** Ansatz als Text/TeX: ax³ + bx */
export const ansatzText = (an: Ansatz, v = "x") => derText(an, 0, v);
export const ansatzTexOf = (an: Ansatz, v = "x") => derTex(an, 0, v);
/** x eingesetzt: 3a·2^{2}+2b·2+c */
export function subTex(an: Ansatz, c: Pick<Cond, "o" | "x">): string {
  const ts = derTerms(an, c.o);
  if (!ts.length) return "0";
  return ts.map((t, k) => {
    const lead = (t.coef === 1 ? "" : String(t.coef)) + t.letter;
    const pwr = t.p === 0 ? "" : t.p === 1 ? `\\cdot ${txp(c.x)}` : `\\cdot ${txp(c.x)}^{${t.p}}`;
    return (k ? "+" : "") + lead + pwr;
  }).join("");
}

/** Beispiel „Aus ax³ wird 3ax²“ mit dem ersten passenden Summanden des konkreten Ansatzes */
export function derPair(an: Ansatz, o: number, v = "x"): string {
  const i = an.exps.findIndex((e) => e > 0 && e >= o && ff(e, o) !== 0);
  if (i < 0) return "0";
  const e = an.exps[i], l = an.L[i], fac = ff(e, o);
  const pw = (k: number) => (k === 0 ? "" : k === 1 ? v : `${v}^{${k}}`);
  return `Aus ${l}${pw(e)} wird ${fac === 1 ? "" : fac}${l}${pw(e - o)}`;
}

// ---------------------------------------------------------------------------
// Lösen, Probe

/** Koeffizienten als Polynom (aufsteigend) */
export function polyOf(an: Ansatz, coefs: number[]): Poly {
  const out: Poly = new Array(Math.max(...an.exps) + 1).fill(0);
  an.exps.forEach((e, i) => { out[e] = coefs[i]; });
  return trim(out);
}
/** Koeffizienten (nach Ansatz) eines Polynoms; null, wenn es nicht zum Ansatz passt */
export function coefsOf(an: Ansatz, p: Poly): number[] | null {
  const t = p.slice();
  while (t.length <= Math.max(...an.exps)) t.push(0);
  const out = an.exps.map((e) => t[e]);
  const ok = t.every((c, e) => an.exps.includes(e) || Math.abs(c) < 1e-9);
  return ok ? out : null;
}
/** Wert der Bedingung (Ableitung o-ter Ordnung an der Stelle x) */
export const valueOf = (p: Poly, o: number, x: number): number => at(derive(p, o), x);
export const holds = (p: Poly, c: Cond): boolean => Math.abs(valueOf(p, c.o, c.x) - c.y) < 1e-7;

/** Gauß mit Gleitkomma nur zur Kontrolle: eindeutige Lösung oder null */
export function solveConds(an: Ansatz, conds: Cond[]): number[] | null {
  const n = an.exps.length;
  if (conds.length !== n) return null;
  const m = conds.map((c) => [...coefRow(an, c), c.y]);
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(m[i][k]) > Math.abs(m[p][k])) p = i;
    if (Math.abs(m[p][k]) < 1e-9) return null;
    [m[k], m[p]] = [m[p], m[k]];
    for (let i = 0; i < n; i++) {
      if (i === k) continue;
      const f = m[i][k] / m[k][k];
      for (let j = k; j <= n; j++) m[i][j] -= f * m[k][j];
    }
  }
  return m.map((row, i) => snapCoef(row[n] / row[i]));
}
/** Gleitkomma-Rest weg (Bruch mit Nenner ≤ 12 wird exakt) */
export function snapCoef(v: number): number {
  const r = ratio(v, 12);
  return r ? r6(r[0] / r[1]) : r6(v);
}

// ---------------------------------------------------------------------------
// Lösungswege

const ROMAN = ["I", "II", "III", "IV", "V"];
export { ROMAN };

/** Zeile „Bedingung einsetzen“: Ableitung bilden, x einsetzen, zur Gleichung zusammenfassen */
export function condWorked(name: string, an: Ansatz, c: Cond, title: string, v = "x", withDer = true, unit = ""): WorkedLine {
  const e = eqOf(an, c);
  const lines: string[] = [];
  const u = unit ? ` \\quad \\text{(in ${unit})}` : "";
  if (unit) lines.push(`${lhsTex(name, c)} &= ${txf(c.y)}\\,\\text{${unit}} \\quad \\text{(Angabe)}`);
  if (c.o > 0 && withDer) lines.push(`${name}${primeTex(c.o)}(${v}) &= ${derTex(an, c.o, v)}`);
  lines.push(`${lhsTex(name, c)} &= ${subTex(an, c)}${u}`);
  const raw = leftTex(coefRow(an, c), an.L);
  const reduced = e.c.join() !== coefRow(an, c).join();
  lines.push(`&= ${raw}` + (reduced ? "" : `=${txf(c.y)}`) + u);
  if (reduced) {
    const k = intRow(coefRow(an, c), c.y).k;
    const op = k >= 1 ? `\\cdot ${txf(k)}` : `: ${txf(r6(1 / k))}`;
    lines.push(`${raw}&=${txf(c.y)} \\quad | ${op}`, `${leftTex(e.c, an.L)}&=${txf(e.r)}`);
  }
  const text = `${c.o === 0 ? "Punkt" : c.o === 1 ? "Steigung" : "zweite Ableitung"}: ${condText(name, c)}.`;
  return wl(title, text, `\\begin{aligned}${lines.join("\\\\")}\\end{aligned}`);
}

/** Zeilen für den LGS-Lösungsweg: die ungekürzten Zeilen, wie sie beim Einsetzen entstehen (sonst ganzzahlig skaliert) */
export function gaussRows(an: Ansatz, conds: Cond[]): { c: number[]; r: number }[] {
  const raw = conds.map((cc) => ({ c: coefRow(an, cc), r: cc.y }));
  return raw;
}

/**
 * Lösungsweg für ein LGS aus ganzzahligen Zeilen (Buchstaben L): Es wird immer mit der Zeile mit den wenigsten Buchstaben
 * gearbeitet; die Rechenschritte stehen rechts (\cmd), danach Rückwärts-Einsetzen. Die Zeilennamen I, II, … bleiben erhalten.
 */
export function gaussWorked(L: readonly string[], input: { c: number[]; r: number }[]): { lines: WorkedLine[]; sol: number[] } {
  const n = L.length;
  const rows = input.map((row) => ({ c: [...row.c], r: row.r }));
  const named = (cmds: (string | null)[]) => chainTex(rows.map((row, i) => ({ l: leftTex(row.c, L), r: txf(row.r), label: ROMAN[i], ...(cmds[i] ? { cmd: ["", cmds[i] as string] as [string, string] } : {}) }))).tex;
  const lines: WorkedLine[] = [wl("System", `${n} Gleichungen für ${n} Unbekannte.`, named(rows.map(() => null)))];
  // nicht ganzzahlige Zeilen: erst mit einem Faktor auf ganze Zahlen bringen (Zeilennamen bleiben)
  if (rows.some((row) => [...row.c, row.r].some((v) => !isInt(v)))) {
    const cmds = rows.map((row) => { const sc = intRow(row.c, row.r); return sc.k >= 1 ? `\\cdot ${txf(sc.k)}` : `: ${txf(r6(1 / sc.k))}`; });
    rows.forEach((row, i) => { const sc = intRow(row.c, row.r); rows[i] = { c: sc.c, r: sc.r }; });
    lines.push(wl("Ganze Zahlen", "Multipliziere jede Zeile mit einem Faktor, damit nur ganze Zahlen stehen.", named(cmds)));
  }
  const used = new Set<number>();
  const pivots: { row: number; col: number }[] = [];
  for (let k = 0; k < n; k++) {
    // Zeile mit den wenigsten Buchstaben, darin die Spalte mit dem kleinsten Betrag
    let best: { row: number; col: number; nz: number; abs: number } | null = null;
    rows.forEach((row, i) => {
      if (used.has(i)) return;
      const nz = row.c.filter((v) => v !== 0).length;
      row.c.forEach((v, j) => {
        if (v === 0 || pivots.some((p) => p.col === j)) return;
        if (!best || nz < best.nz || (nz === best.nz && Math.abs(v) < best.abs)) best = { row: i, col: j, nz, abs: Math.abs(v) };
      });
    });
    if (!best) break;
    const { row: pr, col: pc } = best as { row: number; col: number };
    used.add(pr);
    pivots.push({ row: pr, col: pc });
    const cmds: (string | null)[] = rows.map(() => null);
    let changed = false;
    rows.forEach((row, i) => {
      if (used.has(i) || row.c[pc] === 0) return;
      const piv = rows[pr].c[pc], a = row.c[pc];
      const g = gcd(piv, a);
      let fi = piv / g, fk = a / g; // neue Zeile = fi · Zeile i − fk · Zeile pr
      if (fi < 0) { fi = -fi; fk = -fk; }
      let c = row.c.map((v, j) => fi * v - fk * rows[pr].c[j]);
      let r = fi * row.r - fk * rows[pr].r;
      const gg = [...c, r].reduce((acc, v) => gcd(acc, v), 0);
      const d = gg > 1 ? gg : 1;
      c = c.map((v) => v / d); r /= d;
      const combo = `${fi === 1 ? "" : fi + "\\cdot "}\\text{${ROMAN[i]}}${fk > 0 ? "-" : "+"}${Math.abs(fk) === 1 ? "" : Math.abs(fk) + "\\cdot "}\\text{${ROMAN[pr]}}`;
      cmds[i] = d > 1 ? `(${combo}):${d}` : combo;
      rows[i] = { c, r };
      changed = true;
    });
    if (changed) lines.push(wl(`${L[pc]} eliminieren`, `Mit Zeile ${ROMAN[pr]} fällt ${L[pc]} in den anderen Zeilen weg.`, named(cmds)));
  }
  const sol: number[] = new Array(n).fill(0);
  const known = new Set<number>();
  for (let k = pivots.length - 1; k >= 0; k--) {
    const { row: pr, col: pc } = pivots[k];
    const rw = rows[pr];
    const rest = rw.c.reduce((acc, v, j) => (j !== pc && known.has(j) ? acc + v * sol[j] : acc), 0);
    sol[pc] = snapCoef((rw.r - rest) / rw.c[pc]);
    const later = rw.c.map((v, j) => ({ v, j })).filter(({ v, j }) => j !== pc && v !== 0 && known.has(j));
    const own = rw.c.map((v, j) => (j === pc ? v : 0));
    const lhs = leftTex(own, L);
    const eq1 = later.length
      ? `\\text{${ROMAN[pr]}}:\\; ${lhs}${later.map(({ v, j }) => (v < 0 ? "-" : "+") + (Math.abs(v) === 1 ? "" : txf(Math.abs(v)) + "\\cdot ") + txp(sol[j])).join("")}&=${txf(rw.r)}`
      : `\\text{${ROMAN[pr]}}:\\; ${lhs}&=${txf(rw.r)}`;
    const unit = Math.abs(rw.c[pc]) === 1;
    const eq2 = later.length ? `${lhs}&=${txf(snapCoef(rw.r - rest))}` : "";
    const eq3 = `${L[pc]}&=${txf(sol[pc])}`;
    const eqs = later.length ? (unit ? [eq1, eq3] : [eq1, eq2, eq3]) : unit ? [`\\text{${ROMAN[pr]}}:\\; ${eq3}`] : [eq1, eq3];
    const last = k === pivots.length - 1;
    lines.push(wl(last ? `${L[pc]} berechnen` : later.length ? `${L[pc]} einsetzen` : `${L[pc]} ablesen`, last ? `Zeile ${ROMAN[pr]} enthält nur noch ${L[pc]}.` : later.length ? `Setze die bekannten Werte in Zeile ${ROMAN[pr]} ein.` : `Zeile ${ROMAN[pr]} enthält nur ${L[pc]}.`, `\\begin{aligned}${eqs.join("\\\\")}\\end{aligned}`));
    known.add(pc);
  }
  return { lines, sol };
}

/** Probe: Ableitung bilden, Stelle einsetzen, ausrechnen und mit der rechten Seite der Bedingung vergleichen */
export function probeWorked(name: string, p: Poly, conds: Cond[], title = "Probe"): WorkedLine {
  const rows = conds.map((c) => {
    const d = derive(p, c.o);
    const vals = trim(d).map((co, e) => ({ co, e })).filter(({ co }) => co !== 0).reverse().map(({ co, e }) => r6(co * (e === 0 ? 1 : c.x ** e)));
    const sum = vals.length ? vals.map((v, k) => (k === 0 ? txf(v) : (v < 0 ? "- " : "+ ") + txf(Math.abs(v)))).join("") : "0";
    const at = valueOf(p, c.o, c.x);
    return `${lhsTex(name, c)}&=${evalTex(d, c.x)}&=${sum}&=${txf(at)}=${txf(c.y)}`;
  });
  return wl(title, "Jede Bedingung wird nachgerechnet: linke Seite einsetzen und ausrechnen, dann mit der rechten Seite der Bedingung vergleichen.", `\\begin{aligned}${rows.join("\\\\")}\\end{aligned}`);
}
/** Funktionsterm aus der Lösung (Zeile im Lösungsweg) */
export const funcWorked = (name: string, an: Ansatz, p: Poly, title = "Funktion angeben"): WorkedLine =>
  wl(title, "Setze a, b, … in den Ansatz ein.", `\\begin{aligned}${name}(x)&=${derTex(an, 0)}\\\\${name}(x)&=${polyT(p)}\\end{aligned}`);

/** Ansatz mit Ableitungen als Lösungsweg-Zeile (ausgerichtet) */
export function ansatzWorked(name: string, an: Ansatz, upTo = 2, title = upTo === 0 ? "Ansatz" : "Ansatz und Ableitungen"): WorkedLine {
  const rows = Array.from({ length: upTo + 1 }, (_, o) => `${name}${primeTex(o)}(x)&=${derTex(an, o)}`);
  return wl(title, upTo === 0 ? "Der Ansatz enthält für jede Hochzahl einen Buchstaben als Koeffizienten." : "Hochzahl nach vorn, dann um 1 senken.", `\\begin{aligned}${rows.join("\\\\")}\\end{aligned}`);
}

// ---------------------------------------------------------------------------
// Fehlgleichungen

const keyOf = (row: number[], rhs: number): string => {
  const all = [...row, rhs].map(r6);
  const lead = all.find((v) => v !== 0) ?? 1;
  return all.map((v) => r6(v / lead)).join("|");
};

export interface EqMistake { equation: string; message: string; why: string; next: string; row?: number; short: string }

/** typische Fehlgleichungen zu einer Bedingung (gleichwertige zur richtigen fallen weg, doppelte auch) */
export function eqMistakes(an: Ansatz, c: Cond, name = "f", row = 0): EqMistake[] {
  const right = coefRow(an, c);
  const seen = new Set<string>([keyOf(right, c.y)]);
  const out: EqMistake[] = [];
  const add = (coefs: number[], rhs: number, m: Omit<EqMistake, "equation">) => {
    if (coefs.every((v) => v === 0) || [...coefs, rhs].some((v) => Math.abs(v) > 1500)) return;
    const key = keyOf(coefs, rhs);
    if (seen.has(key)) return;
    seen.add(key);
    const i = intRow(coefs, rhs);
    if (![...i.c, i.r].every((v) => isInt(v))) return;
    out.push({ equation: rowInput(i.c, i.r, an.L), row, ...m });
  };
  const exps = an.exps;
  // 1. x statt Potenz von x eingesetzt (Faktor vergessen zu potenzieren)
  add(exps.map((e) => (e >= c.o ? ff(e, c.o) * (e - c.o === 0 ? 1 : c.x) : 0)), c.y, {
    message: c.x === 1 ? "Prüfe die Faktoren vor den Buchstaben." : "Bei x² und x³ bleibt nicht einfach x stehen.",
    why: "Jeder Summand enthält eine Potenz von x: Der Faktor vor dem Buchstaben ist x hoch die Hochzahl, nicht nur x.",
    next: "Berechne die Potenzen einzeln (x², x³ …) und setze sie vor die Buchstaben.", short: "Potenzen von x einzeln berechnen.",
  });
  // 2. Vorzeichen bei negativem x
  if (c.x < 0) add(exps.map((e) => (e >= c.o ? ff(e, c.o) * Math.abs(c.x) ** (e - c.o) : 0)), c.y, {
    message: "Achte auf die Vorzeichen bei ungeraden Hochzahlen.",
    why: `Eine negative Zahl hoch eine ungerade Hochzahl bleibt negativ, hoch eine gerade Hochzahl wird sie positiv: ${fmt(c.x)} hoch 3 und ${fmt(c.x)} hoch 2 haben verschiedene Vorzeichen.`,
    next: "Berechne jede Potenz von x mit Vorzeichen, z. B. (−2)² und (−2)³ getrennt.", short: "Vorzeichen der Potenzen beachten.",
  });
  // 3. falsche Ableitungsordnung
  if (c.o >= 1) add(coefRow(an, { ...c, o: (c.o - 1) as 0 | 1 }), c.y, {
    message: `Die Bedingung betrifft ${name}${STRICH[c.o]}, nicht ${name}${STRICH[c.o - 1]}.`,
    why: c.o === 1 ? "Eine Steigung gehört zur ersten Ableitung. Du hast in die Funktion selbst eingesetzt." : "Eine Krümmungsaussage (Wendestelle) gehört zur zweiten Ableitung. Du hast die erste Ableitung benutzt.",
    next: `Bilde zuerst ${name}${STRICH[c.o]}(x) mit den Buchstaben und setze dann ${fmt(c.x)} ein.`, short: "Die richtige Ableitung benutzen.",
  });
  if (c.o === 0 && (Math.abs(c.y) > 0 && c.y !== c.x)) add(exps.map((e) => r6(pw(c.y, e))), c.x, {
    message: "x ist die Stelle, y der Funktionswert: Setze den Wert der ersten Koordinate in x ein.",
    why: "Bei einem Punkt P(x | y) wird die erste Koordinate in die Funktion eingesetzt, die zweite ist der Funktionswert.",
    next: "Lies den Punkt noch einmal: Welche Zahl gehört zu x, welche zu f(x)?", short: "x und y nicht vertauschen.",
  });
  // 4. Faktor der Ableitung vergessen
  if (c.o >= 1) add(exps.map((e) => (e >= c.o ? pw(c.x, e - c.o) : 0)), c.y, {
    message: "Beim Ableiten wird die Hochzahl zum Faktor vor dem Buchstaben.",
    why: `${derPair(an, c.o)}: Die Hochzahl wird zum Faktor. Hier fehlen die Faktoren.`,
    next: `Schreibe ${name}${STRICH[c.o]}(x) mit allen Faktoren auf und setze erst dann ${fmt(c.x)} ein.`, short: "Faktoren beim Ableiten beachten.",
  });
  // 5. Hochzahl beim Ableiten nicht gesenkt
  if (c.o >= 1) add(exps.map((e) => (e >= c.o ? ff(e, c.o) * pw(c.x, e) : 0)), c.y, {
    message: "Beim Ableiten sinkt die Hochzahl um 1.",
    why: `${derPair(an, c.o)}: Die Hochzahl wird um 1 kleiner. Hier ist sie stehen geblieben.`,
    next: `Leite erst ab, setze danach ${fmt(c.x)} ein.`, short: "Hochzahl um 1 senken.",
  });
  // 6. Vorzeichen der rechten Seite
  if (c.y !== 0) add(right, -c.y, {
    message: "Prüfe das Vorzeichen der Zahl aus der Angabe.",
    why: "Funktionswert bzw. Steigung stehen in der Aufgabe mit Vorzeichen.",
    next: "Lies den Wert in der Aufgabe noch einmal mit Vorzeichen ab.", short: "Vorzeichen der Angabe.",
  });
  return out;
}

// ---------------------------------------------------------------------------
// Felder

/** Gleichungs-Feld mit vier Tasten a b c d (verrät nicht, welche Buchstaben vorkommen); Fehlergleichungen als mistakes */
export function eqGap(answer: string, ms: EqMistake[] = [], extra: Partial<EquationGap> = {}): EquationGap {
  const gap: EquationGap = { gap: "equation", answer, vars: ["a", "b", "c", "d"], width: 16, ...extra };
  const ans = parseEquation(answer);
  ms = ms.filter((m, i) => { const e = parseEquation(m.equation); return e.ok && ans.ok && !equivalentEquations(e, ans) && !ms.slice(0, i).some((o) => { const f = parseEquation(o.equation); return f.ok && equivalentEquations(e, f); }); });
  if (ms.length) gap.mistakes = ms.map((m) => ({ equation: m.equation, message: m.message, why: m.why, next: m.next, ...(m.row !== undefined ? { row: m.row } : {}), short: m.short }));
  return gap;
}
/** Term-Feld für die Funktion: Potenz- und Bruch-Taste */
export function tfPoly(p: Poly, extra: Partial<TermGap> = {}): TermGap {
  return { gap: "term", answer: polyAnswer(p), vars: ["x"], powers: true, fraction: true, ...extra };
}
/** Term-Feld mit eigener Antwort (Buchstaben-Terme des Ansatzes): Potenz-Taste, Variablen-Tasten */
export function tg(answer: string, vars: string[], extra: Partial<TermGap> = {}): TermGap {
  return { gap: "term", answer, vars: vars.slice(0, 4), powers: true, ...extra };
}
/** Zahlfeld mit Minus- und Komma-Taste */
export const nn = (answer: number, mistakes: Mistake[] = [], extra: Partial<NumberGap> = {}): NumberGap => nnBase(answer, mistakes, { decimal: true, ...extra });
export const mis = misBase;
export const tf = tfBase;
export { mk };

/** „a = ☐   b = ☐ …“ (alle Buchstaben des Ansatzes, Minus- und Komma-Taste) */
export function coefFieldsStep(an: Ansatz, coefs: number[], mistakes: (Mistake[] | undefined)[] = [], extra: Partial<NumberGap> = {}): Inline[] {
  const parts: Inline[] = [];
  an.L.forEach((l, i) => {
    parts.push((i ? "      " : "") + `${l} = `);
    parts.push(nn(coefs[i], mistakes[i] ?? [], extra));
  });
  return parts;
}

// ---------------------------------------------------------------------------
// Auswahl-Knöpfe mit gezielten Rückmeldungen

export interface Opt { text: string; message?: string; why?: string; next?: string; short?: string; row?: number }
type Choice = Extract<Content, { t: "choice" }>;

function choiceMistakes(options: Opt[], answerIdx: number[]) {
  return options.map((o, i) => (!answerIdx.includes(i) && o.message
    ? { option: i, message: o.message, ...(o.why ? { why: o.why } : {}), ...(o.next ? { next: o.next } : {}), ...(o.short ? { short: o.short } : {}), row: o.row ?? 0 }
    : null)).filter((x): x is NonNullable<typeof x> => x !== null);
}
/** Einfachauswahl: richtige Option + Ablenker mit Rückmeldung, Reihenfolge gemischt (oder fest) */
export function pickOne(rng: Rng | null, correct: Opt, wrong: Opt[]): Choice {
  const all = [correct, ...wrong.filter((w, i) => w.text !== correct.text && wrong.findIndex((v) => v.text === w.text) === i)];
  const options = rng ? shuffle(rng, all) : all;
  const answer = [options.indexOf(correct)];
  const ms = choiceMistakes(options, answer);
  return { t: "choice", options: options.map((o) => o.text), answer, ...(ms.length ? { mistakes: ms } : {}) };
}
/** Einfachauswahl mit fester Reihenfolge der Optionen (z. B. Hochpunkt / Tiefpunkt / Sattelpunkt); answer = Index der richtigen */
export function pickFixed(options: Opt[], answer: number): Choice {
  const ms = choiceMistakes(options, [answer]);
  return { t: "choice", options: options.map((o) => o.text), answer: [answer], ...(ms.length ? { mistakes: ms } : {}) };
}
/** Zahl als Text: abbrechend dezimal (Komma), sonst Bruch „−1/3“ */
export function fmtQ(v: number): string {
  if (isTerminating(v, 4)) return fmt(v);
  const r = ratio(Math.abs(v), 12);
  return r ? `${v < 0 ? "−" : ""}${r[0]}/${r[1]}` : fmt(v);
}
/** Mehrfachauswahl: richtige Optionen + Ablenker, gemischt */
export function pickMany(rng: Rng, correct: Opt[], wrong: Opt[]): Choice {
  const seen = new Set<string>();
  const uniq = (list: Opt[]) => list.filter((o) => (seen.has(o.text) ? false : (seen.add(o.text), true)));
  const c = uniq(correct), w = uniq(wrong);
  const options = shuffle(rng, [...c, ...w]);
  const answer = options.map((o, i) => (c.includes(o) ? i : -1)).filter((i) => i >= 0);
  const ms = choiceMistakes(options, answer);
  return { t: "choice", options: options.map((o) => o.text), answer, multiple: true, ...(ms.length ? { mistakes: ms } : {}) };
}

// ---------------------------------------------------------------------------
// Graph

/** Koordinatensystem mit Polynomgraph und festem Gitter (alle Stellen in [xLo, xHi]) */
export function coordOf(ps: Poly[], xLo: number, xHi: number, cap = 12, yStep = 1): Content {
  const win = polyWin(ps, xLo, xHi, cap, yStep);
  return polyCoord(ps, win);
}
/** Liegen alle Punkte im Fenster (mit Rand)? */
export function inWindow(win: PolyWin, pts: [number, number][]): boolean {
  return pts.every(([x, y]) => x > win.xMin + 1e-9 && x < win.xMax - 1e-9 && y > win.yMin + 1e-9 && y < win.yMax - 1e-9);
}
export { at, derive, trim, ratio };
export type { Poly };
