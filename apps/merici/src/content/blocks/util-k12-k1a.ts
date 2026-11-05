// Jahrgang 12/13 · Kapitel 1 (LGS), Abschnitte 1.1 und 1.2: gemeinsame Bausteine für k12-k1a-gauss.ts.
// Siehe docs/KATALOG-KLASSE-12.md und scratchpad q/DESIGN-KAP1.md.
//
// SYSTEME: `Row` = { a: Koeffizienten (Variablen in Reihenfolge), c: rechte Seite }, `Sys` = Zeilenliste. Zahlen sind ganz oder halbzahlig
//   (Doubles sind dafür exakt); für Lösungen mit anderen Brüchen rechnet `classify` mit Q.
//  · sysBackward(rng, o)  LGS aus der Lösung und einer Zielstufenform durch Rückwärts-Zeilenoperationen (kleine, schöne Zwischenwerte)
//  · sysRandom(rng, o)    LGS aus Zufallskoeffizienten mit Lösung (Prüfregeln: Determinante ≠ 0, Schranken, Faktoren)
//  · elimTrace(sys)       vollständiger Gauß-Ablauf (Stufenform) als Liste von Schritten { t, p, ft, fq, op, before, pivotRow, after }
//  · classify(sys)        eindeutig / keine / unendlich viele Lösungen (exakt mit Q)
// ANZEIGE: sysShow(rows, o) = LGS-Formel (Zeilen I, II, III mit Herkunft); rowTex; opCmd(e, names) = „| − 2·I“; elimMath(e, names, vars) = Rechenblock
//   für den Lösungsweg (Zeilen untereinander); rowSlots(row, vars, …) = Zeile mit Zahlfeldern je Koeffizient und rechte Seite.
// LÜCKEN/TEXT: nn (Minus- und Komma-Taste immer), tgv (Term-Feld mit festen Variablen-Tasten), nTex (Zahl als TeX, Halbe als Bruch), linStr (Term-Antwort).

import { join, m, texNum, type TexArg } from "@schule/luecken/src/content/math";
import { lgsTex } from "@schule/luecken/src/content/helpers";
import type { Content, Inline, MathContent, Mistake, Rng, SelectGap, Step, TermGap } from "../types";
import { Q, add as qAdd, div as qDiv, mul as qMul, sub as qSub, val as qVal } from "./util-f7-k3b";
import { tg } from "./util-f7-k7";
import { byLevel } from "./util-k9-k1";
import { lenPick } from "./util-k10-k7";
import { ALL, blk, coin, choice, distinctN, fmt, mk, mis, misSel, nn, pick, randInt, retry, sample, sel, shuffle, step, text, wl } from "./util-k11-k5";

export { ALL, blk, byLevel, coin, choice, distinctN, fmt, mk, mis, misSel, nn, pick, randInt, retry, sample, sel, shuffle, step, text, wl };
export type { Draft } from "./util-k11-k5";

// ---------------------------------------------------------------------------
// Zahlen und Formeln

export const gcdN = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcdN(b, a % b));
const close = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;

/** Zahl als TeX: ganz, sonst Bruch (Halbe, Drittel …): −0,5 → -\frac{1}{2} */
export function nTex(v: number): string {
  if (close(v)) return texNum(Math.round(v));
  for (const d of [2, 3, 4, 5, 6, 8, 10, 12]) {
    const n = v * d;
    if (close(n)) return `${n < 0 ? "-" : ""}\\frac{${Math.abs(Math.round(n))}}{${d}}`;
  }
  return texNum(v);
}
/** Zahl als Text (Anzeige, Dezimalkomma; Halbe als 0,5) */
export const nTxt = (v: number) => fmt(v);
/** Bruch-Darstellung der Zahl als Q (Nenner ≤ 12) */
export function toQ(v: number): Q {
  for (const d of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 20, 25, 50, 100, 1000]) if (close(v * d)) return Q(Math.round(v * d), d);
  throw new Error("toQ: " + v);
}

export const VX = ["x", "y", "z"];
export const VX4 = ["x_{1}", "x_{2}", "x_{3}", "x_{4}"];
export const vnames = (n: number) => (n === 4 ? VX4 : VX.slice(0, n));
export const ROWN = ["I", "II", "III", "IV", "V"];

/** Linke Seite Σ aᵢ·vᵢ als TeX; zeros = Nullglieder als „0x“ mitschreiben, sonst weglassen */
export function termTex(a: readonly number[], vars: readonly string[], zeros = false, num: (v: number) => string = nTex): string {
  let out = "";
  a.forEach((c, i) => {
    if (c === 0 && !zeros) return;
    const mag = Math.abs(c);
    const body = c === 0 ? `0${vars[i]}` : mag === 1 ? vars[i] : `${num(mag)}${vars[i]}`;
    out += out === "" ? (c < 0 ? "-" : "") + body : (c < 0 ? " - " : " + ") + body;
  });
  return out || "0";
}

