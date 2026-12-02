// Schriftliches Subtrahieren: Spalteninfo, Schema, Fehler an Ergebnisziffern, Lösungsweg (aus util-k2b.ts aufgeteilt).
// Verfahrenswahl (sub, methods.ts): „ee“ = Ergänzen mit Erweitern (Schlüssel-Fassung, Code unverändert), „ae“ = Abziehen
// mit Entbündeln (Abschnitt „Entbündeln“ unten). Beide liefern dieselben Ergebnisziffern und – bei einem Subtrahenden –
// dieselben Fehlerwerte (vergessener Übertrag ↔ Nachbarziffer nicht verringert), nur Texte und Notation unterscheiden sich.
// Mehrere Subtrahenden beim Entbündeln: erst addieren, dann die Summe entbündeln (Blöcke in k2b-schriftlich-sub.ts).

import type { Content, Mistake, NumberGap, WorkedLine } from "../types";
import { fmt } from "./util-k1a";
import { mistake } from "./util-k2a";
import { useMethod } from "@schule/luecken/src/content/methods";
import type { Kind } from "./k2-kinds";
import { AE_KIND } from "./kinds-sub-ae";
import { at, atCol, type Cell, colName, type ColRow, column, dAt, dgap, digitGapsWithWrong, keyView, lenOf, MINUS, mod10, mw, numberCells, packLines, PLACE, place, type SchemaOpts, shown, sumOf, uniqueMistakes, wl } from "./util-k2b-base";
import { carryCount, noteGap, reserveGap } from "./util-k2b-add";
import { keyLike } from "@schule/luecken/src/content/helpers";

export interface SubInfo {
  diff: number;
  carryIn: number[];
  /** Summe der Subtrahenden-Ziffern + Übertrag je Stelle */
  need: number[];
}

export function subInfo(minuend: number, subs: readonly number[]): SubInfo {
  const diff = minuend - sumOf(subs);
  if (diff < 0) throw new Error("negative Differenz");
  const n = lenOf(minuend);
  const carryIn = [0];
  const need: number[] = [];
  for (let i = 0; i < n; i++) {
    const s = sumOf(subs.map((x) => dAt(x, i))) + carryIn[i];
    need.push(s);
    const r = mod10(dAt(minuend, i) - s);
    carryIn.push((s + r - dAt(minuend, i)) / 10);
  }
  return { diff, carryIn, need };
}

export function subDigitMistakes(minuend: number, subs: readonly number[], info: SubInfo, i: number, d: number): Mistake[] {
  if (subs.length === 1 && useMethod("sub") === "ae") return aeDigitMistakes(minuend, subs[0], info, i, d);
  const out: Mistake[] = [];
  const c = info.carryIn[i] ?? 0;
  if (c > 0) out.push(mistake(mod10(d + c), `Hast du den Übertrag ${c} vergessen? Er kommt in dieser Spalte zu den unteren Ziffern dazu.`, undefined, "ss.uebertrag-vergessen"));
  if (subs.length === 1) {
    const m = dAt(minuend, i);
    const s = dAt(subs[0], i);
    if (s > m) out.push(mistake(s - m, `Du hast ${m} von ${s} abgezogen. Ergänze stattdessen: Von ${s + c} bis ${m + 10} sind es …`, undefined, "sw.kleinere-groessere"));
  }
  return out;
}

/** Schriftliche Subtraktion: Minuend, Subtrahenden (mit −), Übertragszeile, Strich, Differenz. */
export function subSchema(minuend: number, subs: readonly number[], opts: SchemaOpts): Content {
  const info = subInfo(minuend, subs);
  // Entbündeln: nur bei einem Subtrahenden und nur, wenn die Notation sichtbar ist (ohne Notizzeilen sehen beide gleich aus)
  if (subs.length === 1 && opts.carry !== "none" && carryCount(info) > 0 && useMethod("sub") === "ae") {
    return aeSchema(minuend, subs[0], { ...opts, notes: opts.shownCarries ? notesFromCarries(minuend, opts.shownCarries) : undefined });
  }
  const w = lenOf(minuend);
  const rows: ColRow[] = [
    { cells: place(w, w - 1, opts.rowCells?.[0] ?? shown(minuend)) },
    ...subs.map((s, k): ColRow => ({ op: MINUS, cells: place(w, w - 1, opts.rowCells?.[k + 1] ?? shown(s)) })),
  ];
  if (opts.carry !== "none") {
    const carries = opts.shownCarries ?? info.carryIn;
    const cells: Cell[] = Array.from({ length: w }, () => null);
    for (let i = 1; i < w; i++) {
      const c = carries[i] ?? 0;
      if (c > 0) cells[w - 1 - i] = opts.carry === "gap" ? dgap(c) : String(c);
    }
    rows.push({ cells, carry: true });
  }
  const rule = rows.length - 1;
  let resultCells: Cell[];
  if (opts.result === "gap") resultCells = opts.why ? digitGapsWithWrong(info.diff, opts.wrongs ?? [], (i, d) => subDigitMistakesW(minuend, subs, info, i, d)) : numberCells(info.diff, "gap", (i, d) => subDigitMistakes(minuend, subs, info, i, d));
  else if (opts.result === "show") resultCells = opts.rowCells?.[subs.length + 1] ?? shown(info.diff);
  else resultCells = shown(opts.result.wrong);
  rows.push({ cells: place(w, w - 1, resultCells) });
  return column(rows, [rule]);
}

