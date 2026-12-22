// Reihenfolge und Art der Tastenfeld-Felder eines Schritts (rein, ohne Oberfläche).
import { type AnyGap, collectGaps } from "../content/check";
import { type NumberGap, type Step, type TermGap } from "../content/types";
import { columnGapOrder } from "../ui/content/column";
import { latticeGapOrder } from "../ui/content/lattice";

/**
 * Zahlenlücken, die der Ziffernblock füllt, in der Reihenfolge für „nächstes Feld“ (Strichlisten legt das Kind
 * mit Strichen, nicht mit Ziffern). Grundsätzlich Lesereihenfolge; beim schriftlichen Rechnen zeilenweise so, wie man
 * rechnet (columnGapOrder: von rechts nach links, Überträge verzahnt; Division von links nach rechts, verzahnt).
 * digitCells = Einzelziffer-Kästchen (Rechenschema, Stellenwert- und Einheitentafel): eine Ziffer ersetzt den Inhalt
 * und springt zum nächsten Kästchen; Löschen in einem leeren Kästchen springt zurück und löscht dort.
 */
export interface PadPlan {
  order: number[];
  digitCells: ReadonlySet<number>;
  /** nur Einzelziffern (Rechenschema, Stellenwerttafel) → kompakter Ziffernblock */
  compact: boolean;
  /** Notizfelder im Aufbau-Gitter (column.build): nach einer Ziffer geht es zum nächsten geprüften Feld statt stehenzubleiben */
  hop: ReadonlySet<number>;
  /** Division im Aufbau-Gitter: Notizfelder einer Zeile – nach einer Ziffer geht es ins Feld rechts daneben, Löschen im leeren Feld ins Feld links */
  rowNav: ReadonlyMap<number, RowNav>;
  /** Notizfelder, die das Schema ausdrücklich in die Eingabereihenfolge (column.entry) aufnimmt: dort hält der Cursor an
   *  (z. B. die heruntergeholte Ziffer bei der geführten Division), statt sie wie freiwillige Überträge zu überspringen */
  stop: ReadonlySet<number>;
}

/** Nachbarn eines Notizfelds: next/prev = nach einer Ziffer bzw. beim Löschen im leeren Feld, left/right = Pfeiltasten (fehlen sie, gelten next/prev) */
export interface RowNav { prev?: number; next?: number; left?: number; right?: number }

/** erstes Feld, in das geschrieben wird: lieber ein geprüftes als ein Notizfeld (z. B. Division mit Ergebnis in eigenem Feld unter dem Gitter) */
export function firstField(order: readonly number[], gaps: readonly AnyGap[]): number | null {
  return order.find((index) => { const gap = gaps[index]; return !("gap" in gap && gap.gap === "number" && gap.free); }) ?? order[0] ?? null;
}

/** erstes Eingabefeld eines Schritts */
export function firstFieldOf(step: Step): number | null {
  const gaps = collectGaps(step);
  return firstField(padPlan(step, gaps).order, gaps);
}