export interface Row { a: number[]; c: number }
export type Sys = Row[];
export const rowTex = (r: Row, vars: readonly string[], zeros = false) => `${termTex(r.a, vars, zeros)} = ${nTex(r.c)}`;
export const cloneRow = (r: Row): Row => ({ a: [...r.a], c: r.c });
export const comb = (r1: Row, f1: number, r2: Row, f2: number): Row => ({ a: r1.a.map((v, i) => f1 * v + f2 * r2.a[i]), c: f1 * r1.c + f2 * r2.c });
export const evalRow = (r: Row, sol: readonly number[]) => r.a.reduce((s, v, i) => s + v * sol[i], 0);
export const rowKey = (r: Row) => `${r.a.join(",")}|${r.c}`;
/** Zeile ohne gemeinsamen Teiler aller Zahlen (Koeffizienten und rechte Seite ganz) */
export const primitiveRow = (r: Row): boolean => { const vals = [...r.a, r.c]; return !vals.every(close) || vals.reduce((q, v) => gcdN(q, Math.abs(Math.round(v))), 0) === 1; };

/** Zeilenoperation hinter dem Strich: „| − 2·I“ bzw. „| 2·II − 3·I“ */
export function cmdTex(target: string, pivot: string, ft: number, fq: number, op: "+" | "−"): string {
  const o = op === "−" ? "-" : "+";
  const f = (k: number) => (k === 1 ? "" : `${k}\\cdot `);
  return ft === 1 ? `\\cmd{${o}}{${f(fq)}\\text{${pivot}}}` : `\\cmd{}{${f(ft)}\\text{${target}}${o}${f(fq)}\\text{${pivot}}}`;
}

/** Operation als Gleichung im Lösungsweg: II′ = II − 2·I */
export function opEqTex(target: string, pivot: string, ft: number, fq: number, op: "+" | "−"): string {
  const f = (k: number) => (k === 1 ? "" : `${k}\\cdot `);
  return `\\text{${target}}' = ${f(ft)}\\text{${target}} ${op === "−" ? "-" : "+"} ${f(fq)}\\text{${pivot}}`;
}

/** Text der Operation für Anweisungen: „II − 2 · I“ */
export function opText(target: string, pivot: string, ft: number, fq: number, op: "+" | "−"): string {
  const f = (k: number) => (k === 1 ? "" : `${k} · `);
  return `${f(ft)}${target} ${op} ${f(fq)}${pivot}`;
}

export interface ShowOpts {
  vars?: readonly string[];
  names?: readonly string[];
  zeros?: boolean;
  /** Herkunft je Zeile (TeX mit \cmd{…} oder MathContent) oder undefined */
  hows?: (string | TexArg | undefined)[];
  /** Zeilenkopf weglassen */
  noNames?: boolean;
  /** Zahlenformat (Standard: ganze Zahlen und Brüche; für Dezimalzahlen texNum) */
  num?: (v: number) => string;
}
/** LGS als Formel: „I: x + y = 3“ usw.; Zeilen dürfen TexArg (mit Lücken) statt Row sein */
export function sysShow(rows: (Row | { l: TexArg; r: TexArg })[], o: ShowOpts = {}) {
  const vars = o.vars ?? VX;
  const names = o.names ?? ROWN;
  return lgsTex(rows.map((row, i) => {
    const l = "a" in row ? termTex(row.a, vars, o.zeros, o.num) : row.l;
    const r = "a" in row ? (o.num ?? nTex)(row.c) : row.r;
    const how = o.hows?.[i];
    return { ...(o.noNames ? {} : { name: names[i] }), l, r, ...(how === undefined ? {} : { how: typeof how === "string" ? m`${how}` : how }) };
  }));
}

// ---------------------------------------------------------------------------
// Exakt lösen (Q) und einteilen

export type Class = { kind: "one"; sol: number[] } | { kind: "none" } | { kind: "inf"; rank: number };

