// Gittermethode der schriftlichen Multiplikation (Verfahrenswahl mul=gitter): Schema (Knoten "lattice"), Fehler an den
// Kästchen und Diagonalen, Lösungsweg, typische falsche Ergebnisse und Rechnungen „wie ein Kind“ (Fehler finden).
//
// Aufbau (types.ts LatticeContent): a oben (Ziffern von links = Spalten j), b rechts (Ziffern von oben = Zeilen i).
// Kästchen (i, j) = Ziffer i von b · Ziffer j von a, Zehner im Dreieck oben links, Einer unten rechts.
// Diagonale k (k = 0: rechts unten) sammelt die Einer der Kästchen mit (n − 1 − j) + (m − 1 − i) = k und die Zehner der
// Kästchen mit diesem Wert k − 1; ihre Ziffer am Rand ist die Stelle 10^k des Produkts (k = 0 Einer, 1 Zehner …).
// Eine führende 0 (oberste Diagonale) bleibt leer.
//
// Alles hier ist rein rechnerisch (keine Zufallszahlen) – Regel in methods.ts.

import type { Content, Mistake, NumberGap, WorkedLine } from "../types";
import type { Kind } from "./k2-kinds";
import type { GitterKind } from "./kinds-mul-gitter";
import { keyLike } from "@schule/luecken/src/content/helpers";
import { fmt } from "./util-k1a";
import { at, atCol, type Cell, dgap, digitsOf, mod10, packLines, PLACE, uniqueMistakes, wl } from "./util-k2b-base";

type LatticeNode = Extract<Content, { t: "lattice" }>;

/** Inhalt eines Kästchens: Zehner- und Einerziffer */
export interface LatticeBox { tens: number; ones: number }
/** ein Dreieck im Gitter */
export type LatticePart = "tens" | "ones";
/** Ziffer in einer Diagonale */
export interface LatticeAddend { i: number; j: number; part: LatticePart; value: number }

export interface LatticeInfo {
  a: number;
  b: number;
  /** Ziffern von a (von links) und b (von oben) */
  ad: number[];
  bd: number[];
  n: number;
  m: number;
  /** Anzahl der Diagonalen (n + m) */
  K: number;
  boxes: LatticeBox[][];
  /** Ziffern je Diagonale (ohne Übertrag) */
  addends: LatticeAddend[][];
  /** Summe der Ziffern je Diagonale (ohne Übertrag) */
  diagSum: number[];
  /** Übertrag in die Diagonale k (aus k − 1) */
  carryIn: number[];
  /** Summe mit Übertrag */
  total: number[];
  /** Ziffer am Rand */
  digit: number[];
  product: number;
}

/** Diagonale der Einerziffer von Kästchen (i, j) */
export const onesDiag = (n: number, m: number, i: number, j: number) => (n - 1 - j) + (m - 1 - i);

/** Kästchen eines Gitters (Produkte der Ziffern) */
export function latticeBoxes(a: number, b: number): LatticeBox[][] {
  const ad = digitsOf(a);
  return digitsOf(b).map((y) => ad.map((x) => ({ tens: Math.floor((x * y) / 10), ones: (x * y) % 10 })));
}

export interface LatticeEvalOpts {
  /** Übertrag in diese Diagonale vergessen (Kind-Rechnung) */
  skipCarry?: (k: number) => boolean;
  /** diese Ziffer der Diagonale nicht mitgezählt (Kind-Rechnung) */
  skipAddend?: (k: number, addend: LatticeAddend) => boolean;
}

/** Diagonalen eines (ggf. falsch ausgefüllten) Gitters addieren: Ziffern am Rand und ihr Wert */
export function latticeEval(boxes: readonly LatticeBox[][], opts: LatticeEvalOpts = {}) {
  const m = boxes.length;
  const n = boxes[0]?.length ?? 0;
  const K = n + m;
  const addends: LatticeAddend[][] = Array.from({ length: K }, () => []);
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
    const k = onesDiag(n, m, i, j);
    addends[k].push({ i, j, part: "ones", value: boxes[i][j].ones });
    addends[k + 1].push({ i, j, part: "tens", value: boxes[i][j].tens });
  }
  // Reihenfolge entlang der Diagonale von oben rechts nach unten links: zeilenweise, je Zeile erst das Zehner-, dann das Einerdreieck
  for (const list of addends) list.sort((p, q) => p.i - q.i || (p.part === q.part ? 0 : p.part === "tens" ? -1 : 1));
  const diagSum: number[] = [];
  const carryIn: number[] = [0];
  const total: number[] = [];
  const digit: number[] = [];
  let value = 0;
  for (let k = 0; k < K; k++) {
    const s = addends[k].reduce((sum, ad) => sum + (opts.skipAddend?.(k, ad) ? 0 : ad.value), 0);
    diagSum.push(s);
    const t = s + (opts.skipCarry?.(k) ? 0 : carryIn[k]);
    total.push(t);
    digit.push(t % 10);
    carryIn.push(Math.floor(t / 10));
    value += (t % 10) * 10 ** k;
  }
  value += carryIn[K] * 10 ** K;
  return { addends, diagSum, carryIn, total, digit, value };
}