// ---------------------------------------------------------------------------
// Multiplikation

export function subDigitMistakesW(minuend: number, subs: readonly number[], info: SubInfo, i: number, d: number, names = true): Mistake[] {
  if (subs.length === 1 && useMethod("sub") === "ae") return aeDigitMistakesW(minuend, subs[0], info, i, d, { names });
  const c = info.carryIn[i] ?? 0;
  const top = dAt(minuend, i);
  const lows = subs.filter((x) => lenOf(x) > i).map((x) => dAt(x, i));
  const need = info.need[i] ?? 0;
  const col = names ? `der ${colName(i)}` : "dieser Spalte";
  const prev = names && i > 0 ? `der ${colName(i - 1)}` : "der Spalte rechts daneben";
  const msg = (t: string) => (names ? at(i, t) : t);
  const target = need + d;
  const out: Mistake[] = [];
  const FLIP_WHY = `Unten steht die größere Zahl – man darf dann nicht einfach umgekehrt rechnen. Beim Ergänzen gehst du immer von unten nach oben: Weil es bis ${top} nicht reicht, ergänzt du bis zur nächsten Zahl über 10, die auf ${top} endet. Dann kommt 1 als Übertrag in die nächste Spalte.`;
  if (c > 0) {
    out.push(mw(mod10(d + c), msg("Hast du den Übertrag vergessen?"),
      `In ${prev} musstest du über 10 hinaus ergänzen. Deshalb kommt in ${col} ein Übertrag zur unteren Ziffer dazu – erst danach ergänzt du bis zur oberen Ziffer.`, "ss.uebertrag-vergessen"));
  }
  if (c >= 2) {
    out.push(mw(mod10(d + c - 1), msg("Prüfe, wie groß der Übertrag ist."),
      `Der Übertrag ist die Zehnerziffer der Zahl, bis zu der du in ${prev} ergänzt hast. Bei mehreren Subtrahenden kann er größer als 1 sein.`, "ss.uebertrag-groesse"));
  }
  if (subs.length === 1 && lows.length) {
    const s = lows[0];
    if (top === 0 && need > 0) {
      out.push(mw(0, msg("Oben steht eine 0 – du musst trotzdem ergänzen."),
        "Viele denken: „0 minus etwas ist 0.“ Beim Ergänzen fragst du aber: Wie viel fehlt von unten bis zur nächsten Zehnerzahl? Danach kommt 1 als Übertrag in die nächste Spalte.", "sw.null-oben"));
      out.push(mw(s, msg("Die untere Ziffer bleibt nicht einfach stehen."),
        "Oben steht eine 0. Du hast die untere Ziffer einfach abgeschrieben. Ergänze von unten bis zur nächsten Zehnerzahl und schreibe dann 1 als Übertrag in die nächste Spalte.", "sw.untere-ziffer-stehen"));
    }
    if (s > top) out.push(mw(s - top, msg("Du hast die kleinere von der größeren Ziffer abgezogen."), FLIP_WHY, "sw.kleinere-groessere"));
    if (need > top && need - top !== s - top) out.push(mw(need - top, msg("Du hast die kleinere von der größeren Zahl abgezogen."), FLIP_WHY, "sw.kleinere-groessere"));
  }
  if (subs.length > 1 && lows.length > 1) {
    const x = [...lows].reverse().find((v) => v > 0);
    if (x !== undefined) {
      out.push(mw(mod10(d + x), msg("Hast du eine der unteren Ziffern vergessen?"),
        `In ${col} stehen unten mehrere Ziffern. Zuerst addierst du alle unteren Ziffern${c ? " und den Übertrag" : ""}, erst dann ergänzt du bis zur oberen Ziffer.`, "sw.untere-vergessen"));
    }
  }
  if (i > 0 && c === 0 && (lows.length || top > 0)) {
    out.push(mw(mod10(d - 1), msg("Hier gibt es keinen Übertrag."),
      `In ${prev} hat die obere Ziffer gereicht – du musstest nicht über 10 hinaus ergänzen. Deshalb kommt in ${col} kein Übertrag dazu.`, "ss.uebertrag-zu-viel"));
  }
  if (lows.length || c) {
    const used = new Set(out.map((m) => m.value));
    const v = used.has(mod10(d + 1)) ? mod10(d - 1) : mod10(d + 1);
    out.push(mw(v, msg("Rechne die Ergänzung noch einmal nach."),
      target >= 10
        ? `Zähle von der unteren Zahl aus Schritt für Schritt weiter bis zur nächsten Zahl über 10, die auf ${top} endet – erst bis 10, dann weiter. Zähle die Schritte mit.`
        : `Zähle von der unteren Zahl aus Schritt für Schritt bis ${top} weiter und zähle die Schritte mit.`, "sw.ergaenzung"));
  }
  return atCol(uniqueMistakes(out, d), i);
}

// ---------------------------------------------------------------------------
// Multiplikation mit einstelligem Faktor: Fehler an der Ergebnisziffer der Stelle i