export function classify(sys: Sys): Class {
  const nv = sys[0].a.length;
  const M: Q[][] = sys.map((r) => [...r.a.map((v) => toQ(v)), toQ(r.c)]);
  let rank = 0;
  const pivCols: number[] = [];
  for (let col = 0; col < nv && rank < M.length; col++) {
    const p = M.findIndex((row, i) => i >= rank && row[col].n !== 0);
    if (p < 0) continue;
    [M[rank], M[p]] = [M[p], M[rank]];
    for (let i = 0; i < M.length; i++) {
      if (i === rank || M[i][col].n === 0) continue;
      const f = qDiv(M[i][col], M[rank][col]);
      M[i] = M[i].map((v, j) => qSub(v, qMul(f, M[rank][j])));
    }
    pivCols.push(col);
    rank++;
  }
  for (let i = rank; i < M.length; i++) if (M[i][nv].n !== 0) return { kind: "none" };
  if (rank < nv) return { kind: "inf", rank };
  const sol = new Array<number>(nv).fill(0);
  pivCols.forEach((col, i) => { sol[col] = qVal(qDiv(M[i][nv], M[i][col])); });
  return { kind: "one", sol };
}

// ---------------------------------------------------------------------------
// Gauß-Ablauf

export interface Elim {
  /** Zeile, die verändert wird (Index) und Pivotzeile */
  t: number;
  p: number;
  /** neue Zeile = ft · (alte Zeile t) op fq · (Pivotzeile) */
  ft: number;
  fq: number;
  op: "+" | "−";
  before: Row;
  pivotRow: Row;
  after: Row;
  /** eliminierte Spalte */
  col: number;
}

/** Stufenform durch Elimination (Pivot immer in Zeile = Spalte, kein Zeilentausch); null, wenn ein Pivot 0 ist */
export function elimTrace(sys: Sys): { steps: Elim[]; tri: Sys } | null {
  const rows = sys.map(cloneRow);
  const steps: Elim[] = [];
  const nv = rows[0].a.length;
  for (let col = 0; col < Math.min(nv, rows.length); col++) {
    const piv = rows[col];
    if (piv.a[col] === 0) { if (rows.slice(col + 1).some((r) => r.a[col] !== 0)) return null; continue; }
    for (let t = col + 1; t < rows.length; t++) {
      const ar = rows[t].a[col];
      if (ar === 0) continue;
      const ap = piv.a[col];
      const g = gcdN(Math.abs(ap), Math.abs(ar));
      const ft = Math.abs(ap) / g, fq = Math.abs(ar) / g;
      const op: "+" | "−" = ap * ar > 0 ? "−" : "+";
      const after = comb(rows[t], ft, piv, op === "−" ? -fq : fq);
      steps.push({ t, p: col, ft, fq, op, before: cloneRow(rows[t]), pivotRow: cloneRow(piv), after: cloneRow(after), col });
      rows[t] = after;
    }
  }
  return { steps, tri: rows };
}

/** Rückwärtseinsetzen der Stufenform (Dreiecksform mit nv Zeilen): Lösung (z zuerst berechnet, Ergebnis in Variablenreihenfolge) */
export function backSub(tri: Sys): number[] {
  const nv = tri[0].a.length;
  const sol = new Array<number>(nv).fill(0);
  for (let i = nv - 1; i >= 0; i--) {
    let s = tri[i].c;
    for (let j = i + 1; j < nv; j++) s -= tri[i].a[j] * sol[j];
    sol[i] = s / tri[i].a[i];
  }
  return sol;
}

/** Rückwärtseinsetzen in Zeile i der Dreiecksform: subst = Zeile mit eingesetzten Werten, iso = Umformung nach der Variablen (leer, wenn nichts umzuformen ist) */
export function backParts(tri: Sys, i: number, sol: readonly number[], vars: readonly string[]): { subst: string; iso: string; known: boolean } {
  const nv = tri.length;
  const r = tri[i];
  const known: string[] = [];
  for (let j = i + 1; j < nv; j++) if (r.a[j] !== 0) known.push(`${r.a[j] < 0 ? "-" : "+"} ${Math.abs(r.a[j]) === 1 ? "" : nTex(Math.abs(r.a[j])) + "\\cdot "}${sol[j] < 0 ? `(${nTex(sol[j])})` : nTex(sol[j])}`);
  const lead = r.a[i] === 1 ? vars[i] : r.a[i] === -1 ? `-${vars[i]}` : `${nTex(r.a[i])}${vars[i]}`;
  const subst = `${lead}${known.length ? " " + known.join(" ") : ""} = ${nTex(r.c)}`;
  const rest = r.c - r.a.reduce((s, v, j) => (j > i ? s + v * sol[j] : s), 0);
  const lines: string[] = [];
  if (known.length) { const ks = r.a.reduce((q, v, j) => (j > i ? q + v * sol[j] : q), 0); lines.push(`${lead} ${ks < 0 ? "-" : "+"} ${nTex(Math.abs(ks))} &= ${nTex(r.c)}`); lines.push(`${lead} &= ${nTex(rest)}`); }
  if (r.a[i] !== 1) lines.push(`${vars[i]} &= ${nTex(sol[i])}`);
  return { subst, iso: lines.length ? `\\begin{aligned}${lines.join(" \\\\ ")}\\end{aligned}` : "", known: known.length > 0 };
}