export function latticeInfo(a: number, b: number): LatticeInfo {
  const ad = digitsOf(a);
  const bd = digitsOf(b);
  const boxes = latticeBoxes(a, b);
  const ev = latticeEval(boxes);
  return { a, b, ad, bd, n: ad.length, m: bd.length, K: ad.length + bd.length, boxes, addends: ev.addends, diagSum: ev.diagSum,
    carryIn: ev.carryIn, total: ev.total, digit: ev.digit, product: a * b };
}

/** Fehlerhinweis mit Erklärung; Fehlerart auch aus der Gitter-Liste (kinds-mul-gitter.ts) */
export const mg = (value: number, message: string, why: string, kind?: Kind | GitterKind): Mistake => ({ value, message, why, ...(kind ? { kind } : {}) }) as Mistake;

const NOTE: NumberGap = { gap: "number", answer: 0, width: 1, free: true };
/** Notizfeld (nie geprüft) */
const note = (): NumberGap => ({ ...NOTE });

/** Schlüssel eines Dreiecks für Lückenmengen */
export const boxKey = (i: number, j: number, part: LatticePart) => `${i},${j},${part}`;

export interface LatticeOpts {
  /**
   * Kästchen: Lücken, gezeigt, Notizfelder (nie geprüft, „im Kopf / im Heft“) oder nur einzelne Dreiecke als Lücken
   * (holes, Schlüssel boxKey); rest = die übrigen Dreiecke gezeigt (Standard) oder als Notizfelder
   */
  cells: "gap" | "show" | "note" | { holes: ReadonlySet<string>; rest?: "show" | "note" };
  /** eigene (falsche) Kästchen eines Kindes zum Anzeigen (nur bei gezeigten Kästchen) */
  kidBoxes?: readonly LatticeBox[][];
  /** Ziffern am Rand: Lücken, gezeigt, Ziffern einer (falschen) Zahl oder nur einzelne Diagonalen als Lücken */
  result: "gap" | "show" | { wrong: number } | { holes: readonly number[] };
  /** Überträge (klein): Lücken, gezeigt, Notizfelder oder keine. Standard: Notizfelder bei Lücken am Rand, sonst gezeigt bzw. keine */
  carry?: "gap" | "show" | "note" | "none";
  /** ganze falsche Ergebnisse, deren Ziffern als Fehlerhinweise an die Ziffern am Rand kommen */
  wrongs?: readonly Mistake[];
}

