// Schriftliches Multiplizieren: einstellig und mit Teilprodukten – Schema, Fehler, Lösungsweg (aus util-k2b.ts aufgeteilt).

import type { Content, Mistake, NumberGap, WorkedLine } from "../types";
import { keyLike } from "@schule/luecken/src/content/helpers";
import { fmt } from "./util-k1a";
import { mistake } from "./util-k2a";
import { at, atCol, cap, type Cell, type ColRow, column, dAt, dgap, digitGapsWithWrong, digitsOf, keyView, lenOf, mod10, mw, numberCells, packLines, PLACE, place, shown, TIMES, uniqueMistakes, wl } from "./util-k2b-base";
import { addDigitMistakesW, addInfo, carryCount, noteGap, reserveGap } from "./util-k2b-add";
import { useMethod } from "@schule/luecken/src/content/methods";
import { latticeBuild, latticeIntroFrom, latticeSchema, latticeWorked } from "./util-k2b-lattice";

export interface MulOneInfo {
  product: number;
  carryIn: number[];
  /** Teilprodukt Ziffer · Faktor + Übertrag je Stelle */
  part: number[];
}

/** a · b mit einstelligem b */
export function mulOneInfo(a: number, b: number): MulOneInfo {
  const product = a * b;
  const carryIn = [0];
  const part: number[] = [];
  for (let i = 0; i < lenOf(product); i++) {
    const p = (i < lenOf(a) ? dAt(a, i) * b : 0) + carryIn[i];
    part.push(p);
    carryIn.push(Math.floor(p / 10));
  }
  return { product, carryIn, part };
}

export function mulOneMistakes(info: MulOneInfo, i: number, d: number): Mistake[] {
  const out: Mistake[] = [];
  const c = info.carryIn[i] ?? 0;
  if (c > 0) out.push(mistake(mod10(d - c), `Hast du den Übertrag ${c} aus der Stelle davor vergessen?`, undefined, "sm.uebertrag-vergessen"));
  if ((info.part[i] ?? 0) >= 10) out.push(mistake(info.part[i], "In jedes Kästchen kommt nur eine Ziffer. Schreib die Einer hin und merke dir die Zehner als Übertrag.", undefined, "sw.zwei-ziffern"));
  return out;
}

/** Faktorzeile „a · b“ als Zellen */
export const factorRow = (a: number, b: number): Cell[] => [...shown(a), TIMES, ...shown(b)];

export interface MulSchemaOpts {
  /** Teilprodukte: Lücken, gezeigt, weggelassen (nur Ergebnis) oder eigene Zeilen (Fehler-Aufgaben) */
  parts: "gap" | "show" | "none" | { rows: { value: number; end: number }[] };
  result: "gap" | "show" | { wrong: number };
  /** Übertragszeile (Merkzahlen) bei einstelligem Faktor */
  carry?: "gap" | "show" | "none";
  /** eigene Faktorzeile (Rätsel mit Lücken) */
  head?: Cell[];
  /** eigene Ergebniszellen (Rätsel mit Lücken) */
  resultCells?: Cell[];
  /** eigene Teilproduktzellen (Rätsel mit Lücken) */
  partCells?: Cell[][];
  /** Fehlerhinweise mit ausführlicher Erklärung („Warum?“) */
  why?: boolean;
  /** ganze falsche Ergebnisse, deren Ziffern als Fehlerhinweise an die Ergebnisziffern kommen */
  wrongs?: Mistake[];
}

/** Teilprodukte a · (Ziffer von b), von links nach rechts; Zeilen für Ziffer 0 entfallen. */
export function partialProducts(a: number, b: number): { value: number; end: number; digit: number }[] {
  const bd = digitsOf(b);
  const la = lenOf(a);
  return bd
    .map((digit, q) => ({ value: a * digit, end: la + 1 + q, digit }))
    .filter((p) => p.digit !== 0);
}