/** Anzeigenamen der Variablen im Text */
export const vlabel = (n: number) => (n === 4 ? ["x₁", "x₂", "x₃", "x₄"] : ["x", "y", "z"].slice(0, n));

/** Rückwärtseinsetzen als Schritte (von unten nach oben, je Variable ein Schritt); sol = Lösung in Variablenreihenfolge */
export function backSteps(tri: Sys, sol: readonly number[], names: readonly string[] = ROWN): Step[] {
  const nv = tri.length;
  const vars = vnames(nv), lab = vlabel(nv);
  const out: Step[] = [];
  for (let i = nv - 1; i >= 0; i--) {
    const r = tri[i];
    const parts = backParts(tri, i, sol, vars);
    const rest = r.c - r.a.reduce((s, v, j) => (j > i ? s + v * sol[j] : s), 0);
    const ai = r.a[i];
    const mist: Mistake[] = [];
    const push = (v: number, message: string, why: string, next: string, row: number, short: string) => { if (Math.abs(v - sol[i]) > 1e-9 && Number.isFinite(v) && Math.abs(v * 100 - Math.round(v * 100)) < 1e-9) mist.push(mis(v, message, why, next, row, short)); };
    if (ai !== 1) push(rest, `Teile noch durch die Zahl vor ${lab[i]}.`, "Nach dem Einsetzen steht die Variable noch mit ihrem Faktor da.", "Die Zahl vor der Variablen wird durch Teilen entfernt.", 1, `${fmt(rest)} ist erst das ${fmt(ai)}-Fache von ${lab[i]}: durch ${fmt(ai)} teilen.`);
    if (parts.known) {
      const plus = (r.c + r.a.reduce((s, v, j) => (j > i ? s + v * sol[j] : s), 0)) / ai;
      push(plus, "Beim Umstellen wechselt ein Glied das Vorzeichen.", "Die bekannten Werte müssen von der rechten Seite abgezogen, nicht addiert werden.", "Bring die Glieder mit bekannten Werten auf die rechte Seite und achte auf das Vorzeichen.", 1, `Die bekannten Glieder werden abgezogen, nicht addiert.`);
      push(r.c / ai, "Die schon berechneten Werte gehören in die Zeile.", ai === 1 ? "Du hast die bekannten Variablen nicht eingesetzt, sondern die rechte Seite übernommen." : "Du hast nur die rechte Seite durch den Faktor geteilt und die bekannten Variablen nicht eingesetzt.", "Setze zuerst die bekannten Werte in diese Zeile ein.", 0, ai === 1 ? "Die bekannten Werte müssen eingesetzt werden." : `Die bekannten Werte müssen eingesetzt werden, bevor du teilst.`);
    } else if (r.c !== 0 && ai !== 1) push(ai / r.c, "Die rechte Seite wird durch die Zahl vor der Variablen geteilt, nicht umgekehrt.", "Du hast Zähler und Nenner vertauscht.", "Überlege: Wie oft passt der Faktor in die rechte Seite?", 1, `Geteilt wird die rechte Seite durch ${fmt(ai)}.`);
    if (sol[i] !== 0) push(-sol[i], "Prüfe das Vorzeichen deines Ergebnisses.", "Beim Umformen ist ein Vorzeichen gekippt.", "Setze dein Ergebnis zur Probe in die Zeile ein.", 1, `Das Vorzeichen des Ergebnisses ist umgekehrt.`);
    const content: Content[] = [];
    if (i < nv - 1) content.push(tx("Bekannt: " + sol.slice(i + 1).map((v, k) => `$${vars[i + 1 + k]} = ${nTex(v)}$`).join(", ")));
    content.push(tx(`$${vars[i]} =$ `, nn(sol[i], mist)));
    out.push(step(
      `Berechne ${lab[i]} aus Zeile ${names[i]}.`, content,
      i === nv - 1 ? "Nur die letzte Zeile enthält eine einzige Variable. Was musst du mit der Gleichung tun, damit die Variable allein steht?" : `Setze die schon berechneten Werte in Zeile ${names[i]} ein und löse nach ${lab[i]} auf.`,
      `${lab[i]} = ${fmt(sol[i])}`,
      [
        wl(i === nv - 1 ? "Letzte Zeile" : "Werte einsetzen", i === nv - 1 ? `Zeile ${names[i]} enthält nur noch ${lab[i]}.` : `In Zeile ${names[i]} stehen nur noch ${lab[i]} und schon bekannte Variablen.`, parts.subst),
        parts.iso ? wl("Auflösen", `Ich löse nach ${lab[i]} auf.`, parts.iso) : wl("Ergebnis", `${lab[i]} = ${fmt(sol[i])}.`),
      ],
    ));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Lösungsweg-Rechenblöcke

/** Elimination als Rechenblock: Zeile, Vielfaches, Ergebniszeile untereinander (Variablen spaltenweise, Nullglieder sichtbar) */
export function elimMath(e: Elim, names: readonly string[], vars: readonly string[], unit = "", num: (v: number) => string = nTex, unitLastOnly = false): string {
  const tn = names[e.t], pn = names[e.p];
  const s = e.op === "−" ? -1 : 1;
  const scaledT = comb(e.before, e.ft, { a: e.before.a.map(() => 0), c: 0 }, 0);
  const scaledP = comb(e.pivotRow, s * e.fq, { a: e.pivotRow.a.map(() => 0), c: 0 }, 0);
  const u = unit ? `\\,${unit}` : "";
  const u0 = unitLastOnly ? "" : u;
  const lines: string[] = [];
  if (e.ft === 1) lines.push(`\\text{${tn}}:&& ${termTex(e.before.a, vars, true, num)} &= ${num(e.before.c)}${u0}`);
  else lines.push(`${e.ft}\\cdot\\text{${tn}}:&& ${termTex(scaledT.a, vars, true, num)} &= ${num(scaledT.c)}${u0}`);
  const pl = `${s < 0 ? "-" : "+"}${e.fq === 1 ? "" : e.fq + "\\cdot "}\\text{${pn}}`;
  lines.push(`${pl}:&& ${termTex(scaledP.a, vars, true, num)} &= ${num(scaledP.c)}${u0}`);
  lines.push(`\\text{${tn}}':&& ${termTex(e.after.a, vars, true, num)} &= ${num(e.after.c)}${u}`);
  return `\\begin{aligned}${lines.join(" \\\\ ")}\\end{aligned}`;
}

/** Zeile mit Zahlfeldern: Koeffizienten (l) und rechte Seite (r); fixedZero = Stellen bis einschließlich dieser Spalte als „0x“ festgeschrieben (kein Feld) */
export function rowSlots(row: Row, vars: readonly string[], o: { fixedUpTo?: number; mist?: (col: number) => Mistake[] } = {}): { l: MathContent; r: MathContent } {
  const parts: TexArg[] = [];
  row.a.forEach((c, i) => {
    if (i > 0) parts.push(" + ");
    if (o.fixedUpTo !== undefined && i <= o.fixedUpTo) { parts.push(`0${vars[i]}`); return; }
    parts.push(nn(c, o.mist?.(i) ?? []), vars[i]);
  });
  return { l: join(parts, ""), r: join([nn(row.c, o.mist?.(row.a.length) ?? [])], "") };
}

/** Rechenblock ohne Ergebniszeile: die beiden vervielfachten Zeilen untereinander */
export function scaledMath(e: Elim, names: readonly string[], vars: readonly string[]): string {
  const tn = names[e.t], pn = names[e.p];
  const s = e.op === "−" ? -1 : 1;
  const zero = { a: e.before.a.map(() => 0), c: 0 };
  const sT = comb(e.before, e.ft, zero, 0), sP = comb(e.pivotRow, s * e.fq, zero, 0);
  const lead = (k: number, n: string) => (k === 1 ? `\\text{${n}}` : `${k}\\cdot\\text{${n}}`);
  return `\\begin{aligned}${lead(e.ft, tn)}:&& ${termTex(sT.a, vars, true)} &= ${nTex(sT.c)} \\\\ ${s < 0 ? "-" : "+"}${e.fq === 1 ? "" : e.fq + "\\cdot "}\\text{${pn}}:&& ${termTex(sP.a, vars, true)} &= ${nTex(sP.c)}\\end{aligned}`;
}

// ---------------------------------------------------------------------------
// Fehlerhinweise für Zeilenoperationen

/** typische falsche Werte je Stelle einer neuen Zeile; worked: Zeile 0 = Faktor, Zeile 1 = neue Zeile */
export function elimMistakes(e: Elim, col: number, names: readonly string[]): Mistake[] {
  const isC = col === e.before.a.length;
  const s = e.op === "−" ? -1 : 1;
  const tv = isC ? e.before.c : e.before.a[col];
  const pv = isC ? e.pivotRow.c : e.pivotRow.a[col];
  const right = e.ft * tv + s * e.fq * pv;
  const out: Mistake[] = [];
  const add = (v: number, message: string, why: string, next: string, short?: string) => { if (Math.abs(v - right) > 1e-9) out.push(mis(v, message, why, next, 1, short)); };
  // Vorzeichen des Vielfachen vertauscht (Operation falsch herum angewendet)
  add(e.ft * tv - s * e.fq * pv, "Das Vorzeichen des abgezogenen bzw. addierten Vielfachen stimmt nicht.",
    e.op === "−" ? `Bei „${opText(names[e.t], names[e.p], e.ft, e.fq, "−")}“ wird das Vielfache abgezogen, du hast es addiert.` : `Bei „${opText(names[e.t], names[e.p], e.ft, e.fq, "+")}“ wird das Vielfache addiert, du hast es abgezogen.`,
    "Rechne Stelle für Stelle: alte Zahl, dann das Vielfache der Pivotzeile mit dem Zeichen der Operation.", `${fmt(e.ft * tv - s * e.fq * pv)} statt ${fmt(right)}: das Zeichen der Operation gilt für jede Stelle.`);
  // Faktor nicht angewendet
  if (e.fq !== 1 || e.ft !== 1) add(tv + s * pv, "Das Vielfache gilt für die ganze Zeile: Jede Zahl wird mit dem Faktor multipliziert.",
    "Du hast die Zeilen ohne den Faktor verrechnet.", "Multipliziere zuerst jede Zahl der Zeile mit dem Faktor, dann rechne.", `${fmt(tv + s * pv)} statt ${fmt(right)}: der Faktor wirkt auf jede Stelle.`);
  if (isC) add(tv, "Die rechte Seite ändert sich genauso wie die linke Seite.", "Du hast die rechte Seite unverändert gelassen.", "Wende dieselbe Rechnung wie bei den Variablen auf die rechte Seite an.", `Die rechte Seite bleibt nicht ${fmt(tv)}.`);
  return out;
}

// ---------------------------------------------------------------------------
// Systeme erzeugen

export const nonzero = (rng: Rng, lo: number, hi: number) => retry(() => { const v = randInt(rng, lo, hi); return v === 0 ? null : v; });

export interface TriOpts {
  /** Koeffizient der ersten Zeile (Standard 1) */
  lead?: number;
  /** Koeffizienten neben der Diagonale: Betrag höchstens */
  cmax?: number;
  /** Diagonalelemente (mittlere Zeilen): Betrag höchstens */
  dmax?: number;
  /** erlaubte Werte des letzten Diagonalelements */
  fset?: number[];
  /** Anteil der Nullen neben der Diagonale */
  zero?: number;
  /** auch negative Diagonalelemente (mittlere Zeilen) */
  dneg?: boolean;
}

/** Dreiecks-/Stufenform mit Lösung sol (rechte Seiten aus der Lösung) */
export function triBuild(rng: Rng, sol: readonly number[], o: TriOpts = {}): Sys {
  const nv = sol.length;
  const cm = o.cmax ?? 3, dm = o.dmax ?? 3;
  const tri: Sys = [];
  for (let i = 0; i < nv; i++) {
    const a = new Array<number>(nv).fill(0);
    for (let j = i; j < nv; j++) {
      if (j === i) a[j] = i === 0 ? (o.lead ?? 1) : i === nv - 1 && o.fset ? pick(rng, o.fset) : o.dneg && coin(rng, 0.3) ? -nonzero(rng, 1, dm) : nonzero(rng, 1, dm);
      else a[j] = rng() < (o.zero ?? 0.15) ? 0 : nonzero(rng, -cm, cm);
    }
    tri.push({ a, c: a.reduce((s, v, j) => s + v * sol[j], 0) });
  }
  return tri;
}

export interface BackOpts extends TriOpts {
  nv?: 3 | 4;
  sol: number[];
  /** Rückwärts-Faktoren (ohne 0): Betrag höchstens */
  kmax?: number;
  /** Zeile 3 ohne x (kein Vielfaches der ersten Zeile) */
  mZero?: boolean;
  rhsMax?: number;
  /** Koeffizienten im Ausgangssystem höchstens (Betrag) */
  amax?: number;
}

/** Zielstufenform (Dreieck) und das daraus rückwärts gebildete Ausgangssystem (Zeile i + k·Zeile j); alle Eliminationsfaktoren ≤ kmax */
export function sysBackward(rng: Rng, o: BackOpts): { sys: Sys; tri: Sys } {
  const nv = o.sol.length;
  const km = o.kmax ?? 3;
  return retry(() => {
    const tri = triBuild(rng, o.sol, o);
    const sys: Sys = tri.map(cloneRow);
    for (let i = 1; i < nv; i++) for (let j = 0; j < i; j++) {
      const k = o.mZero && i === 2 && j === 0 ? 0 : rng() < 0.12 && i > 1 ? 0 : nonzero(rng, -km, km);
      sys[i] = comb(sys[i], 1, tri[j], k);
    }
    const am = o.amax ?? 9, rm = o.rhsMax ?? 30;
    if (sys.some((r) => r.a.some((v) => Math.abs(v) > am) || Math.abs(r.c) > rm || !close(r.c) || r.a.every((v) => v === 0))) return null;
    if (new Set(sys.map(rowKey)).size < nv || !sys.every(primitiveRow)) return null;
    if (classify(sys).kind !== "one") return null;
    return { sys, tri };
  });
}

export interface RandOpts {
  nv?: 3 | 4;
  rows?: number;
  sol: number[];
  cmax?: number;
  zero?: number;
  rhsMax?: number;
  /** höchster Betrag in Zwischenergebnissen des Gauß-Ablaufs (nach allen Schritten) */
  mid?: number;
  /** erste Zeile: Koeffizient von x positiv, optional genau 1 */
  leadOne?: boolean;
  /** Bedingung an die Stufe (z. B. genau ein Skalier-Schritt) */
  accept?: (sys: Sys, steps: Elim[]) => boolean;
}

/** Zufallssystem mit vorgegebener Lösung; rechte Seiten aus der Lösung berechnet */
export function sysRandom(rng: Rng, o: RandOpts): { sys: Sys; steps: Elim[]; tri: Sys } {
  const nv = o.nv ?? 3, n = o.rows ?? nv, cm = o.cmax ?? 4;
  return retry(() => {
    const sys: Sys = [];
    for (let i = 0; i < n; i++) {
      const a = Array.from({ length: nv }, () => (rng() < (o.zero ?? 0.12) ? 0 : nonzero(rng, -cm, cm)));
      if (a.every((v) => v === 0)) return null;
      const first = a.find((v) => v !== 0)!;
      if (first < 0 && rng() < 0.6) for (let j = 0; j < nv; j++) a[j] = -a[j];
      sys.push({ a, c: a.reduce((s, v, j) => s + v * o.sol[j], 0) });
    }
    if (o.leadOne) { const f = sys[0].a[0]; if (f !== 1) return null; }
    if (sys.some((r) => !close(r.c) || Math.abs(r.c) > (o.rhsMax ?? 30))) return null;
    if (new Set(sys.map(rowKey)).size < n || !sys.every(primitiveRow)) return null;
    if (sys[0].a[0] === 0 || sys[1].a[1] === 0 && nv > 1 && false) return null;
    const cl = classify(sys);
    if (cl.kind !== "one") return null;
    const tr = elimTrace(sys);
    if (!tr) return null;
    const big = Math.max(...tr.tri.flatMap((r) => [...r.a, r.c].map(Math.abs)), ...tr.steps.flatMap((s) => [...s.after.a, s.after.c].map(Math.abs)));
    if (big > (o.mid ?? 40)) return null;
    if (o.accept && !o.accept(sys, tr.steps)) return null;
    return { sys, steps: tr.steps, tri: tr.tri };
  });
}

/** Lösung (x, y, z) wählen */
export function pickSol(rng: Rng, nv: number, lo: number, hi: number, o: { neg?: boolean; halves?: boolean; distinct?: boolean } = {}): number[] {
  return retry(() => {
    const sol = Array.from({ length: nv }, () => randInt(rng, lo, hi));
    if (o.neg === true && !sol.some((v) => v < 0)) return null;
    if (o.neg === false && sol.some((v) => v < 0)) return null;
    if (o.distinct !== false && new Set(sol).size < nv) return null;
    if (sol.every((v) => v === 0)) return null;
    if (o.halves) sol[randInt(rng, 0, nv - 1)] = pick(rng, [0.5, -0.5, 1.5]);
    return sol;
  });
}

// ---------------------------------------------------------------------------
// Term-Felder

/** Term-Feld mit festen Variablen-Tasten (verrät nicht, welche Variablen vorkommen) */
export function tgv(answer: string, vars: string[], mistakes: (({ term: string; message: string; remark?: boolean } & Partial<Mistake>))[] = [], extra: Partial<TermGap> = {}): TermGap {
  const plain = mistakes.map((x) => ({ ...x }));
  return tg(answer, { vars, fraction: true, width: 9, mistakes: plain as never, ...extra });
}

/** c₀ + Σ cᵢ·vᵢ als Term-Antwort („3-t“, „-1+3t“, „1+t/2“, „2-3s/2+t/2“) */
export function polyStr(c0: number, coefs: readonly number[], vars: readonly string[]): string {
  const num = (k: number): string => { const q = toQ(Math.abs(k)); return q.d === 1 ? String(q.n) : `${q.n}/${q.d}`; };
  const coef = (k: number, v: string): string => {
    const q = toQ(Math.abs(k));
    if (q.d === 1) return q.n === 1 ? v : `${q.n}${v}`;
    return `${q.n === 1 ? "" : q.n}${v}/${q.d}`;
  };
  let out = "";
  if (c0 !== 0) out += (c0 < 0 ? "-" : "") + num(c0);
  coefs.forEach((k, i) => { if (k !== 0) out += (k < 0 ? "-" : out === "" ? "" : "+") + coef(k, vars[i]); });
  return out || "0";
}
/** dasselbe als TeX („3 - t“, „-1 + 3t“, „1 + \\frac{1}{2}t“) */
export function polyTex(c0: number, coefs: readonly number[], vars: readonly string[]): string {
  let out = "";
  if (c0 !== 0) out += nTex(c0);
  coefs.forEach((k, i) => {
    if (k === 0) return;
    const mag = Math.abs(k);
    const body = mag === 1 ? vars[i] : `${nTex(mag)}${vars[i]}`;
    out += out === "" ? (k < 0 ? "-" : "") + body : (k < 0 ? " - " : " + ") + body;
  });
  return out || "0";
}
export const linStr = (a: number, b: number, v = "t"): string => polyStr(a, [b], [v]);
export const linTexT = (a: number, b: number, v = "t"): string => polyTex(a, [b], [v]);

// ---------------------------------------------------------------------------
// Auswahl mit ausgeglichener Optionslänge

export interface WrongOpt { texts: string[]; message?: string; why?: string; next?: string }
/** Einfachauswahl: Formulierungsvarianten je Option, die richtige hat einen zufälligen Längenrang; Hinweise je falscher Option */
export function lenChoice(rng: Rng, correct: string[], wrongs: WrongOpt[]): Extract<Content, { t: "choice" }> {
  const { correct: c, wrongs: w } = lenPick(rng, correct, wrongs.map((x) => x.texts));
  const all = shuffle(rng, [c, ...w]);
  const mistakes = wrongs.flatMap((x, i) => {
    if (!x.message) return [];
    const base = { option: all.indexOf(w[i]), message: x.message, ...(x.why ? { why: x.why } : {}), ...(x.next ? { next: x.next } : {}) };
    return [base];
  });
  return { t: "choice", options: all, answer: [all.indexOf(c)], ...(mistakes.length ? { mistakes } : {}) };
}

// ---------------------------------------------------------------------------
// Kleines

/** TeX-Stück als lesbarer Text (für Tipp und kurzen Lösungsweg): „3 − 2t“, „1/2“ */
export const X = (tex: string): string => tex
  .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, (_m, a: string, b: string) => `${/[+\-\s]/.test(a.replace(/^-/, "")) ? `(${a})` : a}/${/[+\-\s]/.test(b.replace(/^-/, "")) ? `(${b})` : b}`).replace(/\{,\}/g, ",").replace(/\\cdot\s*/g, " · ").replace(/\\mid/g, "|").replace(/\\(?:,|;|quad)/g, " ")
  .replace(/\\(?:left|right)/g, "").replace(/_\{(\d)\}/g, (_m, d: string) => "₀₁₂₃₄₅₆₇₈₉"[Number(d)]).replace(/-/g, "−").replace(/\s+/g, " ").trim();
/** „Das 2-Fache von I wird abgezogen“ bzw. „I wird abgezogen“ */
export const vielfach = (f: number, name: string, op: "+" | "−" | "-"): string => `${f === 1 ? name : `Das ${f}-Fache von ${name}`} wird ${op === "+" ? "addiert" : "abgezogen"}`;
/** Aufzählung: „I, II und III“ */
export const und = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} und ${items[items.length - 1]}`);
export const tx = (...parts: Inline[]): Content => ({ t: "text", parts });
/** Auswahl mit fester Reihenfolge */
export function selFixed(options: string[], answer: number, msgs: Record<number, string> = {}): SelectGap {
  return sel(options, answer, Object.entries(msgs).filter(([k]) => Number(k) !== answer).map(([k, message]) => ({ option: Number(k), message })));
}
export const ANZ = ["keine Lösung", "genau eine Lösung", "unendlich viele Lösungen"];
export type Kind = "none" | "one" | "inf";
export const kindIdx = (k: Kind) => (k === "none" ? 0 : k === "one" ? 1 : 2);

/** wahr, wenn die Zeilen in Stufenform stehen (jede Zeile beginnt eine Variable später; Nullzeilen nur unten) */
export function isStufenform(sys: Sys): boolean {
  let last = -1;
  for (const r of sys) {
    const lead = r.a.findIndex((v) => v !== 0);
    if (lead < 0) { last = 99; continue; }
    if (lead <= last) return false;
    last = lead;
  }
  return true;
}

export { qAdd, Q };
