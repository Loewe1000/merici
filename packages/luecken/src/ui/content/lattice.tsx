// Gittermethode der schriftlichen Multiplikation (Verfahrenswahl mul=gitter, Knoten "lattice", src/content/types.ts):
// Faktor a oben, Faktor b rechts, je Kästchen eine Diagonale (Zehner oben links, Einer unten rechts), Ergebnisziffern
// links und unten am Ende der Diagonalen, Überträge klein in einem schmalen Streifen zwischen Gitter und Ergebnis.
//
// Eingabe (Ziffernblock springt nach jeder Ziffer weiter, latticeGapOrder): ohne `entry` Kästchen zeilenweise von links
// (Zehner, Einer), dann die Diagonalen von rechts unten (Übertrag, Ergebnisziffer) – dieselbe Reihenfolge wie
// collectGaps (src/content/check.ts). Mit `entry` gilt die Liste [Bereich, Index]:
//   Bereich 0 = Kästchenfeld, Index = (Zeile · Spaltenzahl + Spalte) · 2 + (0 Zehner | 1 Einer)
//   Bereich 1 = Ergebnisziffer diag[Index], Bereich 2 = Übertrag carries[Index].
// Nicht genannte Lücken folgen danach in der Standardreihenfolge.
//
// Handy: Kästchen ≥ 58 px, Dreiecksfelder ≥ 32 px (Trefferfläche ≥ 38 px); was nicht passt (ab etwa 5 Stellen), scrollt waagerecht – mit
// Wischhinweis (ScrollX), bis das Kind einmal gewischt hat. ✗/✓ an den Ergebnisziffern sitzen außen (links bzw. unten),
// nicht über dem Übertragsstreifen.
// Vorlesen: role=table mit Zeilen, Feldnamen mit den Faktorziffern; Linien und Diagonalen sind aria-hidden.
import type { Content, NumberGap } from "../../content/types";
import { NumberField } from "./gaps";
import { clamp, useWidth } from "./geometry";
import { ScrollX } from "./ScrollX";
import "./lattice.css";

type LatticeNode = Extract<Content, { t: "lattice" }>;
type Cell = LatticeNode["diag"][number];

const isGapCell = (cell: Cell | undefined): cell is NumberGap => typeof cell === "object" && cell !== null && cell.gap === "number";
const hasValue = (cell: Cell | undefined) => cell !== null && cell !== undefined && cell !== "";

/** Bereiche der Eingabereihenfolge `entry` */
export const LATTICE_AREA = { cell: 0, diag: 1, carry: 2 } as const;

/** Standardreihenfolge aller Felder (wie collectGaps): Kästchen zeilenweise (Zehner, Einer), dann (Übertrag k, Ziffer k) */
function defaultCells(node: LatticeNode): Cell[] {
  return [
    ...node.cells.flatMap((row) => row.flatMap((cell) => [cell.tens, cell.ones])),
    ...node.diag.flatMap((digit, k) => [node.carries?.[k] ?? null, digit]),
  ];
}

/** Ziffernlücken in der Reihenfolge für „nach jeder Ziffer weiter“ (siehe Kopf der Datei) */
export function latticeGapOrder(node: LatticeNode): NumberGap[] {
  const all = defaultCells(node).filter(isGapCell);
  if (!node.entry?.length) return all;
  const cols = node.cells[0]?.length ?? 0;
  const pick = ([area, index]: [number, number]): Cell | undefined => {
    if (area === LATTICE_AREA.cell) {
      const cell = node.cells[Math.floor(Math.floor(index / 2) / Math.max(1, cols))]?.[Math.floor(index / 2) % Math.max(1, cols)];
      return cell ? (index % 2 === 0 ? cell.tens : cell.ones) : undefined;
    }
    if (area === LATTICE_AREA.diag) return node.diag[index];
    if (area === LATTICE_AREA.carry) return node.carries?.[index];
    return undefined;
  };
  const seen = new Set<NumberGap>();
  const order: NumberGap[] = [];
  for (const item of node.entry) {
    const cell = pick(item);
    if (isGapCell(cell) && !seen.has(cell)) { seen.add(cell); order.push(cell); }
  }
  for (const gap of all) if (!seen.has(gap)) order.push(gap);
  return order;
}

// feste Maße der Ränder (px): Ergebnisziffern, Übertragsstreifen, Faktorziffern
const RES = 40;
const CARRY = 34;
const FACTOR = 26;
const PAD = 2;

/** Ziffer oder Lücke in einem Feld; Text-Ziffern erscheinen wie gedruckt */
function Field({ cell, label, cls }: { cell: Cell | undefined; label: string; cls: string }) {
  if (isGapCell(cell)) return <span className={"lat-field has-gap " + cls}><NumberField gap={cell} variant="cell" label={label} /></span>;
  if (!hasValue(cell)) return null;
  return <span className={"lat-field " + cls}><span aria-hidden="true">{cell as string}</span><span className="visually-hidden">{`${label}: ${cell as string}`}</span></span>;
}