/** Schriftliche Multiplikation wie im Buch: „a · b“, Teilprodukte stellengerecht, Summe. */
export function mulSchema(a: number, b: number, opts: MulSchemaOpts): Content {
  const head = opts.head ?? factorRow(a, b);
  const w = head.length;
  const product = a * b;
  const rows: ColRow[] = [{ cells: head }];
  const rules = [0];
  if (lenOf(b) === 1) {
    const info = mulOneInfo(a, b);
    if (opts.carry === "gap" || opts.carry === "show") {
      const cells: Cell[] = Array.from({ length: w }, () => null);
      for (let i = 1; i < lenOf(product); i++) if (info.carryIn[i] > 0) cells[w - 1 - i] = opts.carry === "gap" ? dgap(info.carryIn[i]) : String(info.carryIn[i]);
      rows.push({ cells, carry: true });
      rules[0] = 1;
    }
    const resultCells = opts.resultCells
      ?? (opts.result === "gap"
        ? (opts.why ? digitGapsWithWrong(product, opts.wrongs ?? [], (i, d) => mulOneMistakesW(a, b, info, i, d)) : numberCells(product, "gap", (i, d) => mulOneMistakes(info, i, d)))
        : shown(opts.result === "show" ? product : opts.result.wrong));
    rows.push({ cells: place(w, w - 1, resultCells) });
    return column(rows, rules);
  }
  if (opts.parts !== "none") {
    const list = typeof opts.parts === "object" ? opts.parts.rows : partialProducts(a, b);
    list.forEach((p, k) => {
      const cells = opts.partCells?.[k] ?? (opts.parts === "gap" ? numberCells(p.value, "gap", (i, d) => (opts.why ? partMistakesW(a, p.value, i, d) : partMistakes(a, p.value, i, d))) : shown(p.value));
      rows.push({ op: k === 0 ? undefined : "+", cells: place(w, p.end, cells) });
    });
    rules.push(rows.length - 1);
  }
  const resultCells = opts.resultCells ?? (opts.result === "gap"
    ? (opts.why ? mulResultGapsW(a, b, opts.parts === "none", opts.wrongs ?? []) : numberCells(product, "gap"))
    : shown(opts.result === "show" ? product : opts.result.wrong));
  rows.push({ cells: place(w, w - 1, resultCells) });
  return column(rows, rules);
}

export function partMistakesW(a: number, value: number, i: number, d: number): Mistake[] {
  const digit = value / a;
  if (!Number.isInteger(digit) || digit > 9) return [];
  return mulOneMistakesW(a, digit, mulOneInfo(a, digit), i, d);
}

/** Ergebnisziffern einer Multiplikation mit Teilprodukten: Fehler beim Addieren der Teilprodukte, ohne Teilprodukte auch Stellenversatz */
export function mulResultGapsW(a: number, b: number, partsHidden: boolean, given: Mistake[]): Cell[] {
  const bd = digitsOf(b);
  const shifted = bd.map((digit, q) => a * digit * 10 ** (bd.length - 1 - q)).filter((v) => v > 0);
  const info = addInfo(shifted);
  const wrongs: Mistake[] = [...given];
  if (partsHidden) {
    const flat = bd.reduce((s, digit) => s + a * digit, 0);
    wrongs.push(mw(flat, "Hast du die Teilprodukte richtig eingerückt?",
      `Jedes Teilprodukt muss unter der Ziffer von ${fmt(b)} enden, mit der du gerade malnimmst. Stehen alle Teilprodukte rechtsbündig untereinander, rechnest du so, als wären alle Ziffern von ${fmt(b)} Einer – das Ergebnis wird viel zu klein.`, "sw.eingerueckt"));
    const zeros = bd.filter((x) => x === 0).length;
    if (zeros) {
      const noZero = bd.filter((x) => x !== 0);
      const squeezed = noZero.reduce((s, digit, q) => s + a * digit * 10 ** (noZero.length - 1 - q), 0);
      wrongs.push(mw(squeezed, "Hast du nach der 0 richtig eingerückt?",
        `Die Zeile für die 0 in ${fmt(b)} darfst du weglassen. Das Teilprodukt links davon muss aber trotzdem unter seiner eigenen Ziffer enden – also eine Stelle weiter links, als es ohne die 0 stünde.`, "sw.eingerueckt-null"));
    }
  }
  const rows = bd.map((digit, q) => ({ value: a * digit, shift: bd.length - 1 - q })).filter((r) => r.value > 0);
  const digitsAt = (i: number) => rows.filter((r) => i >= r.shift && i - r.shift < lenOf(r.value)).map((r) => dAt(r.value, i - r.shift));
  if (partsHidden) {
    // Teilprodukte stehen nur im Heft: keine Ziffern nennen, die das Kind hier nicht sieht
    return digitGapsWithWrong(a * b, wrongs, (i, d) => {
      const c = info.carryIn[i] ?? 0;
      const sum = info.colSum[i] ?? 0;
      const out: Mistake[] = [];
      if (c > 0) out.push(mw(mod10(d - c), at(i, "Hast du beim Addieren der Teilprodukte den Übertrag vergessen?"),
        "Die Teilprodukte addierst du am Ende schriftlich – Spalte für Spalte von rechts, mit allen Überträgen.", "sw.teilprodukt-uebertrag"));
      if (sum >= 10) out.push(mw(sum, at(i, "In jedes Kästchen kommt nur eine Ziffer."),
        "Ist die Summe einer Spalte zweistellig, schreibst du nur ihre Einerziffer hin. Die Zehnerziffer kommt als Übertrag in die nächste Spalte.", "sw.zwei-ziffern"));
      return uniqueMistakes(out, d);
    });
  }
  return digitGapsWithWrong(a * b, wrongs, (i, d) => (shifted.length > 1 ? addDigitMistakesW(shifted, info, i, d, digitsAt) : []));
}