/** Gittermethode als Schema */
export function latticeSchema(a: number, b: number, opts: LatticeOpts): LatticeNode {
  const info = latticeInfo(a, b);
  const { n, m, K } = info;
  const shownBoxes = opts.kidBoxes ?? info.boxes;
  const cellOf = (i: number, j: number, part: LatticePart): Cell => {
    const d = info.boxes[i][j][part];
    const mode = opts.cells;
    if (mode === "gap") return dgap(d, latticeBoxMistakes(info, i, j, part, d));
    if (mode === "note") return note();
    if (mode !== "show") {
      if (mode.holes.has(boxKey(i, j, part))) return dgap(d, latticeBoxMistakes(info, i, j, part, d));
      if (mode.rest === "note") return note();
    }
    return String(shownBoxes[i][j][part]);
  };
  const cells = Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => ({ tens: cellOf(i, j, "tens"), ones: cellOf(i, j, "ones") })));
  // führende 0 (oberste Diagonale) bleibt leer – außer bei einer gezeigten falschen Zahl, die dort eine Ziffer hat
  const lead = (k: number) => k === K - 1 && info.digit[k] === 0;
  const res = opts.result;
  const diag: Cell[] = Array.from({ length: K }, (_, k) => {
    const d = info.digit[k];
    if (typeof res === "object" && "wrong" in res) {
      const w = res.wrong;
      return k < String(w).length ? String(Math.floor(w / 10 ** k) % 10) : null;
    }
    if (lead(k)) return null;
    const gap = res === "gap" || (typeof res === "object" && res.holes.includes(k));
    if (!gap) return String(d);
    const list = latticeDiagMistakes(info, k, d);
    for (const w of opts.wrongs ?? []) if (String(w.value).length > k && Math.floor(w.value / 10 ** k) % 10 !== d) list.push({ ...w, value: Math.floor(w.value / 10 ** k) % 10, col: k } as Mistake);
    return dgap(d, list);
  });
  const anyGap = diag.some((cell) => cell !== null && typeof cell === "object");
  const carryMode = opts.carry ?? (anyGap ? "note" : res === "show" ? "show" : "none");
  const node: LatticeNode = { t: "lattice", a, b, cells, diag };
  if (carryMode !== "none") {
    node.carries = Array.from({ length: K }, (_, k) => {
      const c = info.carryIn[k];
      if (k === 0 || diag[k] === null) return null;
      if (carryMode === "note") return note();
      if (c === 0) return null;
      return carryMode === "gap" ? dgap(c, [mg(0, at(k, "Hier gibt es einen Übertrag."), "Die Diagonale rechts daneben hat eine zweistellige Summe. Ihre Zehnerziffer kommt als Übertrag in diese Diagonale.", "gm.diagonal-uebertrag")]) : String(c);
    });
  }
  return node;
}

// ---------------------------------------------------------------------------
// Aufbau-Gitter (PLAN-SCHRIFTLICH-DYNAMISCH P4): Die Aufgabe steht da, das Kind füllt die Kästchen (Zehner oben links, Einer unten rechts)
// und die Überträge in den Diagonalen wie im Heft aus. Pflicht sind nur die Ziffern am Rand; Kästchen und Überträge sind Notizen mit
// Musterwert und nie ein Fehler (Stufe 1, geführt: die Kästchen sind geprüft). Oben links bleibt immer eine Reservestelle am Rand, damit
// die Ziffernzahl des Produkts nichts verrät. Folgefehler am Rand: columnfollow.ts (follow "mul").

const LEAD_ZERO = "Vor die erste Ziffer schreibt man keine 0 – lass das Feld leer.";
/** Notizfeld mit Musterwert (auch 0 ist einer) */
const sampleNote = (sample?: number): NumberGap => ({ gap: "number", answer: 0, width: 1, free: true, ...(sample !== undefined ? { sample } : {}) });

export function latticeBuild(a: number, b: number, opts: { guided: boolean }, legacy: Content): LatticeNode {
  const info = latticeInfo(a, b);
  const { n, m, K } = info;
  const cells = Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => {
    const cell = (part: LatticePart): NumberGap => {
      const d = info.boxes[i][j][part];
      return opts.guided ? dgap(d, latticeBoxMistakes(info, i, j, part, d)) : sampleNote(d);
    };
    return { tens: cell("tens"), ones: cell("ones") };
  }));
  const diag: Cell[] = Array.from({ length: K }, (_, k) => {
    const d = info.digit[k];
    if (k === K - 1 && d === 0) return { gap: "number", answer: 0, width: 1, blank: true, blankMessage: LEAD_ZERO } as NumberGap;
    return dgap(d, latticeDiagMistakes(info, k, d));
  });
  const carries: Cell[] = Array.from({ length: K }, (_, k) => (k === 0 ? null : sampleNote(info.carryIn[k] > 0 ? info.carryIn[k] : undefined)));
  // Eingabereihenfolge: Kästchen zeilenweise (Zehner, Einer), dann Diagonale für Diagonale von rechts unten: Ziffer, Übertrag in die nächste
  const entry: [number, number][] = [];
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) entry.push([0, (i * n + j) * 2], [0, (i * n + j) * 2 + 1]);
  for (let k = 0; k < K; k++) { entry.push([1, k]); if (k + 1 < K) entry.push([2, k + 1]); }
  const node: LatticeNode = { t: "lattice", a, b, cells, diag, carries, entry, build: true, follow: "mul" };
  return keyLike(node, legacy);
}