export function LatticeView({ node }: { node: LatticeNode }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const aDigits = String(node.a).split("");
  const bDigits = String(node.b).split("");
  const m = Math.max(1, node.cells[0]?.length ?? aDigits.length);
  const n = Math.max(1, node.cells.length || bDigits.length);
  const withCarries = !!node.carries?.some(hasValue);
  const carry = withCarries ? CARRY : 0;
  const fixed = RES + carry + FACTOR + 2 * PAD + 4; // + Innenabstand von .ct-scroll
  // Kästchen so groß wie möglich, mindestens 58 px (sonst seitlich scrollen), höchstens 72 px; Dreiecksfelder ≥ 32 px (Trefferfläche
  // reicht per Pseudo-Element etwas darüber hinaus, lattice.css)
  const S = Math.floor(clamp((W - fixed) / m, 58, 72));
  const T = Math.max(32, Math.round(S * 0.55));
  const x0 = PAD + RES + carry;
  const y0 = PAD + FACTOR;
  const width = x0 + m * S + FACTOR + PAD;
  const height = y0 + n * S + carry + RES + PAD;
  const stub = withCarries ? CARRY : 12;

  // Diagonale k (k = 0 rechts unten): links neben Zeile i (k = m + n − 1 − i) bzw. unter Spalte j (k = m − 1 − j)
  const leftDiag = (i: number) => m + (n - 1 - i);
  const bottomDiag = (j: number) => m - 1 - j;
  const bLabel = (i: number) => bDigits[i] ?? "?";
  const aLabel = (j: number) => aDigits[j] ?? "?";
  const diagLabel = (k: number) => `Ergebnisziffer der ${k + 1}. Diagonale von rechts unten`;
  const carryLabel = (k: number) => `Übertrag in die ${k + 1}. Diagonale von rechts unten`;

  // Linien: Gitter und Diagonalen x + y = s · S (Gitterkoordinaten), am unteren/linken Ende etwas hinaus verlängert
  const lines: { x1: number; y1: number; x2: number; y2: number; diag?: boolean }[] = [];
  for (let i = 0; i <= n; i++) lines.push({ x1: x0, y1: y0 + i * S, x2: x0 + m * S, y2: y0 + i * S });
  for (let j = 0; j <= m; j++) lines.push({ x1: x0 + j * S, y1: y0, x2: x0 + j * S, y2: y0 + n * S });
  for (let s = 1; s < m + n; s++) {
    const top = s <= m ? [s * S, 0] : [m * S, (s - m) * S];
    const low = s <= n ? [0, s * S] : [(s - n) * S, n * S];
    lines.push({ x1: x0 + top[0], y1: y0 + top[1], x2: x0 + low[0] - stub, y2: y0 + low[1] + stub, diag: true });
  }

  const gridTemplateColumns = [RES, ...(withCarries ? [CARRY] : []), ...Array(m).fill(S), FACTOR].map((v) => v + "px").join(" ");
  const gridTemplateRows = [FACTOR, ...Array(n).fill(S), ...(withCarries ? [CARRY] : []), RES].map((v) => v + "px").join(" ");
  const lead = withCarries ? 2 : 1;
  const empty = (key: string) => <span key={key} role="cell" className="lat-corner" />;

  return (
    <div className="ct-lattice-wrap" ref={ref}>
      <ScrollX>
        <div className="ct-lattice" style={{ width, height, ["--lat-s" as string]: S + "px", ["--lat-t" as string]: T + "px" }}>
          <svg className="lat-lines" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false">
            {lines.map((l, i) => <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} className={l.diag ? "lat-diag" : "lat-rule"} />)}
          </svg>
          <div className="lat-grid" role="table" aria-label={`Gittermethode ${node.a} · ${node.b}`} style={{ gridTemplateColumns, gridTemplateRows, padding: PAD }}>
            <div role="row" style={{ display: "contents" }}>
              {empty("r")}{withCarries && empty("c")}
              {Array.from({ length: m }, (_, j) => <span key={j} role="columnheader" className="lat-factor" aria-label={`Ziffer ${aLabel(j)} von ${node.a}`}>{aLabel(j)}</span>)}
              {/* Ecke oben rechts bleibt leer: ein einzelner Malpunkt wirkte dort wie ein verirrter Punkt (Rechenzeichen steht in der Aufgabe und im Tabellennamen) */}
              {empty("s")}
            </div>
            {Array.from({ length: n }, (_, i) => {
              const k = leftDiag(i);
              return (
                <div key={i} role="row" style={{ display: "contents" }}>
                  <span role="cell" className="lat-res lat-left"><Field cell={node.diag[k]} label={diagLabel(k)} cls="lat-digit" /></span>
                  {withCarries && <span role="cell" className="lat-carry lat-left"><Field cell={node.carries?.[k]} label={carryLabel(k)} cls="lat-small" /></span>}
                  {Array.from({ length: m }, (_, j) => {
                    const cell = node.cells[i]?.[j];
                    const name = `Kästchen ${aLabel(j)} · ${bLabel(i)} (Zeile ${i + 1}, Spalte ${j + 1})`;
                    return (
                      <span key={j} role="cell" className="lat-box">
                        <Field cell={cell?.tens} label={name + ", Zehner"} cls="lat-tri lat-tens" />
                        <Field cell={cell?.ones} label={name + ", Einer"} cls="lat-tri lat-ones" />
                      </span>
                    );
                  })}
                  <span role="rowheader" className="lat-factor" aria-label={`Ziffer ${bLabel(i)} von ${node.b}`}>{bLabel(i)}</span>
                </div>
              );
            })}
            {withCarries && (
              <div role="row" style={{ display: "contents" }}>
                {empty("r")}{empty("c")}
                {Array.from({ length: m }, (_, j) => <span key={j} role="cell" className="lat-carry lat-bottom"><Field cell={node.carries?.[bottomDiag(j)]} label={carryLabel(bottomDiag(j))} cls="lat-small" /></span>)}
                {empty("b")}
              </div>
            )}
            <div role="row" style={{ display: "contents" }}>
              {Array.from({ length: lead }, (_, c) => empty("l" + c))}
              {Array.from({ length: m }, (_, j) => <span key={j} role="cell" className="lat-res lat-bottom"><Field cell={node.diag[bottomDiag(j)]} label={diagLabel(bottomDiag(j))} cls="lat-digit" /></span>)}
              {empty("b")}
            </div>
          </div>
        </div>
      </ScrollX>
    </div>
  );
}