/** Schriftliche Subtraktion im Ergänzungsverfahren Spalte für Spalte (kompakt), mit Begründung des Übertrags und fertigem Schema */
export function subWorked(minuend: number, subs: readonly number[], opts: { intro?: string | null; result?: string } = {}): WorkedLine[] {
  if (subs.length === 1 && useMethod("sub") === "ae") return aeWorked(minuend, subs[0], opts);
  const info = subInfo(minuend, subs);
  const cols: string[] = [];
  const n = lenOf(minuend);
  let reason = "";
  for (let i = 0; i < n; i++) {
    const top = dAt(minuend, i);
    const lows = subs.filter((x) => lenOf(x) > i).map((x) => dAt(x, i));
    const c = info.carryIn[i];
    const need = info.need[i];
    const r = mod10(top - need);
    const target = need + r;
    const head = `**${PLACE[i]}:**`;
    if (!lows.length && !c) {
      cols.push(i >= lenOf(info.diff) ? `${head} es bleibt 0 – eine 0 ganz vorne schreibt man nicht hin.` : `${head} unten steht nichts → ${top} bleibt.`);
      continue;
    }
    const terms = [...lows.map(String), ...(c ? [`Übertrag ${c}`] : [])];
    const lower = terms.length > 1 ? `${terms.join(" + ")} = ${need}, ` : "";
    const zero = i >= lenOf(info.diff) && r === 0;
    const carryOut = Math.floor(target / 10);
    cols.push(`${head} ${lower}von ${need} bis ${target} fehlen ${r} → ${zero ? "die 0 vorne schreibt man nicht hin" : r}${carryOut ? `, Übertrag ${carryOut}` : ""}.`);
    if (carryOut && !reason && PLACE[i + 1]) {
      reason = `Warum kommt der Übertrag unten dazu? In der ${colName(i)} hast du oben ${carryOut * 10} ${PLACE[i]} dazugenommen (bis ${target}). Damit der Unterschied gleich bleibt, ${carryOut === 1 ? "kommt" : "kommen"} unten ${carryOut} ${PLACE[i + 1]} dazu – das ist der Übertrag.`;
    }
  }
  const lines: WorkedLine[] = [];
  if (opts.intro !== null) lines.push(wl(opts.intro ?? (subs.length > 1
    ? "Schreibe alle Zahlen stellengerecht untereinander. In jeder Spalte addierst du zuerst die unteren Ziffern und den Übertrag, dann ergänzt du bis zur oberen Ziffer (notfalls bis zur nächsten passenden Zahl über 10)."
    : "Schreibe die Zahlen stellengerecht untereinander und rechne von rechts nach links. In jeder Spalte ergänzt du von der unteren bis zur oberen Ziffer – reicht das nicht, bis zur nächsten Zahl über 10 mit derselben Einerziffer.")));
  lines.push(...packLines(cols, reason ? 3 : 4).map((t) => wl(t)));
  if (reason) lines.push(wl(reason));
  lines.push(wl(opts.result ?? `Ergebnis: **${fmt(info.diff)}**`, subSchema(minuend, subs, { carry: carryCount(info) ? "show" : "none", result: "show" })));
  return lines;
}

// ===========================================================================
// Entbündeln (sub=ae): Abziehen mit Entbündeln, ein Subtrahend.
// Notation (Entscheidung der Lehrkraft): die abgebende Ziffer wird durchgestrichen, die um 1 kleinere Ziffer steht klein
// darüber (Notizzeile „verringert“), die kleine „10“ über der Spalte, die entbündelt hat (Notizzeile „10“, direkt über dem
// Minuenden). Über Nullen nur das Endergebnis: 4005 − 1238 → 4 → 3, jede 0 → 9, „10“ über den Einern.
// Alles folgt aus den Überträgen des Ergänzungsverfahrens: Spalte i gibt ab (dec) ⇔ carryIn[i] > 0,
// Spalte i entbündelt selbst (ten) ⇔ carryIn[i + 1] > 0. Deshalb sind Ergebnisziffern und Fehlerwerte in beiden Verfahren gleich.

/** Notation des Entbündelns je Stelle i (0 = Einer) */
export interface AeNotes {
  /** Stelle i hat 1 nach rechts abgegeben (durchgestrichen, verringerte Ziffer darüber) */
  dec: boolean[];
  /** Stelle i hat entbündelt (10 mehr) */
  ten: boolean[];
}

/** richtige Notation für minuend − s */
export function aeNotes(minuend: number, s: number, info: SubInfo = subInfo(minuend, [s])): AeNotes {
  return notesFromCarries(minuend, info.carryIn);
}

/** Notation aus (ggf. falschen) Überträgen im Sinne des Ergänzungsverfahrens */
export function notesFromCarries(minuend: number, carries: readonly number[]): AeNotes {
  const n = lenOf(minuend);
  return {
    dec: Array.from({ length: n }, (_, i) => (carries[i] ?? 0) > 0),
    ten: Array.from({ length: n }, (_, i) => (carries[i + 1] ?? 0) > 0),
  };
}

/**
 * Notation eines Kindes, das in den Spalten forgot die Nachbarziffer NICHT verringert (die 10 aber genommen) und in den
 * Spalten flip gar nicht entbündelt, sondern die kleinere von der größeren Ziffer abzieht (wie kidSubtract).
 */
