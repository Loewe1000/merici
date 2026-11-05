// Rechenkette (t: "opchain"): Vorwärts-Kette aus der Gleichung, darunter die Rückwärts-Kette mit Umkehrungen und Werten.
// Reine Logik ohne Oberfläche – die Ansicht (ui/content/opchain.tsx), die Prüfung (check.ts), der MCP-Text und die Selbsttests
// rufen dieselben Funktionen. Die Felder sind gewöhnliche Lücken (Zahl, Auswahl, Termlücke mit cmd); hier steht ihre Reihenfolge
// (von rechts nach links) und die gemeinsame Rückmeldung, die mehrere Felder zusammen betrifft.

import { parseOp } from "@app/src/content/eqchain";
import type { ChainSign, GapInput, GapVerdict, NumberGap, OpChain, SelectGap, TermGap } from "@app/src/content/types";

export const CHAIN_INV: Record<ChainSign, ChainSign> = { "+": "−", "−": "+", "·": ":", ":": "·" };

/** Zahl als Text: „−3“; als Operand in Klammern: „(−3)“ */
export const chainNum = (x: number, paren = false): string => {
  const s = (x < 0 ? "−" : "") + String(Math.abs(Math.round(x * 1e9) / 1e9)).replace(".", ",");
  return paren && x < 0 ? `(${s})` : s;
};

/** Rechnung als Text: „· 7“, „+ (−3)“ */
export const chainOpText = (op: ChainSign, n: number): string => `${op} ${chainNum(n, true)}`;

/** Rechnung als TeX (Beschriftung am Pfeil): „\\cdot\\,7“, „+\\,(−3)“ */
export const chainOpTex = (op: ChainSign, n: number): string => `${{ "+": "+", "−": "-", "·": "\\cdot", ":": ":" }[op]}\\,${n < 0 ? `(-${Math.abs(n)})` : Math.abs(n)}`;

/** Wert als TeX */
export const chainNumTex = (x: number): string => (x < 0 ? "-" : "") + String(Math.abs(x)).replace(".", "{,}");

/** Rechnung ausführen */
export const chainApply = (x: number, op: ChainSign, n: number): number => (op === "+" ? x + n : op === "−" ? x - n : op === "·" ? x * n : x / n);

const sameNum = (a: number, b: number) => Math.abs(a - b) < 1e-9;

/**
 * Lücken der Kette in Tab-Reihenfolge: von rechts nach links, je Pfeil erst die Umkehrung (falls ein Feld), dann der Wert
 * (also Pfeil n−1, Wert n−1, Pfeil n−2, Wert n−2, … Wert 0).
 */
export function opchainGaps(node: OpChain): (NumberGap | SelectGap | TermGap)[] {
  const out: (NumberGap | SelectGap | TermGap)[] = [];
  for (let j = node.ops.length - 1; j >= 0; j--) {
    const back = node.back[j];
    if (back) out.push(back);
    out.push(node.fields[j]);
  }
  return out;
}

/** Die vorwärts gerechnete Gleichung als Text: „(x · 7) + 16 = 72“ im Stil der Aufgaben („7x + 16 = 72“ macht der Generator) */
export function opchainPlain(node: OpChain): string {
  const n = node.ops.length;
  const gap = (j: number) => `[[${node.back[j] ? ("options" in node.back[j]! ? (node.back[j] as SelectGap).options[(node.back[j] as SelectGap).answer] : (node.back[j] as TermGap).answer) : chainOpText(CHAIN_INV[node.ops[j].op], node.ops[j].n)}]]`;
  const forward = [node.v, ...node.ops.map((o) => `→ ${chainOpText(o.op, o.n)} →`).flatMap((arrow, j) => [arrow, j === n - 1 ? chainNum(node.values[n]) : "☐"])];
  const backward = [chainNum(node.values[n]), ...node.ops.map((_, k) => { const j = n - 1 - k; return `← ${gap(j)} ← [[${chainNum(node.values[j])}]]`; })];
  return `vorwärts: ${forward.join(" ")}; rückwärts (von rechts): ${backward.join(" ")}`;
}

/** Umkehrung, die das Kind am Pfeil j eingetragen hat, als Rechenfunktion (null = noch leer/nicht lesbar); text = Anzeige */
function userInverse(node: OpChain, j: number, input: GapInput | undefined): { fn: (x: number) => number; text: string | null } | null {
  const gap = node.back[j];
  if (!gap || !input) return null;
  if (gap.gap === "select" && input.kind === "select") {
    if (input.index === null) return null;
    const text = gap.options[input.index] ?? "";
    const m = /^([+−·:])\s*\(?(−?\d+(?:,\d+)?)\)?$/.exec(text.trim());
    if (!m) return null;
    const n = Number(m[2].replace("−", "-").replace(",", "."));
    return { fn: (x) => chainApply(x, m[1] as ChainSign, n), text };
  }
  if (gap.gap === "term" && input.kind === "term" && input.text.trim()) {
    const op = parseOp(input.text, node.v);
    if ("error" in op || op.kind === "simplify") return null;
    if (op.kind === "add") {
      const b = Number(op.amount.b.n) / Number(op.amount.b.d);
      return { fn: (x) => (op.sign === "+" ? x + b : x - b), text: null };
    }
    const k = Number(op.k.n) / Number(op.k.d);
    return { fn: (x) => (op.kind === "mul" ? x * k : x / k), text: null };
  }
  return null;
}