/**
 * Bild-Tipp zum Gitter (Stufe 1, einstellig): das leere Gitter mit den Überträgen in den Diagonalen, wie die Merkzahlen beim Standardverfahren –
 * Kästchen und Ziffern am Rand bleiben leer (sie rechnet das Kind selbst).
 */
export function latticeCarryHint(a: number, b: number): LatticeNode {
  const node = latticeSchema(a, b, { cells: "show", result: "show", carry: "show" });
  return {
    ...node,
    cells: node.cells.map((row) => row.map(() => ({ tens: "", ones: "" }))),
    diag: node.diag.map(() => null),
  };
}

/** „Kästchen 7 · 3“ – Ziffer oben · Ziffer rechts */
const boxLabel = (info: LatticeInfo, i: number, j: number) => `Kästchen ${info.ad[j]} · ${info.bd[i]}`;

/** Fehler an einem Dreieck des Kästchens (i, j) */
export function latticeBoxMistakes(info: LatticeInfo, i: number, j: number, part: LatticePart, d: number): Mistake[] {
  const x = info.ad[j];
  const y = info.bd[i];
  const p = x * y;
  const { tens, ones } = info.boxes[i][j];
  const msg = (t: string) => `${boxLabel(info, i, j)}: ${t}`;
  const out: Mistake[] = [];
  const other = part === "tens" ? ones : tens;
  if (other !== d) out.push(mg(other, msg("Zehner und Einer sind vertauscht."),
    part === "tens"
      ? "Ins Dreieck oben links kommt die Zehnerziffer des Produkts. Du hast die Einerziffer nach oben geschrieben."
      : "Ins Dreieck unten rechts kommt die Einerziffer des Produkts. Du hast die Zehnerziffer nach unten geschrieben.", "gm.zehner-einer-vertauscht"));
  if (p >= 10) out.push(mg(p, msg("In ein Dreieck kommt nur eine Ziffer."),
    "Das Produkt ist zweistellig. Die Zehnerziffer gehört ins Dreieck oben links, die Einerziffer ins Dreieck unten rechts.", "gm.kaestchen-zwei-ziffern"));
  if ((x === 0) !== (y === 0) && part === "ones") out.push(mg(x + y, msg("Mal 0 ergibt 0."),
    "Steht oben oder rechts eine 0, rechnest du mal 0. Wer eine Zahl 0-mal nimmt, hat gar nichts.", "null.mal-null"));
  if (x >= 2 && y >= 2 && p >= 12) {
    for (const q of [p + y, p - y]) {
      const v = part === "tens" ? Math.floor(q / 10) : q % 10;
      out.push(mg(v, msg("Prüfe das Einmaleins."),
        `Vermutlich hat sich beim Einmaleins ein Fehler eingeschlichen. Rechne ${x} · ${y} noch einmal in Ruhe – zum Beispiel über eine Nachbaraufgabe, die du sicher weißt.`, "mul.einmaleins"));
    }
  }
  return uniqueMistakes(out, d);
}

/** Fehler an der Ziffer der Diagonale k (am Rand) */
export function latticeDiagMistakes(info: LatticeInfo, k: number, d: number): Mistake[] {
  const c = info.carryIn[k] ?? 0;
  const total = info.total[k];
  const out: Mistake[] = [];
  const diagName = `${PLACE[k] ?? `${k + 1}. Stelle`}-Diagonale`;
  if (c > 0) out.push(mg(mod10(d - c), at(k, "Hast du den Übertrag vergessen?"),
    `In der ${diagName} zählst du zu den Ziffern zwischen den schrägen Linien noch den Übertrag aus der Diagonale rechts daneben dazu.`, "gm.diagonal-uebertrag"));
  if (total >= 10) {
    out.push(mg(total, at(k, "In jedes Feld am Rand kommt nur eine Ziffer."),
      "Die Summe dieser Diagonale ist zweistellig. An den Rand schreibst du die Einerziffer, die Zehnerziffer kommt als Übertrag in die nächste Diagonale links.", "gm.diagonale-zwei-ziffern"));
    out.push(mg(Math.floor(total / 10), at(k, "Du hast die Zehnerziffer hingeschrieben."),
      "Die Summe dieser Diagonale ist zweistellig. An den Rand gehört ihre Einerziffer, die Zehnerziffer ist der Übertrag für die nächste Diagonale.", "gm.diagonale-zehnerziffer"));
  }
  const nonzero = info.addends[k].filter((ad) => ad.value > 0);
  if (nonzero.length >= 2) {
    for (const ad of nonzero) out.push(mg(mod10(total - ad.value), at(k, "Hast du alle Ziffern der Diagonale addiert?"),
      `Die ${diagName} läuft schräg durch mehrere Kästchen. Zu ihr gehören alle Ziffern zwischen den beiden schrägen Linien – Einer aus dem einen Kästchen, Zehner aus dem Kästchen daneben.`, "gm.diagonale-falsch"));
  }
  return atCol(uniqueMistakes(out, d), k);
}