export function kidAeNotes(minuend: number, s: number, forgot: readonly number[], flip: readonly number[]): AeNotes {
  const n = lenOf(minuend);
  const raw = [0];
  const dec: boolean[] = [];
  const ten: boolean[] = [];
  for (let i = 0; i < n; i++) {
    const c = forgot.includes(i) ? 0 : raw[i];
    dec.push(c > 0);
    const borrow = !flip.includes(i) && dAt(s, i) + c > dAt(minuend, i) ? 1 : 0;
    ten.push(borrow > 0);
    raw.push(borrow);
  }
  return { dec, ten };
}

/** Werte einer Stelle beim Entbündeln */
interface AeCol {
  /** obere Ziffer im Minuenden */
  t: number;
  /** untere Ziffer (0, wenn unten nichts steht) */
  s: number;
  has: boolean;
  dec: boolean;
  ten: boolean;
  /** über eine 0 entbündelt: aus der 0 wird 9 (keine eigene „10“) */
  nine: boolean;
  /** obere Ziffer nach dem Abgeben (t − 1 bzw. 9 bei der Null) */
  a: number;
  /** Zahl, von der in dieser Spalte abgezogen wird */
  eff: number;
  /** eigenes Entbündeln in dieser Spalte (ten, aber nicht die Null-Kette) */
  own: boolean;
}

function aeCol(minuend: number, s: number, notes: AeNotes, i: number): AeCol {
  const t = dAt(minuend, i);
  const dec = notes.dec[i] ?? false;
  const ten = notes.ten[i] ?? false;
  const nine = dec && ten && t === 0;
  const a = nine ? 9 : dec ? t - 1 : t;
  return { t, s: dAt(s, i), has: lenOf(s) > i, dec, ten, nine, a, eff: nine ? 9 : a + (ten ? 10 : 0), own: ten && !nine };
}

export interface AeSchemaOpts extends SchemaOpts {
  /** gezeigte (ggf. falsche) Notation; Standard: die richtige */
  notes?: AeNotes;
}

/**
 * Schriftliche Subtraktion mit Entbündeln: [Notizzeile verringerte Ziffern] [Notizzeile „10“] Minuend (durchgestrichen) −
 * Subtrahend, Strich, Differenz. Ohne Notation (carry "none") nur Minuend, Subtrahend, Ergebnis.
 * carry "gap": verringerte Ziffern als Lücken (die „10“ und das Durchstreichen stehen da); dazu entry = Eingabereihenfolge
 * je Spalte von rechts: erst die verringerte(n) Ziffer(n) links (über Nullen von links nach rechts), dann die Ergebnisziffer.
 */
export function aeSchema(minuend: number, s: number, opts: AeSchemaOpts): Content {
  const info = subInfo(minuend, [s]);
  const notes = opts.notes ?? aeNotes(minuend, s, info);
  const w = lenOf(minuend);
  const cols = Array.from({ length: w }, (_, i) => aeCol(minuend, s, notes, i));
  const at = (i: number) => w - 1 - i;
  const rows: ColRow[] = [];
  let lessRow = -1;
  const notation = opts.carry !== "none";
  if (notation && cols.some((c) => c.dec)) {
    const cells: Cell[] = Array.from({ length: w }, () => null);
    for (const [i, c] of cols.entries()) if (c.dec) cells[at(i)] = opts.carry === "gap" ? aeLessGap(c) : String(c.a);
    lessRow = rows.length;
    rows.push({ cells, carry: true });
  }
  if (notation && cols.some((c) => c.own)) {
    const cells: Cell[] = Array.from({ length: w }, () => null);
    for (const [i, c] of cols.entries()) if (c.own) cells[at(i)] = "10";
    rows.push({ cells, carry: true });
  }
  const minuendCells = place(w, w - 1, opts.rowCells?.[0] ?? shown(minuend));
  // durchgestrichen werden nur gezeigte Ziffern – eine Lücke im Minuenden (Ziffernlücken) bleibt ohne Strich
  const strike = notation ? cols.flatMap((c, i) => (c.dec && typeof minuendCells[at(i)] === "string" ? [at(i)] : [])) : [];
  rows.push({ cells: minuendCells, ...(strike.length ? { strike } : {}) });
  rows.push({ op: MINUS, cells: place(w, w - 1, opts.rowCells?.[1] ?? shown(s)) });
  const rule = rows.length - 1;
  const shownNotes = !!opts.notes || notation;
  let resultCells: Cell[];
  if (opts.result === "gap") resultCells = opts.why ? digitGapsWithWrong(info.diff, opts.wrongs ?? [], (i, d) => aeDigitMistakesW(minuend, s, info, i, d, { notes: shownNotes })) : numberCells(info.diff, "gap", (i, d) => aeDigitMistakes(minuend, s, info, i, d));
  else if (opts.result === "show") resultCells = opts.rowCells?.[2] ?? shown(info.diff);
  else resultCells = shown(opts.result.wrong);
  const resultRow = rows.length;
  rows.push({ cells: place(w, w - 1, resultCells) });
  const node = column(rows, [rule]) as Extract<Content, { t: "column" }>;
  if (lessRow >= 0 && opts.carry === "gap") node.entry = aeEntry(minuend, cols, lessRow, resultRow, rows[resultRow].cells);
  return node;
}

