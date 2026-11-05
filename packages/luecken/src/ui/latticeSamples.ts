// Handgebaute Beispiele für die Gittermethode (Knoten "lattice", Anzeige src/ui/content/lattice.tsx) – für die
// Entwickler-Vorschau (#/dev, Abschnitt „Gittermethode“). Zeigen: ausgefülltes Gitter, Kästchen ausfüllen, Diagonalen mit
// Überträgen, einstelliger zweiter Faktor (Gittermethode einheitlich), 4 Stellen am Handy, 5 Stellen (scrollt), eigene
// Eingabereihenfolge (entry). Reine Daten, ohne Browser prüfbar.
import type { Content, NumberGap, Step } from "@app/src/content";
import type { SampleSpec } from "./devSamples";

type Lattice = Extract<Content, { t: "lattice" }>;
type Cell = Lattice["diag"][number];

const num = (answer: number, extra: Partial<NumberGap> = {}): NumberGap => ({ gap: "number", answer, ...extra });
const step = (instruction: string, content: Content[], hint: string, explanation: string): Step => ({ instruction, content, hint, explanation });

/** Welche Teile Lücken sind: Kästchen, Ergebnis (Diagonalen samt Überträgen) – sonst stehen die Ziffern da */
interface Gaps { cells?: boolean; diag?: boolean }

/**
 * Gitter zu a · b: Kästchen = Ziffer von b (Zeile) mal Ziffer von a (Spalte) in Zehner/Einer, Diagonalen von rechts unten
 * aufsummiert mit Übertrag. Leere Übertragsfelder als blank-Lücke (verrät nicht, wo ein Übertrag entsteht); die oberste
 * Diagonale bleibt leer, wenn dort 0 herauskäme.
 */
export function latticeOf(a: number, b: number, gaps: Gaps = {}): Lattice {
  const A = String(a).split("").map(Number);
  const B = String(b).split("").map(Number);
  const m = A.length;
  const n = B.length;
  const digit = (value: number, gap: boolean): Cell => (gap ? num(value) : String(value));
  const cells = B.map((y) => A.map((x) => ({ tens: digit(Math.floor((x * y) / 10), !!gaps.cells), ones: digit((x * y) % 10, !!gaps.cells) })));
  const sums = Array.from({ length: m + n }, () => 0);
  B.forEach((y, i) => A.forEach((x, j) => {
    const k = (m - 1 - j) + (n - 1 - i);
    sums[k] += (x * y) % 10;
    sums[k + 1] += Math.floor((x * y) / 10);
  }));
  const diag: Cell[] = [];
  const carries: Cell[] = [];
  let carry = 0;
  for (let k = 0; k < m + n; k++) {
    const total = sums[k] + carry;
    const last = k === m + n - 1;
    carries.push(k === 0 ? null : carry > 0 ? digit(carry, !!gaps.diag) : gaps.diag ? num(0, { blank: true }) : null);
    diag.push(last && total === 0 ? null : digit(total % 10, !!gaps.diag));
    carry = Math.floor(total / 10);
  }
  return { t: "lattice", a, b, cells, diag, carries, verfahren: "mul=gitter" };
}

/** Eingabereihenfolge spaltenweise: je Spalte des Gitters von oben nach unten (Zehner, Einer), dann die Diagonalen */
function byColumns(node: Lattice): [number, number][] {
  const m = node.cells[0].length;
  const out: [number, number][] = [];
  for (let j = 0; j < m; j++) for (let i = 0; i < node.cells.length; i++) out.push([0, (i * m + j) * 2], [0, (i * m + j) * 2 + 1]);
  return out;
}

const HINT_CELLS = "Rechne in jedem Kästchen Zeilenziffer mal Spaltenziffer. Zehner oben links, Einer unten rechts.";
const HINT_DIAG = "Addiere entlang jeder Diagonale, rechts unten beginnen. Ist die Summe 10 oder mehr, wandert der Zehner als Übertrag in die nächste Diagonale.";

const filled = latticeOf(23, 45);
const cellsOnly = latticeOf(47, 36, { cells: true });
const diagOnly = latticeOf(47, 36, { diag: true });
const single = latticeOf(386, 7, { cells: true, diag: true });
const four = latticeOf(2734, 58, { cells: true, diag: true });
const five = latticeOf(37406, 29, { diag: true });
const columns = latticeOf(64, 83, { cells: true });

export const LATTICE_SAMPLE_SPECS: SampleSpec[] = [
  { name: "Gitter: 23 · 45 ausgefüllt", steps: [step("So sieht die Gittermethode aus. Lies das Ergebnis ab.", [filled, { t: "text", parts: ["23 · 45 = ", num(1035)] }], "Lies die Ergebnisziffern von links oben nach rechts unten.", "23 · 45 = 1 035")] },
  { name: "Gitter: Kästchen ausfüllen (47 · 36)", steps: [step("Fülle die Kästchen aus.", [cellsOnly], HINT_CELLS, "3 · 4 = 12, 3 · 7 = 21, 6 · 4 = 24, 6 · 7 = 42")] },
  { name: "Gitter: Diagonalen mit Übertrag (47 · 36)", steps: [step("Addiere entlang der Diagonalen.", [diagOnly], HINT_DIAG, "47 · 36 = 1 692")] },
  { name: "Gitter: einstelliger Faktor (386 · 7)", steps: [step("Rechne 386 · 7 mit der Gittermethode.", [single], HINT_CELLS, "386 · 7 = 2 702")] },
  { name: "Gitter: 4 Stellen (2 734 · 58)", steps: [step("Rechne 2 734 · 58 mit der Gittermethode.", [four], HINT_CELLS, "2 734 · 58 = 158 572")] },
  { name: "Gitter: 5 Stellen, scrollt (37 406 · 29)", steps: [step("Addiere entlang der Diagonalen.", [five], HINT_DIAG, "37 406 · 29 = 1 084 774")] },
  { name: "Gitter: Eingabe spaltenweise (64 · 83)", steps: [step("Fülle die Kästchen Spalte für Spalte aus.", [{ ...columns, entry: byColumns(columns) }], HINT_CELLS, "8 · 6 = 48, 3 · 6 = 18, 8 · 4 = 32, 3 · 4 = 12")] },
];