// ---------------------------------------------------------------------------
// Lösungswege

/** Rechnung einer Diagonale: „1 + 5 + 8 + Übertrag 1 = 15“ (ohne Nullen) */
export function diagText(info: Pick<LatticeInfo, "addends" | "carryIn" | "total">, k: number): string {
  const parts = info.addends[k].filter((ad) => ad.value > 0).map((ad) => String(ad.value));
  const c = info.carryIn[k] ?? 0;
  if (c) parts.push(`Übertrag ${c}`);
  if (!parts.length) return "0";
  return parts.length === 1 ? parts[0] : `${parts.join(" + ")} = ${info.total[k]}`;
}

/** Kästchen-Rechnungen einer Zeile: „7 · 3 = 21, 4 · 3 = 12“ */
const rowText = (info: LatticeInfo, i: number) => info.ad.map((x) => `${x} · ${info.bd[i]} = ${x * info.bd[i]}`).join(", ");

export const LATTICE_INTRO = "In jedes Kästchen kommt das Produkt der Ziffer darüber und der Ziffer rechts daneben: die Zehner ins Dreieck oben links, die Einer ins Dreieck unten rechts (bei einem einstelligen Produkt oben eine 0).";
export const LATTICE_DIAG = "Addiere dann die Diagonalen von rechts unten nach links oben. Ist eine Summe zweistellig, kommt die Einerziffer an den Rand und die Zehnerziffer als Übertrag in die nächste Diagonale.";

export interface LatticeWorkedOpts {
  /** eigene Einleitung; null = keine */
  intro?: string | null;
  /** letzte Zeile (Standard: Ablesen am Rand) */
  result?: string;
}

/** Lösungsweg der Gittermethode: Kästchen zeilenweise, Diagonalen von rechts (Zeilen „**Einer:**“ … für die Fehlerzuordnung), Ablesen */
export function latticeWorked(a: number, b: number, opts: LatticeWorkedOpts = {}): WorkedLine[] {
  const info = latticeInfo(a, b);
  const lines: WorkedLine[] = [];
  if (opts.intro !== null) lines.push(wl(opts.intro ?? `Schreibe ${fmt(a)} über das Gitter und ${fmt(b)} rechts daneben – jede Ziffer bekommt eine eigene Spalte bzw. Zeile. ${LATTICE_INTRO}`));
  const rows = info.bd.map((_, i) => `**${info.m === 1 ? "Kästchen" : `Zeile ${i + 1}`}:** ${rowText(info, i)}.`);
  lines.push(...packLines(rows, 3).map((t) => wl(t)));
  const diags: string[] = [];
  for (let k = 0; k < info.K; k++) {
    if (k === info.K - 1 && info.digit[k] === 0) continue;
    const t = info.total[k];
    diags.push(`**${PLACE[k] ?? `${k + 1}. Stelle`}:** ${diagText(info, k)}${t >= 10 ? ` → ${t % 10} an den Rand, Übertrag ${Math.floor(t / 10)}` : ""}.`);
  }
  lines.push(wl(LATTICE_DIAG));
  lines.push(...packLines(diags, 3).map((t) => wl(t)));
  lines.push(wl(opts.result ?? `Lies das Ergebnis am Rand ab, von oben links nach unten rechts: **${fmt(info.product)}**`, latticeSchema(a, b, { cells: "show", result: "show" })));
  return lines;
}