/** Lücke für eine verringerte Ziffer */
function aeLessGap(c: AeCol): NumberGap {
  const list: Mistake[] = c.t === 0
    ? [mw(0, "Aus der 0 wird beim Entbündeln eine 9.", "Die 0 hat nichts abzugeben. Deshalb entbündelst du bei der nächsten Ziffer links, die keine 0 ist. Die 0 bekommt dabei 10 und gibt sofort 1 nach rechts weiter – übrig bleibt eine 9.", "sw.null-oben")]
    : [mw(c.t, "Diese Ziffer gibt beim Entbündeln etwas ab.", "Rechts daneben wurde entbündelt: Diese Stelle hat einen ihrer Bündel abgegeben. Deshalb streichst du die Ziffer durch und schreibst die kleinere Ziffer darüber.", AE_KIND.verringertFalsch),
      mw(c.t + 1, "Beim Entbündeln wird die Ziffer kleiner, nicht größer.", "Die Stelle gibt ein Bündel nach rechts ab – sie hat danach weniger, nicht mehr.", AE_KIND.verringertFalsch),
      mw(c.t - 2, "Die Ziffer wird nur um 1 kleiner.", "Beim Entbündeln wird genau ein Bündel umgetauscht. Die Ziffer wird deshalb um genau 1 kleiner.", AE_KIND.verringertFalsch)];
  return dgap(c.a, list);
}

/** Eingabereihenfolge (Zeile, Zelle): je Spalte von rechts erst die verringerten Ziffern links (von links nach rechts), dann das Ergebnis */
function aeEntry(minuend: number, cols: readonly AeCol[], lessRow: number, resultRow: number, resultCells: readonly Cell[]): [number, number][] {
  const w = cols.length;
  const at = (i: number) => w - 1 - i;
  const out: [number, number][] = [];
  for (let i = 0; i < w; i++) {
    if (cols[i].own) {
      let j = i + 1;
      while (j < w - 1 && cols[j].t === 0) j++;
      for (let k = j; k > i; k--) if (cols[k].dec) out.push([lessRow, at(k)]);
    }
    if (typeof resultCells[at(i)] === "object" && resultCells[at(i)] !== null) out.push([resultRow, at(i)]);
  }
  void minuend;
  return out;
}

/** Fehler an der Ergebnisziffer (kurz, ohne „Warum?“) */
function aeDigitMistakes(minuend: number, s: number, info: SubInfo, i: number, d: number): Mistake[] {
  const c = aeCol(minuend, s, aeNotes(minuend, s, info), i);
  const out: Mistake[] = [];
  if (c.dec) out.push(mistake(mod10(d + 1), "Hast du daran gedacht, die obere Ziffer zu verringern? Rechts daneben wurde entbündelt.", undefined, "ss.uebertrag-vergessen"));
  if (c.has && c.s > c.t) out.push(mistake(c.s - c.t, `Du hast ${c.t} von ${c.s} abgezogen. Entbündele stattdessen: Nimm links 1 weg – hier hast du dann 10 mehr.`, undefined, "sw.kleinere-groessere"));
  return out;
}

/**
 * Fehler mit „Warum?“ an der Ergebnisziffer der Stelle i (Entbündeln). notes = die Notation steht schon da (Gerüst,
 * Fehler finden): Dann heißt „umgedreht“ „mit der 10 vergessen gerechnet“ (sd.zehn-fehlt).
 */
