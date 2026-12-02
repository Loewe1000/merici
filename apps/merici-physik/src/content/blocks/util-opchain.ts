// Rechenkette (t: "opchain") für „Gleichungen durch Rückwärtsrechnen lösen“ (Klasse 7 gleichung-rueckwaerts, Klasse 8
// wdh-gleichung-rueckwaerts). Baut aus den Vorwärts-Rechnungen und der Lösung den Inhaltsknoten:
//   Stufe 1 (leicht): Umkehrungen vorgegeben, das Kind trägt die Werte ein
//   Stufe 2 (mittel): Umkehrung aus vier Kärtchen wählen oder an den Pfeil ziehen (typische Verwechslungen), dann die Werte
//   Stufe 3 (schwer): Umkehrung selbst tippen (Termfeld mit cmd-Prüfung: „− 16“ = „+ (−16)“), dann die Werte
// Rückmeldungen zu den Werten (Reihenfolge, nicht umgekehrt, Rechenfehler, Folgefehler) kommen gemeinsam aus checkOpChain.

import type { ChainSign, Level, NumberGap, OpChain, Rng, SelectGap, TermGap } from "../types";
import { CHAIN_INV, chainApply, chainNum, chainOpText } from "@schule/luecken/src/content/opchain";
import { shuffled as shuffle } from "./util-common";

export interface ChainOpSpec { op: ChainSign; n: number }

const FAMILY: Record<ChainSign, string> = { "+": "Subtraktion", "−": "Addition", "·": "Division", ":": "Multiplikation" };

/** Werte der Kette: vals[0] = Start (Lösung), vals[i + 1] = Ergebnis nach ops[i] */
export function chainValues(ops: readonly ChainOpSpec[], sol: number): number[] {
  const vals = [sol];
  for (const o of ops) vals.push(chainApply(vals[vals.length - 1], o.op, o.n));
  return vals;
}

/** Hinweis, wenn am Pfeil j die Umkehrung der Rechnung m steht (m < j: früher, m > j: schon umgekehrt) */
function otherMessage(ops: readonly ChainOpSpec[], j: number, m: number): string {
  const other = chainOpText(ops[m].op, ops[m].n);
  const here = chainOpText(ops[j].op, ops[j].n);
  if (m > j) return `Das ist die Umkehrung von ${other}. Die hast du schon gemacht – hier steht ${here}.`;
  return j === ops.length - 1
    ? `Das ist die Umkehrung von ${other}. Rückwärts kehrst du zuerst die letzte Rechnung um.`
    : `Das ist die Umkehrung von ${other}. Sie kommt erst später dran – hier steht ${here}.`;
}

/** Kärtchen zur Umkehrung von ops[j]: richtig, dieselbe Rechnung noch einmal, Umkehrung einer anderen Rechnung, falsche Rechenart, falsche Zahl */
function cardsFor(ops: readonly ChainOpSpec[], j: number, end: number, rng: Rng): SelectGap {
  const { op, n } = ops[j];
  const inv = CHAIN_INV[op];
  const forward = chainOpText(op, n);
  const right = chainOpText(inv, n);
  const cands: { text: string; message: string }[] = [];
  const add = (text: string, message: string) => { if (text !== right && !cands.some((c) => c.text === text)) cands.push({ text, message }); };
  add(forward, `Die Umkehrung von ${forward} ist ${right}.`);
  for (const m of shuffle(rng, ops.map((_, i) => i).filter((i) => i !== j))) {
    add(chainOpText(CHAIN_INV[ops[m].op], ops[m].n), otherMessage(ops, j, m));
  }
  const flip: ChainSign = op === "+" || op === "−" ? "·" : "+";
  add(chainOpText(flip, n), `Prüfe die Rechenart. Die Umkehrung von ${forward} ist eine ${FAMILY[op]}.`);
  const numbers = [...ops.map((o) => o.n), Math.abs(end), n + 2, n + 1, Math.max(2, n - 1)].filter((x) => x !== n && x !== 0);
  for (const x of numbers) add(chainOpText(inv, x), `Prüfe die Zahl. Wer ${forward} rechnet, muss mit derselben Zahl umkehren.`);
  const picked = [{ text: right, message: "" }, ...cands.slice(0, 3)];
  const options = shuffle(rng, picked.map((c) => c.text));
  return {
    gap: "select",
    options,
    answer: options.indexOf(right),
    mistakes: picked.slice(1).map((c) => ({ option: options.indexOf(c.text), message: c.message, code: "rueck.umkehrung", tag: "Umkehrung" })),
  };
}

/** Umkehrung tippen (Termfeld): richtig ist jede Schreibweise mit derselben Wirkung auf die Gleichung (z. B. „− 16“ und „+ (−16)“) */
function typedFor(ops: readonly ChainOpSpec[], j: number, vals: readonly number[], v: string): TermGap {
  const { op, n } = ops[j];
  const inv = CHAIN_INV[op];
  const forward = chainOpText(op, n);
  const text = (o: ChainSign, x: number) => `${o}${x < 0 ? `(${chainNum(x)})` : chainNum(x)}`;
  const mistakes: NonNullable<TermGap["mistakes"]> = [{ term: text(op, n), message: `Die Umkehrung von ${forward} ist ${chainOpText(inv, n)}.`, code: "rueck.umkehrung", tag: "nicht umgekehrt" }];
  ops.forEach((o, m) => {
    if (m === j || (o.op === op && o.n === n)) return;
    mistakes.push({ term: text(CHAIN_INV[o.op], o.n), message: otherMessage(ops, j, m), code: "rueck.umkehrung", tag: "andere Umkehrung" });
  });
  // linke Seite der örtlichen Gleichung: Variable und Rechnung, rechts der Wert danach („x + 16 = 72“)
  const eq = `${v}${op === "·" ? "·" : op === ":" ? ":" : op === "−" ? "-" : "+"}${n < 0 ? `(${n})` : n}=${vals[j + 1]}`;
  return { gap: "term", answer: text(inv, n), vars: [v], cmd: { eq, v }, width: 6, mistakes };
}

/**
 * Rechenkette zu „Start · … = Ende“: stage 1 = Umkehrungen vorgegeben, 2 = Kärtchen, 3 = getippt. Alle Werte außer dem Endwert sind Felder.
 */
export function buildOpChain(ops: readonly ChainOpSpec[], sol: number, v: string, stage: Level, rng: Rng): OpChain {
  const vals = chainValues(ops, sol);
  const end = vals[vals.length - 1];
  const digits = Math.max(...vals.map((x) => chainNum(x).length));
  const fields: NumberGap[] = ops.map((_, j) => ({ gap: "number", answer: vals[j], signed: true, width: Math.max(3, digits) }));
  const back = ops.map((_, j) => (stage === 1 ? null : stage === 2 ? cardsFor(ops, j, end, rng) : typedFor(ops, j, vals, v)));
  return { t: "opchain", v, ops: ops.map((o) => ({ ...o })), values: vals, back, fields };
}

/** Text der Rückwärts-Rechnungen für den Lösungsweg: „72 − 16 = 56, 56 : 7 = 8“ */
export function backwardText(ops: readonly ChainOpSpec[], vals: readonly number[]): string {
  return [...ops].reverse().map((o, i) => `${chainNum(vals[vals.length - 1 - i], true)} ${CHAIN_INV[o.op]} ${chainNum(o.n, true)} = ${chainNum(vals[vals.length - 2 - i])}`).join(", ");
}
