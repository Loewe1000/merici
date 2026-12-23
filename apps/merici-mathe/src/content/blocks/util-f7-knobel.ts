// Gemeinsame Helfer für die Knobelaufgaben der Klasse 7 (Kapitel 1, 2, 4 bis 7). Vorbild: f7-k3-knobeln.ts.
// Zahlenlücken haben immer die Minus-Taste (sgap). Offene Antworten werden über Bedingungen geprüft (accept, distinct, sum).
// Begründungen sind eine Auswahl („Welche Begründung stimmt?“) mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, Inline, Level, Rng, Step, WorkedLine } from "../types";
import { type Draft, fmt, shuffle, table } from "./util-f7-k3a";
import { choiceM as choiceMBase } from "./util-f7-k3b";

export { coin, type Draft, fmt, fmtS, mk, NAMES7, par, pick, r3, randInt, retry, sample, sgap, shuffle, step, table, text } from "./util-f7-k3a";
export { choiceM, multiChoiceM, selectM } from "./util-f7-k3b";
export type { BlockDef, Content, Inline, Level, Rng };

export const ALL: Level[] = [1, 2, 3];

/**
 * Lösungsweg und Fehlerzeilen eindeutig machen: Der Lösungsweg besteht aus den Teilen der Erklärung (getrennt durch „;“),
 * jede Fehlermeldung bekommt ein ausdrückliches `row` (Lücke Nr. i zeigt auf Zeile Nr. i, Auswahl auf die letzte Zeile) und als
 * „So kommst du weiter“ den ersten Tipp der Aufgabe (statt der allgemeinen Standardzeile).
 */
export function finishStep(st: Step): Step {
  const parts = st.explanation.split(/;\s*/).map((p) => p.trim()).filter(Boolean);
  const lines: WorkedLine[] = st.worked ? [...st.worked] : parts.map((text) => ({ text }));
  let off = 0;
  if (!st.worked && lines.length < 2) { lines.unshift({ title: "Aufgabe", text: st.instruction }); off = 1; }
  const n = lines.length - off;
  const mistakeLists: { list: { row?: number; next?: string }[]; index: number | "last" }[] = [];
  let gapCount = 0;
  const visitInline = (inl: Inline) => {
    if (typeof inl !== "object" || !("gap" in inl)) return;
    const g = inl as unknown as { mistakes?: { row?: number; next?: string }[] };
    if (g.mistakes?.length) mistakeLists.push({ list: g.mistakes, index: gapCount });
    gapCount++;
  };
  for (const c of st.content) {
    if (c.t === "text") c.parts.forEach(visitInline);
    else if (c.t === "table") { for (const row of c.rows) for (const cell of row) cell.forEach(visitInline); }
    else if (c.t === "choice" && c.mistakes?.length) mistakeLists.push({ list: c.mistakes, index: "last" });
  }
  for (const { list, index } of mistakeLists) {
    const row = off + (index === "last" ? n - 1 : n <= 1 ? 0 : Math.min(n - 1, Math.floor((index * n) / Math.max(gapCount, 1))));
    for (const m of list) { if (m.row === undefined) m.row = row; if (m.next === undefined) m.next = st.hint; }
  }
  return { ...st, worked: lines };
}

export const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({
  id, levels,
  generate(level, rng) {
    const draft = generate(level, rng);
    return { ...draft, steps: draft.steps.map(finishStep) };
  },
});

/** Geldbetrag: „5 €“, „2,50 €“ (ganze Euro ohne „,00“) */
export function money(x: number): string {
  const v = Math.round(x * 100) / 100;
  return Number.isInteger(v) ? `${fmt(v)} €` : `${v.toFixed(2).replace(".", ",")} €`;
}

/** Tabelle mit Kopfspalte: jede Zeile = [Name, Zelle, Zelle, …] */
export function rowsTable(rows: (string | Inline | Inline[])[][]): Content {
  const node = table(null, rows) as Extract<Content, { t: "table" }>;
  node.rowHeads = true;
  return node;
}

/** Genitiv eines Vornamens: „Linas“, aber „Deniz’“ und „Jonas’“ */
export const gen = (name: string): string => (/[szxß]$/.test(name) ? `${name}’` : `${name}s`);

/** Wert ohne Rundungsartefakt (zwei Nachkommastellen) */
export const r2 = (v: number) => Math.round(v * 100) / 100;


/**
 * Auswahl mit fairer Länge: Aus einer Reihe falscher Optionen werden `count − 1` so gezogen, dass die richtige weder die längste
 * noch die kürzeste ist (sofern der Vorrat es hergibt). Rückmeldung je falscher Option wie bei choiceM.
 */
export function choiceBal(rng: Rng, correct: string, pool: string[], message: (option: string) => string, count = 4): Content {
  const L = correct.length;
  const uniq = pool.filter((o, i) => o !== correct && pool.indexOf(o) === i);
  let pick = uniq.slice(0, count - 1);
  for (let i = 0; i < 60; i++) {
    const cand = shuffle(rng, uniq).slice(0, count - 1);
    if (cand.some((o) => o.length > L) && cand.some((o) => o.length < L)) { pick = cand; break; }
  }
  return choiceMBase(rng, correct, pick, message, count);
}
