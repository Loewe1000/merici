// Übung kond-differenzenverfahren (Jahrgang 12, Kondensator): Entladung mit dem Differenzenverfahren modellieren.
// Stufe 1: ein Schritt · Stufe 2: Tabelle mit fünf Schritten und Deutung · Stufe 3: Schrittweite beurteilen, Vergleich
// mit der exakten Exponentiallösung. Die Rechnung und die Folgefehler-Prüfung stecken im Format
// src/content/physik/differenzenverfahren.ts; hier stehen nur die Zahlenpools.
import type { BlockDef, Rng } from "../types";
import { differenzenverfahren, type DiffSpec } from "../physik/differenzenverfahren";
import { block, pick, type Gen } from "./jg12-kit";

/** (R in kΩ, C in µF): τ = R·C/1000 s; alle Paare ergeben glatte Zeitkonstanten von 0,2 s bis 10 s */
const RC: readonly (readonly [number, number])[] = [
  [10, 20], [20, 10],
  [10, 50], [25, 20], [50, 10],
  [10, 100], [20, 50], [25, 40], [50, 20], [100, 10],
  [20, 100], [40, 50], [50, 40], [100, 20],
  [40, 100], [80, 50], [100, 40],
  [50, 100], [100, 50],
  [100, 100],
];

/** Anfangsladungen für Stufe 1: q_1 = 0,9·q_0 bzw. 0,8·q_0 ist ganzzahlig */
const Q0_L1: readonly number[] = [100, 200, 250, 400, 500, 800, 1000];
/** Anfangsladungen für Stufe 2 und 3: alle fünf Schritte haben höchstens zwei Nachkommastellen */
const Q0_TABELLE: readonly number[] = [125, 250, 375, 500, 625, 750, 875, 1000];

const spec = (rng: Rng, q0s: readonly number[], teiler: 5 | 10): DiffSpec => {
  const [R, C] = pick(rng, RC);
  return { q0: pick(rng, q0s), R, C, dtTeiler: teiler };
};

const l1: Gen = (rng) => differenzenverfahren(spec(rng, Q0_L1, pick(rng, [5, 10] as const)), 1, rng);
const l2: Gen = (rng) => differenzenverfahren(spec(rng, Q0_TABELLE, 5), 2, rng);
const l3: Gen = (rng) => differenzenverfahren(spec(rng, Q0_TABELLE, 5), 3, rng);

export const differenzBlocks: BlockDef[] = [
  block("kond-differenzenverfahren", l1, l2, l3, { 3: "wtr" }),
];