function partMistakes(a: number, value: number, i: number, d: number): Mistake[] {
  const digit = value / a;
  if (!Number.isInteger(digit) || digit > 9) return [];
  const info = mulOneInfo(a, digit);
  return mulOneMistakes(info, i, d);
}

// ---------------------------------------------------------------------------
// Division (Schreibweise wie im Buch)

export function mulOneMistakesW(a: number, b: number, info: MulOneInfo, i: number, d: number, names = true): Mistake[] {
  const c = info.carryIn[i] ?? 0;
  const msg = (t: string) => (names ? at(i, t) : t);
  if (i >= lenOf(a)) {
    if (!c) return [];
    const out: Mistake[] = [mw(0, msg("Vergiss den letzten Übertrag nicht."),
      "Nach der letzten Ziffer bleibt noch ein gemerkter Übertrag übrig. Er wird vorne als eigene Ziffer hingeschrieben.", "sw.mult-letzter-uebertrag")];
    const older = info.carryIn[i - 1] ?? 0;
    if (older > 0 && older !== c) out.push(mw(older, msg("Du hast einen alten Übertrag hingeschrieben."),
      "Vorne steht der Übertrag, der beim Malnehmen der letzten Ziffer entsteht – nicht der von der Stelle davor.", "sw.mult-uebertrag-alt"));
    return atCol(uniqueMistakes(out, d), i);
  }
  const ai = dAt(a, i);
  const part = info.part[i] ?? 0;
  const where = names ? `bei den ${PLACE[i]?.endsWith("n") ? PLACE[i] : `${PLACE[i]}n`}` : "an dieser Stelle";
  const out: Mistake[] = [];
  if (c > 0) {
    out.push(mw(mod10(d - c), msg("Hast du den Übertrag vergessen?"),
      `${cap(where)} rechnest du zuerst ${b} · ${ai}. Danach zählst du den Übertrag dazu, den du dir bei der Stelle davor gemerkt hast.`, "sm.uebertrag-vergessen"));
    out.push(mw(mod10((ai + c) * b), msg("Erst malnehmen, dann den Übertrag dazuzählen."),
      `Du hast den Übertrag zuerst zur Ziffer ${ai} gezählt und dann mit ${b} malgenommen. Richtig ist die Reihenfolge: zuerst ${b} · ${ai}, danach den Übertrag addieren.`, "sw.mult-uebertrag-erst"));
  }
  const older = i >= 1 ? info.carryIn[i - 1] ?? 0 : 0;
  if (older > 0 && older !== c) {
    out.push(mw(mod10(ai * b + older), msg(c === 0 ? "Diesen Übertrag hast du schon verbraucht." : "Du hast einen alten Übertrag genommen."),
      c === 0
        ? `Der Übertrag von der Stelle davor ist schon eingerechnet. ${cap(where)} kommt nur dann etwas dazu, wenn beim letzten Malnehmen ein neuer Übertrag entstanden ist.`
        : `${cap(where)} zählst du den Übertrag dazu, der beim letzten Malnehmen entstanden ist – nicht den von davor.`, "sw.mult-uebertrag-alt"));
  }
  if (part >= 10) {
    const last = i === lenOf(a) - 1;
    out.push(mw(part, msg("In jedes Kästchen kommt nur eine Ziffer."),
      last ? `${cap(where)} ist das Ergebnis zweistellig. Weil es die letzte Stelle ist, schreibst du beide Ziffern hin: die Einerziffer in dieses Kästchen, die Zehnerziffer in das Kästchen links davor.`
        : `${cap(where)} ist das Ergebnis zweistellig. Unten schreibst du nur die Einerziffer hin. Die Zehnerziffer merkst du dir als Übertrag und zählst sie bei der nächsten Stelle links dazu.`, "sw.zwei-ziffern"));
    const tens = Math.floor(part / 10);
    if (tens !== d) out.push(mw(tens, msg("Du hast die Zehnerziffer hingeschrieben."),
      last ? `${cap(where)} ist das Ergebnis zweistellig. In dieses Kästchen gehört die Einerziffer, die Zehnerziffer kommt davor.`
        : `${cap(where)} ist das Ergebnis zweistellig. Die Zehnerziffer ist der Übertrag für die nächste Stelle – unten hin gehört die Einerziffer.`, "sw.zehnerziffer"));
  }
  if (ai === 0 && b >= 2) {
    out.push(mw(mod10(b + c), msg("Mal 0 ergibt 0."), `${b} · 0 ist 0 und nicht ${b}. Wer eine Zahl 0-mal nimmt, hat gar nichts.${c ? " Danach kommt der Übertrag dazu." : ""}`, "sw.mult-null"));
  }
  if (ai === 1 && b >= 2) {
    out.push(mw(mod10(1 + c), msg("Mal 1 ergibt die Zahl selbst."), `${b} · 1 ist nicht 1. Wer eine Zahl einmal nimmt, hat genau diese Zahl.${c ? " Danach kommt der Übertrag dazu." : ""}`, "sw.mult-eins"));
  }
  if (ai >= 2 && b >= 2 && ai * b >= 12) {
    out.push(mw(mod10(part + b), msg("Prüfe das Einmaleins."),
      `Vermutlich hat sich beim Einmaleins ein Fehler eingeschlichen. Rechne ${b} · ${ai} noch einmal in Ruhe – zum Beispiel über eine Nachbaraufgabe, die du sicher weißt.`, "mul.einmaleins"));
  }
  return atCol(uniqueMistakes(out, d), i);
}