export function aeDigitMistakesW(minuend: number, s: number, info: SubInfo, i: number, d: number, opts: { names?: boolean; notes?: boolean } = {}): Mistake[] {
  const names = opts.names ?? true;
  const c = aeCol(minuend, s, aeNotes(minuend, s, info), i);
  const col = names ? `der ${colName(i)}` : "dieser Spalte";
  const prev = names && i > 0 ? `der ${colName(i - 1)}` : "der Spalte rechts daneben";
  const msg = (t: string) => (names ? at(i, t) : t);
  const out: Mistake[] = [];
  const FLIP_WHY = "Oben steht die kleinere Ziffer – man darf dann nicht einfach umgekehrt rechnen. Du entbündelst: Links daneben nimmst du 1 weg (durchstreichen, kleinere Ziffer darüber), hier hast du dann 10 mehr. Davon ziehst du die untere Ziffer ab.";
  if (c.nine) {
    out.push(mw(mod10(d + 1), msg("Aus der 0 wird beim Entbündeln eine 9."),
      `In ${prev} wurde entbündelt, aber die 0 hat nichts abzugeben. Deshalb wird weiter links entbündelt: Die 0 bekommt 10 und gibt sofort 1 nach rechts weiter – übrig bleibt eine 9. Mit ihr rechnest du in ${col}.`, "sw.null-oben"));
  } else if (c.dec) {
    out.push(mw(mod10(d + 1), msg("Hast du die obere Ziffer verringert?"),
      `In ${prev} wurde entbündelt: Diese Stelle hat ein Bündel nach rechts abgegeben. Deshalb ist die obere Ziffer in ${col} jetzt kleiner – streiche sie durch und rechne mit der neuen Ziffer.`, "ss.uebertrag-vergessen"));
  }
  if (c.has) {
    if (c.t === 0 && (c.s > 0 || c.dec)) {
      out.push(mw(0, msg("Oben steht eine 0 – du musst trotzdem abziehen."),
        "Viele denken: „0 minus etwas ist 0.“ Aber oben ist zu wenig da. Deshalb wird entbündelt – steht links auch eine 0, gehst du weiter nach links bis zur ersten Ziffer, die keine 0 ist.", "sw.null-oben"));
      if (c.s > 0) out.push(mw(c.s, msg("Die untere Ziffer bleibt nicht einfach stehen."),
        "Oben steht eine 0. Du hast die untere Ziffer einfach abgeschrieben. Auch hier wird abgezogen: Entbündele und ziehe dann die untere Ziffer ab.", "sw.untere-ziffer-stehen"));
    }
    const flipKind: Kind = opts.notes ? AE_KIND.zehnFehlt : "sw.kleinere-groessere";
    const flipMsg = opts.notes ? msg("Rechne mit der entbündelten 10.") : msg("Du hast die kleinere von der größeren Ziffer abgezogen.");
    const flipWhy = opts.notes ? "Über dieser Spalte steht die kleine 10: Hier wurde entbündelt. Oben hast du also 10 mehr – erst davon ziehst du die untere Ziffer ab. Die Ziffern werden nicht vertauscht." : FLIP_WHY;
    if (c.own && c.s > c.t) out.push(mw(c.s - c.t, flipMsg, flipWhy, flipKind));
    if (c.own && c.dec && !c.nine && c.s > c.a) out.push(mw(c.s - c.a, flipMsg, flipWhy, flipKind));
  }
  if (i > 0 && !c.dec && (c.has || c.t > 0)) {
    out.push(mw(mod10(d - 1), msg("Hier wurde nichts abgegeben."),
      `In ${prev} hat die obere Ziffer gereicht – dort musste nicht entbündelt werden. Deshalb bleibt die obere Ziffer in ${col}, wie sie ist.`, "ss.uebertrag-zu-viel"));
  }
  if (c.has || c.dec) {
    const used = new Set(out.map((m) => m.value));
    const v = used.has(mod10(d + 1)) ? mod10(d - 1) : mod10(d + 1);
    out.push(mw(v, msg("Rechne die Spalte noch einmal nach."),
      c.eff >= 10
        ? "Nach dem Entbündeln steht oben eine Zahl über 10. Ziehe davon die untere Ziffer ab – zum Beispiel in zwei Schritten: erst bis zur 10, dann den Rest."
        : "Ziehe die untere Ziffer von der oberen ab. Zur Kontrolle: Ergebnisziffer + untere Ziffer muss wieder die obere Ziffer ergeben.", "sw.ergaenzung"));
  }
  return atCol(uniqueMistakes(out, d), i);
}

/** Kurztext einer Spalte beim Entbündeln: „12 − 8 = 4 (entbündelt)“, „oben jetzt 2: 2 − 1 = 1“ */
export function aeColumnText(minuend: number, s: number, i: number, info: SubInfo = subInfo(minuend, [s])): string {
  const c = aeCol(minuend, s, aeNotes(minuend, s, info), i);
  const r = c.eff - c.s;
  const now = c.nine ? "aus der 0 wurde 9: " : c.dec ? `oben jetzt ${c.a}${c.own ? ", " : ": "}` : "";
  if (c.own) return `${now}entbündelt: ${c.eff} − ${c.s} = ${r}`;
  if (!c.has) return `${now}unten steht nichts, also bleibt ${c.eff}`;
  return `${now}${c.eff} − ${c.s} = ${r}`;
}

/** Ein Satz je Spalte: kurzer Lösungsweg „Einer: 12 − 8 = 4 (entbündelt); Zehner: oben jetzt 2: 2 − 1 = 1 → 14“ */
export function aeExplain(minuend: number, s: number, max = 3): string {
  const info = subInfo(minuend, [s]);
  const cols = Array.from({ length: Math.min(max, lenOf(minuend)) }, (_, i) => `${PLACE[i]}: ${aeColumnText(minuend, s, i, info)}`);
  return `${cols.join("; ")}${lenOf(minuend) > max ? " …" : ""} → ${fmt(info.diff)}`;
}

/** Plural/Dativ eines Stellennamens: „Zehnern“ */
const placeDat = (i: number) => { const p = PLACE[i] ?? `${i + 1}. Stelle`; return p.endsWith("n") ? p : p + "n"; };

