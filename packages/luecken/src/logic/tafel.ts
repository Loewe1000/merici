// Tafeln und Rechenschemata: Lücke zwischen Ziffern, führende leere Felder, vertauschte statt verschobene Ziffern.
import { type AnyGap } from "../content/check";
import { type GapInput, type GapVerdict, type NumberGap, type Step } from "../content/types";
import { inputEmpty } from "./inputEmpty";

/**
 * Stellenwerttafel/Rechenschema: liegt ein leeres Feld RECHTS von einer eingetragenen Ziffer (Lücke in der Zahl oder
 * leeres Einer-Feld)? Das ist bei keiner Zahl richtig – unabhängig von der Aufgabe, verrät also nichts. Führende leere
 * Felder zählen nie.
 */
export function digitHole(step: Step, gaps: readonly AnyGap[], inputs: readonly GapInput[]): boolean {
  const indexOf = new Map<object, number>(gaps.map((gap, index) => [gap, index]));
  const rows: (string | NumberGap | null)[][] = [];
  for (const node of step.content) {
    if (node.t === "placevalue") rows.push(...node.rows);
    if (node.t === "column") for (const row of node.rows) if (!row.carry) rows.push(row.cells);
  }
  for (const row of rows) {
    let filled = false;
    for (const cell of row) {
      // „R“ (Rest) und andere Trennzeichen beginnen eine neue Zahl
      if (typeof cell === "string" && /^[:=R]$/.test(cell.trim())) { filled = false; continue; }
      if (!cell || typeof cell !== "object" || cell.free) continue;
      const index = indexOf.get(cell);
      if (index === undefined) continue;
      const empty = inputEmpty(inputs[index]) === true;
      // Reservefeld (blank), das leer bleibt (z. B. hinter der letzten Ergebnisziffer): kein Loch
      if (empty && cell.blank) continue;
      if (!empty) filled = true;
      else if (filled) return true;
    }
  }
  return false;
}

/**
 * Leere Felder links vor der ersten eingetragenen Ziffer einer Tafelzeile (Stellenwerttafel, schriftliches Rechnen): Dort
 * bleibt bei kürzeren Zahlen alles leer – Enter soll nicht dorthin zurückspringen. Hängt nur an den Eingaben, nicht an
 * der Lösung; ganz leere Zeilen zählen nicht (da fehlt die Zahl noch).
 */
export function leadingEmpty(step: Step, gaps: readonly AnyGap[], inputs: readonly GapInput[]): Set<number> {
  const indexOf = new Map<object, number>(gaps.map((gap, index) => [gap, index]));
  const out = new Set<number>();
  const rows: (string | NumberGap | null)[][] = [];
  for (const node of step.content) {
    if (node.t === "placevalue") rows.push(...node.rows);
    if (node.t === "column") for (const row of node.rows) if (!row.carry) rows.push(row.cells);
  }
  for (const row of rows) {
    let lead: number[] = [];
    let done = false;
    for (const cell of row) {
      // „R“ (Rest) beginnt eine neue Zahl in derselben Zeile
      if (typeof cell === "string" && /^[:=R]$/.test(cell.trim())) { lead = []; done = false; continue; }
      if (done || !cell || typeof cell !== "object" || cell.free) continue;
      const index = indexOf.get(cell);
      if (index === undefined) continue;
      if (inputEmpty(inputs[index]) !== true) { lead.forEach((i) => out.add(i)); done = true; continue; }
      lead.push(index);
    }
  }
  return out;
}

/**
 * Neutrale Absicherung „vertauscht statt verschoben“: Stehen in einer Tafelzeile genau die richtigen Ziffern, nur in
 * anderer Reihenfolge, ist es kein Verschieben (der Inhalt meldet dann u. U. „zu weit rechts“). Diese Felder bekommen
 * einen eigenen, neutralen Befund „Reihenfolge“ – ohne Lösung.
 */
export function reorderGuard(step: Step, gaps: readonly AnyGap[], inputs: readonly GapInput[], verdicts: GapVerdict[]): GapVerdict[] {
  const indexOf = new Map<object, number>(gaps.map((gap, index) => [gap, index]));
  const out = [...verdicts];
  for (const node of step.content) {
    if (node.t !== "placevalue") continue;
    for (const row of node.rows) {
      const cells = row.flatMap((cell) => (cell && typeof cell === "object" && !cell.free && indexOf.has(cell) ? [{ gap: cell, index: indexOf.get(cell)! }] : []));
      const entered = cells.flatMap(({ index }) => { const input = inputs[index]; return input?.kind === "number" && input.text.trim() ? [input.text.trim()] : []; });
      const wanted = cells.filter(({ gap }) => !gap.blank).map(({ gap }) => String(gap.answer));
      if (!entered.length || entered.length !== wanted.length || entered.join("|") === wanted.join("|")) continue;
      if ([...entered].sort().join("|") !== [...wanted].sort().join("|")) continue;
      for (const { index } of cells) {
        if (out[index]?.status !== "error") continue;
        out[index] = { status: "error", message: "Die Ziffern stimmen – aber nicht ihre Reihenfolge.", tag: "Reihenfolge", code: "reihenfolge", next: "Lies die Zahl Ziffer für Ziffer von links und trage sie in derselben Reihenfolge ein." };
      }
    }
  }
  return out;
}