// ---------------------------------------------------------------------------
// Division: Fehler an der Ziffer k des Quotienten

/** Multiplikation mit einstelligem Faktor, Stelle für Stelle (kompakt) */
export function mulOneWorked(a: number, b: number, opts: { intro?: string | null; result?: string } = {}): WorkedLine[] {
  const info = mulOneInfo(a, b);
  const cols: string[] = [];
  const la = lenOf(a);
  for (let i = 0; i < la; i++) {
    const ai = dAt(a, i);
    const c = info.carryIn[i];
    const p = info.part[i];
    const calc = `${b} · ${ai} = ${ai * b}${c ? `, + Übertrag ${c} = ${p}` : ""}`;
    const last = i === la - 1;
    cols.push(`**${PLACE[i]}:** ${calc} → ${last ? `${p}${p >= 10 ? " (letzte Stelle: beide Ziffern hinschreiben)" : ""}` : p >= 10 ? `${p % 10}, merke ${Math.floor(p / 10)}` : p}.`);
  }
  const lines: WorkedLine[] = [];
  if (opts.intro !== null) lines.push(wl(opts.intro ?? `Du nimmst jede Ziffer von ${fmt(a)} mit ${b} mal – von rechts nach links. Ist ein Ergebnis zweistellig, schreibst du die Einerziffer hin und merkst dir die Zehner als Übertrag für die nächste Stelle.`));
  lines.push(...packLines(cols, 4).map((t) => wl(t)));
  lines.push(wl(opts.result ?? `Ergebnis: **${fmt(a * b)}**`, mulSchema(a, b, { parts: "none", result: "show", carry: carryCount(info) ? "show" : "none" })));
  return lines;
}