/** kurzer Lösungsweg: „Kästchen 7 · 3 = 21, …; am Rand: 2 | 8 | 1 → 281“ */
export function latticeExplain(a: number, b: number, max = 6): string {
  const info = latticeInfo(a, b);
  const boxes = info.bd.flatMap((y) => info.ad.map((x) => `${x} · ${y} = ${x * y}`));
  const shown = boxes.slice(0, max).join(", ") + (boxes.length > max ? " …" : "");
  const rim = info.digit.slice(0, info.digit[info.K - 1] === 0 ? info.K - 1 : info.K).reverse().join(" | ");
  return `Kästchen: ${shown}; am Rand von oben links: ${rim} → ${fmt(info.product)}`;
}

/** Einleitung eines Lösungswegs für die Gittermethode aus der Einleitung des Standardverfahrens: erster Satz + Gitter-Satz */
export function latticeIntroFrom(intro: string | null | undefined, a: number, b: number): string | null | undefined {
  if (intro === null || intro === undefined) return intro;
  const first = intro.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? intro;
  return `${first} Schreibe ${fmt(a)} über das Gitter und ${fmt(b)} rechts daneben. ${LATTICE_INTRO}`;
}

// ---------------------------------------------------------------------------
// Typische falsche Ergebnisse (ganze Zahl) und Rechnungen wie ein Kind

/** Kästchen mit vertauschten Zehnern und Einern */
const swapped = (boxes: readonly LatticeBox[][]) => boxes.map((row) => row.map((box) => ({ tens: box.ones, ones: box.tens })));

/** Typische falsche Produkte a · b bei der Gittermethode (ohne die Fälle „Einmaleins und Nullen anhängen“) */
export function latticeWhole(a: number, b: number): Mistake[] {
  const info = latticeInfo(a, b);
  const p = info.product;
  const out: Mistake[] = [];
  const noCarry = latticeEval(info.boxes, { skipCarry: () => true }).value;
  if (noCarry !== p) out.push(mg(noCarry, "Hast du die Überträge in den Diagonalen vergessen?",
    "Ist die Summe einer Diagonale zweistellig, kommt nur die Einerziffer an den Rand. Die Zehnerziffer zählst du in der nächsten Diagonale links dazu.", "gm.diagonal-uebertrag"));
  const onlyOnes = latticeEval(info.boxes, { skipAddend: (_, ad) => ad.part === "tens" }).value;
  if (onlyOnes !== p) out.push(mg(onlyOnes, "Hast du die Zehner in den Kästchen mitgezählt?",
    "Zu jeder Diagonale gehören auch die Zehnerziffern oben links in den Kästchen, durch die sie läuft – nicht nur die Einer.", "gm.diagonale-falsch"));
  const flip = latticeEval(swapped(info.boxes)).value;
  if (flip !== p) out.push(mg(flip, "Hast du in den Kästchen Zehner und Einer vertauscht?",
    "Im Kästchen stehen die Zehner des Produkts oben links und die Einer unten rechts. Vertauscht landen die Ziffern in falschen Diagonalen.", "gm.zehner-einer-vertauscht"));
  if (p % 10 !== 0) {
    const reversed = Number(String(p).split("").reverse().join(""));
    if (reversed !== p) out.push(mg(reversed, "Lies das Ergebnis in der richtigen Richtung ab.",
      "Die Ziffern am Rand liest du von oben links nach unten rechts – die Einer stehen ganz unten rechts.", "gm.ablese-richtung"));
  }
  if (info.m > 1 && b % 10 !== 0) out.push(mg(a * (b % 10), `Hast du nur mit der Einerziffer von ${fmt(b)} gerechnet?`,
    `Jede Ziffer von ${fmt(b)} bekommt im Gitter eine eigene Zeile. Alle Zeilen gehören zum Ergebnis.`, "sw.einerziffer-faktor"));
  const y = info.bd[info.m - 1];
  const x = info.ad[info.n - 1];
  if (x >= 2 && y >= 2 && x * y >= 12) {
    const why = `Rechne jedes Kästchen noch einmal nach, besonders ${x} · ${y} unten rechts. Ein kleiner Einmaleinsfehler verändert das ganze Ergebnis.`;
    out.push(mg(p + y, "Prüfe das Einmaleins in den Kästchen.", why, "mul.einmaleins"), mg(p - y, "Prüfe das Einmaleins in den Kästchen.", why, "mul.einmaleins"));
  }
  const zeroCol = info.ad.findIndex((d, j) => d === 0 && j > 0);
  if (zeroCol >= 0) out.push(mg(p + y * 10 ** (info.n - 1 - zeroCol), "Mal 0 ergibt 0.",
    `Unter der 0 in ${fmt(a)} stehen nur Kästchen mit 0 | 0 – auch mal ${y} ergibt 0.`, "null.mal-null"));
  if (info.m > 1 && b % 10 === 0) out.push(mg(p * 10, "Da ist eine Null zu viel.", `Die 0 am Ende von ${fmt(b)} gibt im Gitter eine Zeile mit 0 | 0 – sie hängt keine weitere Null an.`, "sw.null-zu-viel"));
  out.push(mg(a + b, "Du hast addiert statt multipliziert.", "Gesucht ist ein Produkt – die Zahlen werden malgenommen. Beim Addieren kommt eine viel kleinere Zahl heraus.", "sw.mal-statt-plus"));
  return uniqueMistakes(out, p);
}