/** Schriftliche Subtraktion mit Entbündeln Spalte für Spalte (kompakt), mit Begründung und fertigem Schema */
export function aeWorked(minuend: number, s: number, opts: { intro?: string | null; result?: string } = {}): WorkedLine[] {
  const info = subInfo(minuend, [s]);
  const notes = aeNotes(minuend, s, info);
  const n = lenOf(minuend);
  const cols = Array.from({ length: n }, (_, i) => aeCol(minuend, s, notes, i));
  const lines: string[] = [];
  let reason = "";
  for (let i = 0; i < n; i++) {
    const c = cols[i];
    const head = `**${PLACE[i]}:**`;
    const r = c.eff - c.s;
    const lead = i >= lenOf(info.diff) && r === 0;
    const end = (v: number) => (lead ? `${v} – die 0 vorne schreibt man nicht hin` : String(v));
    const now = c.nine ? "aus der 0 wurde 9. " : c.dec ? `oben steht jetzt ${c.a}. ` : "";
    if (!c.has && !c.own) {
      lines.push(lead && !c.dec ? `${head} es bleibt 0 – eine 0 ganz vorne schreibt man nicht hin.` : `${head} ${now}Unten steht nichts, es bleibt ${end(c.eff)}.`);
      continue;
    }
    if (!c.own) {
      lines.push(`${head} ${now}${c.eff} − ${c.s} = ${end(r)}.`);
      continue;
    }
    // eigenes Entbündeln; über Nullen bis zur ersten Ziffer, die keine 0 ist
    let j = i + 1;
    while (j < n - 1 && cols[j].t === 0) j++;
    const zeros = j - i - 1;
    const from = `${cols[j].t} → ${cols[j].a}`;
    const chain = zeros === 0 ? "" : zeros === 1 ? ", die 0 dazwischen wird zur 9" : ", jede 0 dazwischen wird zur 9";
    const why = zeros ? `links ${zeros === 1 ? "steht eine 0" : "stehen Nullen"}, also entbündelst du 1 ${PLACE[j]}` : `entbündele 1 ${PLACE[i + 1]}`;
    lines.push(`${head} ${now}${c.a} − ${c.s} geht nicht, ${why} (${from}${chain}): ${c.eff} − ${c.s} = ${end(r)}.`);
    if (!reason || (zeros && !reason.includes("0"))) {
      reason = zeros === 1
        ? `Warum wird die 0 zur 9? 1 ${PLACE[j]} sind 10 ${PLACE[j - 1]}: 9 davon bleiben bei den ${placeDat(j - 1)}, 1 ${PLACE[j - 1]} wandert als 10 ${PLACE[i]} weiter zu den ${placeDat(i)}. Die obere Zahl bleibt gleich groß, sie ist nur anders gebündelt.`
        : zeros
        ? `Warum wird jede 0 zur 9? 1 ${PLACE[j]} sind 10 ${PLACE[j - 1]}: 9 bleiben dort, 1 wandert weiter nach rechts und wird wieder zu 10 – bis die ${PLACE[i]} 10 dazubekommen. Die obere Zahl bleibt gleich groß, sie ist nur anders gebündelt.`
        : `Warum geht das? 1 ${PLACE[i + 1]} sind 10 ${PLACE[i]}. Die obere Zahl bleibt gleich groß, sie ist nur anders gebündelt: ${cols[i + 1].t} ${PLACE[i + 1]} und ${c.a} ${PLACE[i]} sind dasselbe wie ${cols[i + 1].t - 1} ${PLACE[i + 1]} und ${c.eff} ${PLACE[i]}.`;
    }
  }
  const out: WorkedLine[] = [];
  if (opts.intro !== null) out.push(wl(opts.intro ?? AE_INTRO));
  out.push(...packLines(lines, reason ? 3 : 4).map((t) => wl(t)));
  if (reason) out.push(wl(reason));
  out.push(wl(opts.result ?? `Ergebnis: **${fmt(info.diff)}**`, aeSchema(minuend, s, { carry: carryCount(info) ? "show" : "none", result: "show" })));
  return out;
}

/** Einleitung des Lösungswegs beim Entbündeln */
export const AE_INTRO = "Schreibe die Zahlen stellengerecht untereinander und rechne von rechts nach links. In jeder Spalte ziehst du die untere von der oberen Ziffer ab. Ist die obere Ziffer zu klein, entbündelst du: Links daneben nimmst du 1 weg (durchstreichen, kleinere Ziffer darüber), hier hast du dann 10 mehr.";

// ===========================================================================
// Aufbau-Gitter der Subtraktion (PLAN-SCHRIFTLICH-DYNAMISCH P2): Die Aufgabe steht da, das Kind notiert wie im Heft.
// Pflicht ist nur das Ergebnis; alle Notizen sind freiwillig und nie ein Fehler.
// - Ergänzen (ee): Übertrag-Notizfeld unter dem Subtrahenden der nächsten Spalte links, in jeder Spalte außer ganz rechts.
// - Entbündeln (ae): Tipp auf eine obere Ziffer, die zu klein ist, stempelt die kleine „10“ (Notizzeile „ten“); die verringerte
//   Ziffer tippt das Kind über die Nachbarziffer links (Notizzeile „less“), die daraufhin durchgestrichen wird (abgeleitet aus der
//   Eingabe, ColRow.strikeBy). Über Nullen notiert das Kind, was es möchte – geprüft wird nur das Endergebnis.
// Der Fingerabdruck bleibt der der alten Darstellung (keyLike); die Felder sind Notizen (free) mit Musterwert (sample).