/** Multiplikation mit Teilprodukten (mehrstelliger zweiter Faktor) */
export function mulPartsWorked(a: number, b: number, opts: { intro?: string | null; result?: string } = {}): WorkedLine[] {
  const bd = digitsOf(b);
  const lines: WorkedLine[] = [];
  if (opts.intro !== null) lines.push(wl(opts.intro ?? `Du nimmst ${fmt(a)} nacheinander mit jeder Ziffer von ${fmt(b)} mal – von links nach rechts. Jedes Teilprodukt endet genau unter der Ziffer, mit der du gerade malnimmst.`));
  const parts: string[] = [];
  bd.forEach((digit, q) => {
    const pl = bd.length - 1 - q;
    if (digit === 0) parts.push(pl === 0
      ? `Die Einerziffer ist 0: ${fmt(a)} · 0 = 0. Diese Zeile kannst du weglassen. Weil das Teilprodukt darüber unter der Zehnerziffer endet, steht im Ergebnis ganz rechts eine 0.`
      : `Die ${PLACE[pl]}ziffer ist 0: ${fmt(a)} · 0 = 0. Diese Zeile kannst du weglassen – das nächste Teilprodukt rückt trotzdem eine Stelle weiter nach rechts.`);
    else parts.push(`${fmt(a)} · ${digit} = ${fmt(a * digit)}. Dieses Teilprodukt endet unter der ${digit} (${PLACE[pl]}).`);
  });
  lines.push(...packLines(parts, 4).map((t) => wl(t)));
  const shifted = bd.map((digit, q) => a * digit * 10 ** (bd.length - 1 - q)).filter((v) => v > 0);
  lines.push(wl(shifted.length === 1
    ? (opts.result ?? `Ergebnis: **${fmt(a * b)}**`)
    : `Addiere die Teilprodukte stellengerecht. Mit ihrem Stellenwert gelesen: ${shifted.map(fmt).join(" + ")} = ${opts.result ? `${fmt(a * b)}. ${opts.result}` : `**${fmt(a * b)}**`}`,
    mulSchema(a, b, { parts: "show", result: "show" })));
  return lines;
}

// ---------------------------------------------------------------------------
// Verfahrenswahl (mul=standard | gitter): dieselben Aufrufe, Gittermethode für Kinder mit Wahl „gitter“.
// mulSchema/mulOneWorked/mulPartsWorked selbst bleiben das Standardverfahren (Aufrufer, die das Rechengitter
// weiterverarbeiten, z. B. f6-k4b-dezimal-mult.ts, brauchen "column"). Die V-Fassungen fragen useMethod("mul") ab.

/** Gittermethode aus den Optionen des Standardschemas: Teilprodukte → Kästchen, Ergebnis → Ziffern am Rand */
export function latticeFromMulOpts(a: number, b: number, opts: MulSchemaOpts): Content {
  const resultGap = opts.result === "gap";
  // einstellig: Die Kästchen sind die Rechnung selbst (Lücken, wenn das Ergebnis gesucht ist).
  // mehrstellig ohne Teilprodukte („im Heft“): Kästchen als Notizfelder, geprüft wird der Rand.
  const cells = opts.parts === "gap" ? "gap"
    : opts.parts === "none" ? (resultGap ? (lenOf(b) === 1 ? "gap" : "note") : "show")
      : "show";
  const carry = opts.carry === "show" ? "show" : opts.carry === "gap" ? "gap" : undefined;
  return latticeSchema(a, b, { cells, result: opts.result, ...(carry ? { carry } : {}), ...(opts.wrongs ? { wrongs: opts.wrongs } : {}) });
}