export function padPlan(step: Step, gaps: AnyGap[]): PadPlan {
  const indexOf = new Map<object, number>(gaps.map((gap, index) => [gap, index]));
  const tally = new Set<object>();
  const tableCells = new Set<number>();
  const digitCells = new Set<number>();
  const groupOf = new Map<number, number[]>();
  const hop = new Set<number>();
  const stop = new Set<number>();
  const rowNav = new Map<number, RowNav>();
  for (const node of step.content) {
    if (node.t === "tally") for (const row of node.rows) if (typeof row.count === "object") tally.add(row.count);
    if (node.t === "placevalue") {
      for (const row of node.rows) for (const cell of row) {
        if (!cell || typeof cell !== "object") continue;
        const index = indexOf.get(cell) ?? -1;
        tableCells.add(index);
        // Stellenwert-/Einheitentafel: in jedes Kästchen gehört genau eine Ziffer – das Weiterspringen verrät also nichts
        if (!cell.decimal && Number.isInteger(cell.answer) && cell.answer >= 0 && cell.answer <= 9) digitCells.add(index);
      }
    }
    if (node.t === "crossnumber") {
      // Kreuzzahl: je Kästchen eine Ziffer → nach jeder Ziffer weiter (Lesereihenfolge)
      for (const row of node.cells) for (const cell of row) {
        if (!cell || typeof cell !== "object" || cell.gap !== "number") continue;
        const index = indexOf.get(cell) ?? -1;
        if (index >= 0) digitCells.add(index);
      }
    }
    if (node.t === "column") {
      const indices = columnGapOrder(node).map((gap) => indexOf.get(gap)).filter((index): index is number => index !== undefined);
      for (const index of indices) { groupOf.set(index, indices); digitCells.add(index); if (node.build && (gaps[index] as NumberGap).free) hop.add(index); }
      for (const [r, c] of node.entry ?? []) {
        const cell = node.rows[r]?.cells[c];
        const index = cell && typeof cell === "object" && cell.free ? indexOf.get(cell) : undefined;
        if (index !== undefined) stop.add(index);
      }
      // Division im Aufbau-Gitter: nebeneinanderliegende Notizfelder einer Zeile (die Zahl schreibt man von links nach rechts)
      // Multiplikation im Aufbau-Gitter: Teilprodukt-Notizen schreibt man von rechts nach links; nach einer Merkzahl geht es ins Feld darunter
      if (node.build && node.follow === "mul") node.rows.forEach((row, r) => {
        const freeAt = (cells: readonly (string | NumberGap | null)[]) => cells.map((cell) => (cell && typeof cell === "object" && cell.free ? indexOf.get(cell) : undefined));
        const free = freeAt(row.cells);
        if (row.note === "teil") free.forEach((index, c) => {
          if (index === undefined) return;
          const nav: RowNav = {};
          if (free[c - 1] !== undefined) { nav.next = free[c - 1]; nav.left = free[c - 1]; }
          if (free[c + 1] !== undefined) { nav.prev = free[c + 1]; nav.right = free[c + 1]; }
          rowNav.set(index, nav);
        });
        else if (row.note === "merk") {
          const below = freeAt(node.rows[r + 1]?.cells ?? []);
          free.forEach((index, c) => { if (index !== undefined && below[c] !== undefined) rowNav.set(index, { next: below[c] }); });
        }
      });
      if (node.build && node.follow === "div") for (const row of node.rows) {
        if (row.step === undefined) continue;
        const free = row.cells.map((cell) => (cell && typeof cell === "object" && cell.free ? indexOf.get(cell) : undefined));
        free.forEach((index, c) => {
          if (index === undefined) return;
          const nav: { prev?: number; next?: number } = {};
          if (free[c - 1] !== undefined) nav.prev = free[c - 1];
          if (free[c + 1] !== undefined) nav.next = free[c + 1];
          rowNav.set(index, nav);
        });
      }
    }
    if (node.t === "lattice") {
      // Gittermethode: je Feld eine Ziffer, Reihenfolge latticeGapOrder (Kästchen, dann Diagonalen von rechts unten)
      const indices = latticeGapOrder(node).map((gap) => indexOf.get(gap)).filter((index): index is number => index !== undefined);
      for (const index of indices) { groupOf.set(index, indices); digitCells.add(index); if (node.build && (gaps[index] as NumberGap).free) hop.add(index); }
      // Aufbau-Gitter: Kästchen-Notizen der Reihe nach (Zehner, Einer, nächstes Kästchen); danach weiter zu den Ziffern am Rand
      if (node.build) {
        const boxes = node.cells.flatMap((row) => row.flatMap((box) => [box.tens, box.ones])).map((cell) => (cell && typeof cell === "object" && cell.free ? indexOf.get(cell) : undefined));
        const chain = boxes.filter((index): index is number => index !== undefined);
        chain.forEach((index, k) => {
          const nav: RowNav = {};
          if (k > 0) nav.prev = chain[k - 1];
          if (k + 1 < chain.length) nav.next = chain[k + 1];
          rowNav.set(index, nav);
        });
      }
    }
  }
  const order: number[] = [];
  const seen = new Set<number>();
  gaps.forEach((gap, index) => {
    // Stempel (kleine „10“ beim Entbündeln) schaltet das Antippen der Ziffer, kein Feld für den Ziffernblock
    if ("gap" in gap && gap.gap === "number" && gap.stamp !== undefined) return;
    // Umformungskette ab Stufe 2: Befehl/Zeile über das Term-Tastenfeld
    const chainTyping = "t" in gap && gap.t === "eqchain" && gap.input !== "choose";
    if (!chainTyping && (!("gap" in gap) || (gap.gap !== "number" && gap.gap !== "term" && gap.gap !== "equation" && gap.gap !== "interval") || tally.has(gap) || seen.has(index))) return;
    for (const item of groupOf.get(index) ?? [index]) if (!seen.has(item)) { seen.add(item); order.push(item); }
  });
  const compact = order.length > 0 && order.every((index) => (gaps[index] as NumberGap | TermGap).gap === "number") && order.every((index) => digitCells.has(index) || (tableCells.has(index) && !(gaps[index] as NumberGap).decimal && !(gaps[index] as NumberGap).signed));
  return { order, digitCells, compact, hop, rowNav, stop };
}