const LEADING_ZERO = "Vor die erste Ziffer des Ergebnisses schreibt man keine 0 – lass das Feld leer.";
/** Reservestelle links im Ergebnis (bleibt leer; verrät nicht, wie viele Ziffern die Differenz hat) */
export const reserveSubGap = (): NumberGap => ({ ...reserveGap(), blankMessage: LEADING_ZERO });
/** Stempel („10“ beim Entbündeln): Schalter statt Zifferneingabe, nie geprüft; sample = soll beim Muster gestempelt sein */
export const stampGap = (text: string, sample?: number): NumberGap => ({ gap: "number", answer: 0, width: text.length, free: true, stamp: text, ...(sample !== undefined ? { sample } : {}) });
/** Notizfeld für die verringerte Ziffer (Musterwert nur dort, wo die Ziffer wirklich abgibt; 0 ist ein Musterwert) */
const lessGap = (sample?: number): NumberGap => ({ gap: "number", answer: 0, width: 1, free: true, ...(sample !== undefined ? { sample } : {}) });

/** Lage der Zeilen eines Subtraktions-Gitters: Zellenspalte der Stelle k (0 = letzte Stelle), Zeilen mit festen Ziffern */
export interface SubSpec {
  width: number;
  /** Zellenspalten der Ziffern des Minuenden, von rechts (Stelle 0) nach links */
  cols: number[];
  minuend: Cell[];
  subs: Cell[][];
  /** Ergebniszeile in voller Breite (Ziffernlücken, links Reservestellen) */
  result: Cell[];
}

const isGapCell = (cell: Cell | undefined): boolean => typeof cell === "object" && cell !== null;

/** Eingabereihenfolge: je Stelle von rechts die Ergebnisziffer, dann das Notizfeld, das über/unter der nächsten Stelle links steht */
function subEntry(spec: SubSpec, rows: readonly ColRow[], resultAt: number, noteAt: number): [number, number][] {
  const out: [number, number][] = [];
  spec.cols.forEach((c, k) => {
    if (isGapCell(rows[resultAt].cells[c])) out.push([resultAt, c]);
    const left = spec.cols[k + 1];
    if (left !== undefined && isGapCell(rows[noteAt].cells[left])) out.push([noteAt, left]);
  });
  return out;
}

/**
 * Aufbau-Gitter der Subtraktion minuend − Σ subs (alle auf dieselbe Stellenzahl skaliert, bei Dezimalzahlen ohne Komma gerechnet).
 * ae (Entbündeln) nur mit einem Subtrahenden. legacy = bisherige Darstellung für den Fingerabdruck.
 */
export function subBuildGrid(spec: SubSpec, minuend: number, subs: readonly number[], ae: boolean, legacy: Content): Content {
  const info = subInfo(minuend, subs);
  const empty = (): Cell[] => Array.from({ length: spec.width }, () => null);
  if (!ae) {
    const carry = empty();
    spec.cols.forEach((c, k) => { if (k > 0) carry[c] = noteGap(info.carryIn[k]); });
    const rows: ColRow[] = [{ cells: spec.minuend }, ...spec.subs.map((cells): ColRow => ({ op: MINUS, cells })), { cells: carry, carry: true, note: "carry" }, { cells: spec.result }];
    const carryAt = rows.length - 2;
    const node: Content = { t: "column", rows, rules: [carryAt], entry: subEntry(spec, rows, rows.length - 1, carryAt), build: true, follow: "sub" };
    return keyLike(node, legacy);
  }
  const s = subs[0];
  const notes = aeNotes(minuend, s, info);
  const cols = spec.cols.map((_, k) => aeCol(minuend, s, notes, k));
  const less = empty();
  const ten = empty();
  spec.cols.forEach((c, k) => {
    if (k > 0) less[c] = lessGap(cols[k].dec ? cols[k].a : undefined);
    if (k < spec.cols.length - 1) ten[c] = stampGap("10", cols[k].own ? 10 : undefined);
  });
  const rows: ColRow[] = [
    { cells: less, carry: true, note: "less" },
    { cells: ten, carry: true, note: "ten" },
    { cells: spec.minuend, strikeBy: 0, stampBy: 1 },
    { op: MINUS, cells: spec.subs[0] },
    { cells: spec.result },
  ];
  const node: Content = { t: "column", rows, rules: [3], entry: subEntry(spec, rows, 4, 0), build: true, follow: "sub", verfahren: "sub=ae" };
  return keyLike(node, legacy);
}

/**
 * Schriftliche Subtraktion zum Selbermachen (ganze Zahlen). Verfahren je nach Wahl des Kindes: Entbündeln (ae, nur ein Subtrahend)
 * oder Ergänzen (ee). Dieselben Optionen wie subSchema; legacy.carry/result bestimmen nur die alte Darstellung für den Schlüssel.
 */
export function subBuild(minuend: number, subs: readonly number[], legacy: SchemaOpts): Content {
  const info = subInfo(minuend, subs);
  const w = lenOf(minuend);
  const ae = subs.length === 1 && useMethod("sub") === "ae";
  const diffCells = digitGapsWithWrong(info.diff, legacy.wrongs ?? [], (i, d) => subDigitMistakesW(minuend, subs, info, i, d));
  const spec: SubSpec = {
    width: w,
    cols: Array.from({ length: w }, (_, k) => w - 1 - k),
    minuend: place(w, w - 1, shown(minuend)),
    subs: subs.map((x) => place(w, w - 1, shown(x))),
    result: [...Array.from({ length: w - diffCells.length }, reserveSubGap), ...diffCells],
  };
  return subBuildGrid(spec, minuend, subs, ae, keyView(subSchema(minuend, subs, legacy)));
}