/**
 * Gemeinsame Rückmeldung der Rechenkette, nach den Einzelprüfungen der Felder: Ein falscher Wert bekommt, was zu ihm passt –
 *  · Folgefehler: Der Wert stimmt zur eigenen (falschen) Umkehrung bzw. zum falschen Wert davor → gelber Hinweis, der Fehler liegt früher
 *  · die Rechnung vorwärts statt der Umkehrung gerechnet
 *  · falsche Reihenfolge (eine Rechnung vor der letzten umgekehrt)
 *  · sonst Rechenfehler: „72 − 16 = …“ (nennt die Rechnung, nicht das Ergebnis)
 */
export function checkOpChain(node: OpChain, indexOf: Map<object, number>, inputs: readonly GapInput[], verdicts: GapVerdict[], parseNumber: (text: string) => number | null): void {
  const n = node.ops.length;
  const valueAt = (j: number): number | null => {
    if (j >= n) return node.values[n];
    const i = indexOf.get(node.fields[j]);
    const input = i === undefined ? undefined : inputs[i];
    return input?.kind === "number" && input.text.trim() ? parseNumber(input.text) : null;
  };
  for (let j = n - 1; j >= 0; j--) {
    const vi = indexOf.get(node.fields[j]);
    if (vi === undefined || verdicts[vi]?.status !== "error") continue;
    const input = inputs[vi];
    const x = input?.kind === "number" ? parseNumber(input.text) : null;
    if (x === null) continue;
    const own = valueAt(j + 1);
    const prev = own ?? node.values[j + 1];
    const { op, n: amount } = node.ops[j];
    const inv = CHAIN_INV[op];
    const ai = node.back[j] ? indexOf.get(node.back[j]!) : undefined;
    const arrowIn = userInverse(node, j, ai === undefined ? undefined : inputs[ai]);
    const arrowWrong = !!node.back[j] && ai !== undefined && verdicts[ai]?.status !== "ok";
    const prevWrong = own !== null && j + 1 < n && !sameNum(own, node.values[j + 1]);
    const use = arrowWrong && arrowIn ? arrowIn.fn : (v: number) => chainApply(v, inv, amount);
    // Folgefehler: von hier an stimmt die Rechnung zu dem, was das Kind davor eingetragen hat
    if ((prevWrong || (arrowWrong && arrowIn)) && sameNum(use(prev), x)) {
      verdicts[vi] = prevWrong
        ? { status: "remark", message: "Ab hier rechnest du richtig weiter – der Wert davor stimmt noch nicht.", code: "rueck.folge", tag: "Folgefehler" }
        : { status: "remark", message: "Das passt zu deiner Umkehrung – aber die Umkehrung ist noch nicht richtig.", code: "rueck.folge", tag: "Folgefehler" };
      continue;
    }
    if (sameNum(chainApply(prev, op, amount), x)) {
      verdicts[vi] = { status: "error", message: "Das ist die Rechnung vorwärts. Rückwärts kehrst du sie um.", code: "rueck.gleich", tag: "nicht umgekehrt" };
      continue;
    }
    let wrongOrder = false;
    for (let m = 0; m < j; m++) if (sameNum(chainApply(prev, CHAIN_INV[node.ops[m].op], node.ops[m].n), x)) wrongOrder = true;
    if (wrongOrder) {
      verdicts[vi] = { status: "error", message: j === n - 1 ? "Rückwärts kehrst du zuerst die letzte Rechnung um." : "Rückwärts kehrst du die Rechnungen von hinten nach vorn um.", code: "rueck.reihenfolge", tag: "falsche Reihenfolge" };
      continue;
    }
    // Rechenfehler: die Rechnung nennen, nie das Ergebnis
    const sign = arrowWrong ? (arrowIn?.text ?? null) : chainOpText(inv, amount);
    if (sign) verdicts[vi] = { status: "error", message: `Rechne noch einmal: ${chainNum(prev)} ${sign} = …`, code: "rueck.rechnung", tag: "Rechenfehler" };
  }
  // Fehler mit verschiedenem Text sind keine „gleichen Fehler“ (die App fasst Felder mit gleichem Code zu einer Karte zusammen)
  const seen = new Map<string, string>();
  for (let j = n - 1; j >= 0; j--) {
    const vi = indexOf.get(node.fields[j]);
    const verdict = vi === undefined ? undefined : verdicts[vi];
    if (!verdict || verdict.status !== "error" || !verdict.code?.startsWith("rueck.") || !verdict.message) continue;
    const first = seen.get(verdict.code);
    if (first === undefined) seen.set(verdict.code, verdict.message);
    else if (first !== verdict.message) verdicts[vi!] = { ...verdict, code: `${verdict.code}-${j + 1}` };
  }
}