/**
 * Schriftliche Multiplikation im gewählten Verfahren. Eigene Zellen (head, resultCells, partCells) oder eigene
 * Teilproduktzeilen gibt es nur im Standardverfahren – dann bleibt es beim Rechengitter (ohne Abfrage).
 */
export function mulSchemaV(a: number, b: number, opts: MulSchemaOpts): Content {
  if (opts.head || opts.resultCells || opts.partCells || typeof opts.parts === "object") return mulSchema(a, b, opts);
  return useMethod("mul") === "gitter" ? latticeFromMulOpts(a, b, opts) : mulSchema(a, b, opts);
}

/** Lösungsweg mit einstelligem Faktor im gewählten Verfahren (Gitter: eigene Einleitung → erster Satz + Gitter-Satz) */
export function mulOneWorkedV(a: number, b: number, opts: { intro?: string | null; result?: string; latticeIntro?: string | null } = {}): WorkedLine[] {
  if (useMethod("mul") !== "gitter") return mulOneWorked(a, b, opts);
  return latticeWorked(a, b, { intro: opts.latticeIntro !== undefined ? opts.latticeIntro : latticeIntroFrom(opts.intro, a, b), ...(opts.result ? { result: opts.result } : {}) });
}

/** Lösungsweg mit Teilprodukten im gewählten Verfahren */
export function mulPartsWorkedV(a: number, b: number, opts: { intro?: string | null; result?: string; latticeIntro?: string | null } = {}): WorkedLine[] {
  if (useMethod("mul") !== "gitter") return mulPartsWorked(a, b, opts);
  return latticeWorked(a, b, { intro: opts.latticeIntro !== undefined ? opts.latticeIntro : latticeIntroFrom(opts.intro, a, b), ...(opts.result ? { result: opts.result } : {}) });
}

// ---------------------------------------------------------------------------
// Aufbau-Gitter der Multiplikation (PLAN-SCHRIFTLICH-DYNAMISCH P4): Die Aufgabe steht da, das Kind notiert wie im Heft. Pflicht ist nur
// das Ergebnis; Merkzahlen, Teilprodukte (ab Stufe 2) und Überträge beim Addieren sind Notizen mit Musterwert und nie ein Fehler.
// - einstelliger Faktor: Kopfzeile „a · b“, Merkzahl-Notizen über dem Strich (in jeder Spalte der Ergebniszeile außer der letzten),
//   Ergebnis mit Reservestelle links.
// - mehrstelliger Faktor: je Ziffer q von b eine Merkzahl-Zeile und eine Teilprodukt-Zeile (Zeilen mit step = q, erscheinen durch die
//   Eingabe; das Teilprodukt endet unter der Ziffer q von b – die Einrückung ist also vorgegeben und wird nicht geprüft), dann
//   Übertrags-Notizen für das Addieren der Teilprodukte, Strich, Ergebnis. Zeilen für eine 0 sind leer (ohne Musterwert).
// - Stufe 1 (guided): Teilprodukte sind geprüfte Felder (Reservestelle links), ab Stufe 2 nur Notizen.
// Folgefehler: columnfollow.ts (follow "mul"). Der Fingerabdruck bleibt der der alten Darstellung `legacy` (keyLike).

export interface MulBuildOpts {
  /** Stufe 1 (geführt): Teilprodukte und (beim Gitter) Kästchen sind geprüfte Felder, sonst Notizen */
  guided: boolean;
}

const LEADING_ZERO = "Vor die erste Ziffer schreibt man keine 0 – lass das Feld leer.";
/** Reservestelle (bleibt leer; verrät nicht, wie viele Ziffern das Ergebnis hat) */
const reserveCell = (): NumberGap => ({ ...reserveGap(), blankMessage: LEADING_ZERO });
/** Notizfeld für eine Ziffer eines Teilprodukts (nie geprüft), mit Musterwert (auch 0 ist einer) */
const partNote = (sample?: number): NumberGap => ({ gap: "number", answer: 0, width: 1, free: true, ...(sample !== undefined ? { sample } : {}) });