/** Fehlerart einer Kind-Rechnung im Gitter (Fehler finden) */
export type LatticeSlip =
  | { kind: "carry"; k: number }
  | { kind: "addend"; k: number; addend: LatticeAddend }
  | { kind: "box"; i: number; j: number; boxes: LatticeBox[][] }
  | { kind: "swap"; i: number; j: number; boxes: LatticeBox[][] };

/** Kästchen und Ergebnis einer Kind-Rechnung mit genau diesem Fehler */
export function latticeKid(info: LatticeInfo, slip: LatticeSlip): { boxes: LatticeBox[][]; value: number } {
  if (slip.kind === "carry") return { boxes: info.boxes, value: latticeEval(info.boxes, { skipCarry: (k) => k === slip.k }).value };
  if (slip.kind === "addend") {
    const s = slip.addend;
    return { boxes: info.boxes, value: latticeEval(info.boxes, { skipAddend: (k, ad) => k === slip.k && ad.i === s.i && ad.j === s.j && ad.part === s.part }).value };
  }
  return { boxes: slip.boxes, value: latticeEval(slip.boxes).value };
}

/** Kästchen mit einer geänderten Einerziffer (Einmaleinsfehler); delta wird gespiegelt, wenn die Ziffer sonst nicht passt */
export function slipBox(info: LatticeInfo, i: number, j: number, delta: number): LatticeSlip {
  const boxes = info.boxes.map((row) => row.map((box) => ({ ...box })));
  const o = boxes[i][j].ones;
  boxes[i][j].ones = o + delta >= 0 && o + delta <= 9 ? o + delta : o - delta;
  return { kind: "box", i, j, boxes };
}

/** Kästchen (i, j) mit vertauschten Zehnern und Einern */
export function swapBox(info: LatticeInfo, i: number, j: number): LatticeSlip {
  const boxes = info.boxes.map((row) => row.map((box) => ({ ...box })));
  boxes[i][j] = { tens: boxes[i][j].ones, ones: boxes[i][j].tens };
  return { kind: "swap", i, j, boxes };
}

/** erste Ziffer einer Diagonale k, die ein Kind vergessen kann (Zehner vor Einern), sonst null */
export function forgettableAddend(info: LatticeInfo, k: number): LatticeAddend | null {
  const list = info.addends[k].filter((ad) => ad.value > 0);
  return list.find((ad) => ad.part === "tens") ?? list[0] ?? null;
}

/** Stellen (von rechts), an denen eine Zahl von der richtigen abweicht */
export const wrongPlaces = (wrong: number, right: number) => {
  const len = Math.max(String(wrong).length, String(right).length);
  return Array.from({ length: len }, (_, i) => i).filter((i) => Math.floor(wrong / 10 ** i) % 10 !== Math.floor(right / 10 ** i) % 10);
};

/** Name eines Kästchens für Texte: „Kästchen 7 · 3“ */
export const latticeBoxName = boxLabel;

/** Dreiecke (boxKey) aller Kästchen unter oder neben einer 0 */
export function zeroBoxKeys(info: LatticeInfo): Set<string> {
  const out = new Set<string>();
  info.bd.forEach((y, i) => info.ad.forEach((x, j) => { if (x === 0 || y === 0) { out.add(boxKey(i, j, "tens")); out.add(boxKey(i, j, "ones")); } }));
  return out;
}

/** Dreiecke (boxKey) der Diagonale k */
export const diagBoxKeys = (info: LatticeInfo, k: number): string[] => (info.addends[k] ?? []).map((ad) => boxKey(ad.i, ad.j, ad.part));