/** Standardverfahren zum Selbermachen (siehe oben) */
export function mulBuildStd(a: number, b: number, opts: MulBuildOpts, legacy: MulSchemaOpts): Content {
  const la = lenOf(a);
  const bd = digitsOf(b);
  const lb = bd.length;
  const w = la + 1 + lb;
  const product = a * b;
  const blankRow = (): Cell[] => Array.from({ length: w }, () => null);
  const head = factorRow(a, b);
  const rows: ColRow[] = [{ cells: head }];
  const rules: number[] = [];
  const entry: [number, number][] = [];
  const resultRow = (cells: Cell[], digits: number): Cell[] => place(w, w - 1, [...Array.from({ length: digits - cells.length }, reserveCell), ...cells]);
  if (lb === 1) {
    const info = mulOneInfo(a, b);
    const carry = blankRow();
    for (let i = 1; i <= la; i++) carry[w - 1 - i] = noteGap(info.carryIn[i] ?? 0);
    rows.push({ cells: carry, carry: true, note: "carry" });
    rows.push({ cells: resultRow(digitGapsWithWrong(product, [], (i, d) => mulOneMistakesW(a, b, info, i, d)) as Cell[], la + 1) });
    rules.push(1);
    for (let i = 0; i <= la; i++) {
      entry.push([2, w - 1 - i]);
      if (i < la) entry.push([1, w - 2 - i]);
    }
  } else {
    const shifted = bd.map((digit, q) => a * digit * 10 ** (lb - 1 - q)).filter((v) => v > 0);
    const sumInfo = addInfo(shifted);
    rules.push(0);
    const partRows: { merk: number; part: number; end: number }[] = [];
    bd.forEach((digit, q) => {
      const end = la + 1 + q;
      const value = a * digit;
      const info = digit > 0 ? mulOneInfo(a, digit) : null;
      const merk = blankRow();
      for (let i = 1; i <= la; i++) merk[end - i] = noteGap(info?.carryIn[i] ?? 0);
      rows.push({ cells: merk, carry: true, note: "merk", step: q });
      let cells: Cell[];
      if (opts.guided && digit > 0) {
        const gaps = numberCells(value, "gap", (i, d) => partMistakesW(a, value, i, d));
        cells = [...Array.from({ length: la + 1 - gaps.length }, reserveCell), ...gaps];
      } else {
        const digits = digit > 0 ? digitsOf(value) : [];
        cells = [...Array.from({ length: la + 1 - digits.length }, () => partNote()), ...digits.map((d) => partNote(d))];
      }
      rows.push({ ...(q > 0 ? { op: "+" } : {}), cells: place(w, end, cells), note: "teil", step: q });
      partRows.push({ merk: rows.length - 2, part: rows.length - 1, end });
    });
    const carry = blankRow();
    const digits = la + lb;
    for (let i = 1; i < digits; i++) carry[w - 1 - i] = noteGap(sumInfo.carryIn[i] ?? 0);
    rows.push({ cells: carry, carry: true, note: "carry" });
    const carryAt = rows.length - 1;
    rows.push({ cells: resultRow(mulResultGapsW(a, b, !opts.guided, []), digits) });
    const resultAt = rows.length - 1;
    rules.push(carryAt);
    for (const row of partRows) for (let i = 0; i <= la; i++) {
      entry.push([row.part, row.end - i]);
      if (i < la) entry.push([row.merk, row.end - i - 1]);
    }
    for (let i = 0; i < digits; i++) {
      entry.push([resultAt, w - 1 - i]);
      if (i < digits - 1) entry.push([carryAt, w - 2 - i]);
    }
  }
  const node: Content = { t: "column", rows, rules, entry, build: true, follow: "mul" };
  return keyLike(node, keyView(mulSchema(a, b, legacy)));
}

/**
 * Multiplikation zum Selbermachen im gewählten Verfahren (mul): Standardverfahren oder Gittermethode (auch bei einstelligem Faktor).
 * legacy = Optionen der bisherigen Darstellung (nur für den Fingerabdruck).
 */
export function mulBuildV(a: number, b: number, opts: MulBuildOpts, legacy: MulSchemaOpts): Content {
  return useMethod("mul") === "gitter" ? latticeBuild(a, b, opts, keyView(latticeFromMulOpts(a, b, legacy))) : mulBuildStd(a, b, opts, legacy);
}
