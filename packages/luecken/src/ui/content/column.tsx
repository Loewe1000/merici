// Schriftliches Rechnen wie im Heft: Ziffern in festen Karo-Spalten, Rechenzeichen links, kleine Übertragszeile,
// Striche unter Zeilen. Lücken sind Einzelziffer-Kästchen; der Ziffernblock springt nach jeder Ziffer weiter
// (Reihenfolge: node.entry vom Schema, sonst columnGapOrder – so, wie man schriftlich rechnet).
// Entbündeln (sub=ae): strike = durchgestrichene Ziffern einer Zeile; Notizzeilen (carry) ÜBER dem Minuenden:
// die obere für die verringerten Ziffern, die untere für die kleine „10“ (Zeile mit „10“ = Zehnerzeile).
import { useContext, useState } from "react";
import type { Content, GapInput, NumberGap, SelectGap } from "../../content/types";
import { ErrorFlag, okFlag, markClass, NumberField, useGap } from "./gaps";
import { GapContext } from "./gapContext";
import { clamp, useWidth } from "./geometry";

type ColumnNode = Extract<Content, { t: "column" }>;
type ColumnRow = ColumnNode["rows"][number];
type Cell = ColumnRow["cells"][number];

const isGapCell = (cell: Cell): cell is NumberGap => typeof cell === "object" && cell !== null;

/** Division mit Nebenrechnungen („:“ in einer Zelle): dort schreibt man von links nach rechts. */
export const isDivision = (node: ColumnNode) => node.rows.some((row) => row.cells.some((cell) => typeof cell === "string" && cell.trim() === ":"));

const firstFilled = (cells: readonly Cell[]) => cells.findIndex((cell) => cell !== null && cell !== "");
const lastFilled = (cells: readonly Cell[]) => {
  for (let i = cells.length - 1; i >= 0; i--) if (cells[i] !== null && cells[i] !== "") return i;
  return -1;
};

/**
 * Art einer Zeile: "main" = große Zeile, "carry" = Übertrag (unten oder oben), "note" = Notizzeile beim Entbündeln.
 * Notizzeilen sind kleine Zeilen über der ersten großen Zeile einer Rechnung mit Durchstreichen (oder verfahren sub=ae).
 * In einer Notizzeile ist jede Zelle mit „10“ die kleine Zehn (links über der Ziffer, die sie bekommt), jede andere eine
 * verringerte Ziffer (mittig über der durchgestrichenen) – zwei Notizzeilen (oben verringert, darunter „10“) oder eine
 * gemischte gehen beide.
 */
export type ColumnRowKind = "main" | "carry" | "note";
export function columnRowKinds(node: ColumnNode): ColumnRowKind[] {
  // Aufbau-Gitter: die Art der Zeile steht im Knoten (note)
  if (node.rows.some((row) => row.note)) return node.rows.map((row) => (row.note === "less" || row.note === "ten" ? "note" : row.carry ? "carry" : "main"));
  const firstMain = node.rows.findIndex((row) => !row.carry);
  const unbundle = /(^|[,;&\s])sub=ae\b/.test(node.verfahren ?? "") || node.rows.some((row) => (row.strike?.length ?? 0) > 0);
  return node.rows.map((row, r) => !row.carry ? "main" : unbundle && (firstMain < 0 || r < firstMain) ? "note" : "carry");
}
const isTenCell = (cell: Cell | undefined) => (typeof cell === "string" && cell.trim() === "10") || (cell !== undefined && isGapCell(cell) && (cell.answer === 10 || cell.stamp !== undefined));
const isEmpty = (cell: Cell | undefined) => cell === undefined || cell === null || cell === "";

/**
 * Reihenfolge der Ziffernlücken für „nach jeder Ziffer weiter“ – so, wie man schriftlich rechnet:
 * - node.entry (vom Schema berechnet, [Zeile, Spalte in cells]) hat Vorrang; nicht genannte Lücken folgen danach
 *   in der Standardreihenfolge (Sicherheitsnetz, damit kein Feld unerreichbar wird).
 * - Addition/Subtraktion/Multiplikation: jede Zeile von RECHTS nach links; eine Übertragszeile direkt über einer
 *   Zeile wird spaltenweise mit ihr verzahnt (Ergebnisziffer, Übertrag der nächsten Spalte, deren Ergebnis …).
 * - Division: Zeilen von links nach rechts (Quotient und Nebenrechnungen schreibt man in Leserichtung). Hat die
 *   Rechnung genau zwei Nebenrechnungs-Zeilen je Quotienten-Lücke (Produkt, Differenz), wird verzahnt:
 *   Quotientenziffer → Produkt → Differenz → nächste Quotientenziffer …
 */
export function columnGapOrder(node: ColumnNode): NumberGap[] {
  const fallback = defaultGapOrder(node);
  if (!node.entry?.length) return fallback.filter((gap) => gap.stamp === undefined);
  const seen = new Set<NumberGap>();
  const order: NumberGap[] = [];
  for (const [r, c] of node.entry) {
    const cell = node.rows[r]?.cells[c];
    if (cell !== undefined && isGapCell(cell) && !seen.has(cell)) { seen.add(cell); order.push(cell); }
  }
  for (const gap of fallback) if (!seen.has(gap)) order.push(gap);
  // Stempel (kleine „10“ beim Entbündeln) werden durch Tippen auf die Ziffer geschaltet, nie über den Ziffernblock
  return order.filter((gap) => gap.stamp === undefined);
}

function defaultGapOrder(node: ColumnNode): NumberGap[] {
  const rowGaps = (row: ColumnRow) => row.cells.filter(isGapCell);
  if (isDivision(node)) {
    const [head, ...rest] = node.rows;
    const quotient = head ? rowGaps(head) : [];
    if (quotient.length > 0 && rest.length === 2 * quotient.length && !rest.some((row) => row.carry)) {
      return quotient.flatMap((gap, i) => [gap, ...rowGaps(rest[2 * i]), ...rowGaps(rest[2 * i + 1])]);
    }
    return node.rows.flatMap(rowGaps);
  }
  const order: NumberGap[] = [];
  let carries: ColumnNode["rows"] = [];
  const flush = (main: ColumnRow | null) => {
    const rows = main ? [...carries, main] : carries;
    const width = Math.max(0, ...rows.map((row) => row.cells.length));
    for (let col = width - 1; col >= 0; col--) {
      for (const row of rows) { const cell = row.cells[col]; if (isGapCell(cell)) order.push(cell); }
    }
    carries = [];
  };
  for (const row of node.rows) {
    if (row.carry) carries = [...carries, row];
    else flush(row);
  }
  if (carries.length) flush(null);
  return order;
}

const PLACES = ["Einern", "Zehnern", "Hundertern", "Tausendern", "Zehntausendern", "Hunderttausendern", "Millionen"];

// ---------------------------------------------------------------------------
// Entbündeln im Aufbau-Gitter: Tipp auf eine Ziffer des Minuenden stempelt die kleine „10“ (Stempel-Notizfeld in der Zeile stampBy)
// und springt zum Notizfeld „verringert“ der Nachbarspalte links; ist dieses Notizfeld gefüllt, wird die Ziffer darunter
// durchgestrichen (aus der Eingabe abgeleitet, Zeile strikeBy). Nichts davon wird je geprüft.

const NO_GAP: NumberGap = { gap: "number", answer: 0, free: true };
const EMPTY_NUMBER = { kind: "number", text: "" } as Extract<GapInput, { kind: "number" }>;
const filled = (input: GapInput | undefined) => input?.kind === "number" && input.text.trim() !== "";

/** Stempel-Zelle (kleine „10“ links über der Ziffer): zeigt den Stempel; Antippen nimmt ihn zurück */
function StampMark({ gap, label }: { gap: NumberGap; label: string }) {
  const view = useGap(gap, EMPTY_NUMBER);
  const own = filled(view.input);
  const solution = view.mode === "solution";
  const sample = solution && gap.sample !== undefined;
  // im Lösungsmodus: Muster zeigen; die eigene andere Notiz bleibt durchgestrichen sichtbar
  const wrongOwn = solution && own && gap.sample === undefined;
  const shown = sample || (own && !solution) || wrongOwn;
  if (!shown) return <span className="stamp-mark" aria-hidden="true" />;
  const text = <span className={"stamp-text" + (wrongOwn ? " struck-own" : "")}>{gap.stamp}</span>;
  if (view.editable && own) {
    return <button type="button" className="stamp-mark on" aria-label={label + ", antippen zum Entfernen"} onClick={() => view.set({ kind: "number", text: "" })} data-keep-enter>{text}</button>;
  }
  return <span className="stamp-mark on" role="img" aria-label={label}>{text}</span>;
}

/**
 * Ziffer des Minuenden im Aufbau-Gitter: antippbar (Stempel schalten) und durchgestrichen, wenn darüber eine verringerte Ziffer steht.
 */
function DigitCell({ digit, cls, label, stamp, less, neighbor }: { digit: string; cls: string[]; label: string; stamp?: NumberGap; less?: NumberGap; neighbor?: NumberGap }) {
  const stampView = useGap(stamp ?? NO_GAP, EMPTY_NUMBER);
  const lessView = useGap(less ?? NO_GAP, EMPTY_NUMBER);
  const neighborView = useGap(neighbor ?? NO_GAP, EMPTY_NUMBER);
  const struck = !!less && (filled(lessView.input) || (lessView.mode === "solution" && less.sample !== undefined));
  const on = filled(stampView.input);
  const tappable = !!stamp && stampView.editable;
  const classes = [...cls, ...(struck ? ["struck"] : []), ...(tappable ? ["stampable"] : []), ...(on ? ["stamped"] : [])];
  if (!tappable) {
    return struck
      ? <span role="cell" className={classes.join(" ")} aria-label={`${digit}, durchgestrichen`}><span className="col-digit" aria-hidden="true">{digit}</span></span>
      : <span role="cell" className={classes.join(" ")}>{digit}</span>;
  }
  const toggle = () => {
    stampView.set({ kind: "number", text: on ? "" : stamp!.stamp ?? "10" });
    if (!on && neighbor) neighborView.activate();
  };
  return (
    <span role="cell" className={classes.join(" ")}>
      <button type="button" className="col-digit col-digit-btn" onClick={toggle} aria-pressed={on} aria-label={`${label}${struck ? ", durchgestrichen" : ""}${on ? ", entbündelt (kleine 10 steht davor)" : ", antippen zum Entbündeln"}`} data-keep-enter>{digit}</button>
    </span>
  );
}


// ---------------------------------------------------------------------------
// Division im Aufbau-Gitter (column.build + follow "div"): Das Gitter wächst Zeile für Zeile. Zeilen mit step = k (Teilrechnung k)
// erscheinen erst durch die Eingabe: sobald mehr als k Ergebnisfelder beschrieben sind, die Zeile davor begonnen ist, das Kind sie
// mit „＋ nächste Zeile“ öffnet – oder wenn in ihr schon etwas steht bzw. ein Feld von ihr aktiv ist. Die Ergebnisfelder (grow)
// erscheinen eins nach dem anderen, hinten steht immer ein Reservefeld. Ohne Eingabe-Kontext (reine Anzeige) ist alles sichtbar.

interface Reveal {
  rowShown: (r: number) => boolean;
  /** Zelle der Kopfzeile, die noch nicht erscheint */
  cellHidden: (r: number, c: number) => boolean;
  more: (() => void) | null;
  /** Multiplikation: Ziffer q des zweiten Faktors angetippt → ihre Zeile erscheint, das Feld ganz rechts ist aktiv */
  openStep: ((step: number) => void) | null;
}

/**
 * Multiplikation im Aufbau-Gitter (follow "mul"): Zeilen mit step = q (Merkzahlen und Teilprodukt der Ziffer q von b) erscheinen durch die
 * Eingabe: die nächste, sobald die davor begonnen ist (Zeilen ohne Inhalt, z. B. für eine 0, werden übersprungen), durch Antippen der
 * Ziffer von b oder „＋ nächste Zeile“. Stufe 1 (Teilprodukte geprüft) startet mit der ersten Zeile.
 */
function useReveal(node: ColumnNode): Reveal | null {
  const state = useContext(GapContext);
  const [manual, setManual] = useState(0);
  const [tapped, setTapped] = useState<readonly number[]>([]);
  const mul = node.follow === "mul";
  const growing = !!node.build && (node.follow === "div" || mul) && node.rows.some((row) => row.step !== undefined);
  if (!growing || !state) return null;
  const text = (cell: Cell | undefined) => {
    if (!cell || !isGapCell(cell)) return "";
    const index = state.indexOf(cell);
    const input = index >= 0 ? state.inputs[index] : undefined;
    return input?.kind === "number" ? input.text.trim() : "";
  };
  const editing = state.mode === "edit" && !state.review;
  const activeIn = (cells: readonly Cell[]) => editing && state.active !== null && cells.some((cell) => cell && isGapCell(cell) && state.indexOf(cell) === state.active);
  const head = node.rows[0];
  const [qFrom, qTo] = head.quotient ?? [0, 0];
  const typedQ = head.cells.slice(qFrom, qTo).filter((cell) => text(cell) !== "").length;
  const started = (row: ColumnRow) => row.cells.some((cell) => text(cell) !== "");
  const startedMax = node.rows.reduce((max, row) => (row.step !== undefined && started(row) ? Math.max(max, row.step) : max), -1);
  const hasContent = (row: ColumnRow) => row.cells.some((cell) => !!cell && isGapCell(cell) && ((!cell.free && !cell.blank) || (cell.free && cell.sample !== undefined)));
  // Multiplikation: Schritte, deren Zeilen nichts zu schreiben haben (Ziffer 0), erscheinen nur, wenn das Kind sie antippt
  const skippable = (step: number) => !node.rows.some((row) => row.step === step && hasContent(row));
  const steps = [...new Set(node.rows.map((row) => row.step).filter((step): step is number => step !== undefined))].sort((x, y) => x - y);
  const guided = mul && node.rows.some((row) => row.note === "teil" && row.cells.some((cell) => !!cell && isGapCell(cell) && !cell.free && !cell.blank));
  // Ergebnis in einem eigenen Feld außerhalb des Gitters (Dezimalzahlen): die erste Teilrechnung steht von Anfang an da
  const open = mul ? Math.max(guided ? 1 : 0, manual) : Math.max(head.quotient ? typedQ : 1, manual);
  let needed = startedMax + 1;
  if (mul) while (steps.includes(needed) && skippable(needed)) needed++;
  const rowShown = (r: number): boolean => {
    const row = node.rows[r];
    if (row.step === undefined) return true;
    if (started(row) || activeIn(row.cells)) return true;
    if (state.mode === "solution") return hasContent(row);
    if (!editing) return false;
    if (mul) return tapped.includes(row.step) || (!skippable(row.step) && (row.step < open || (startedMax >= 0 && row.step <= needed)));
    return row.step < open || (startedMax >= 0 && row.step <= startedMax + 1);
  };
  const cellHidden = (r: number, c: number): boolean => {
    const row = node.rows[r];
    const range = row.grow?.find(([from, to]) => c >= from && c < to);
    if (!range) return false;
    const cell = row.cells[c];
    if (!cell || !isGapCell(cell) || text(cell) !== "" || activeIn([cell])) return false;
    if (!editing) return !!cell.blank;
    return c !== range[0] && text(row.cells[c - 1]) === "";
  };
  const hidden = node.rows.map((_, r) => r).filter((r) => node.rows[r].step !== undefined && !rowShown(r) && (!mul || !skippable(node.rows[r].step ?? 0)));
  // Multiplikation: „＋ nächste Zeile“ ist nur ein Sicherheitsnetz und erscheint erst, wenn das Kind eine Zeile angefangen oder geöffnet hat
  const moreOk = !mul || guided || manual > 0 || tapped.length > 0 || startedMax >= 0;
  const more = editing && hidden.length > 0 && moreOk ? () => setManual(Math.min(...hidden.map((r) => node.rows[r].step ?? 0)) + 1) : null;
  const openStep = mul && editing ? (step: number) => {
    setTapped((list) => (list.includes(step) ? list : [...list, step]));
    const row = node.rows.find((item) => item.step === step && item.note === "teil");
    const target = row ? [...row.cells].reverse().find((cell): cell is NumberGap => !!cell && isGapCell(cell) && !cell.blank) : undefined;
    if (target) state.activate(state.indexOf(target));
  } : null;
  return { rowShown, cellHidden, more, openStep };
}

export function ColumnView({ node }: { node: ColumnNode }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const reveal = useReveal(node);
  const division = isDivision(node);
  const hasOp = !division && node.rows.some((row) => row.op);
  const offset = hasOp || division ? 1 : 0;
  // Division im Aufbau-Gitter: Zeichenspalte links für das „−“ (ein eigenes Kästchen); alle Kästchen gleich groß wie das Karoraster
  const narrowOp = division && !!node.build;
  // Breite einer Zeile; im Aufbau-Gitter zählen leere Zellen hinten nicht (die Zeilen darunter sind so breit wie der Kopf angelegt)
  const widthOf = (row: ColumnRow) => (narrowOp ? lastFilled(row.cells) + 1 : row.cells.length);
  const cols = Math.max(1, ...node.rows.map(widthOf));
  // Handy: Wäre die Kopfzeile breiter als der Platz (Kästchen ab 34 px), steht das Ergebnis („= …“, ggf. „R …“) in einer zweiten Zeile
  // darunter – so rutscht beim Tippen nie der Anfang der Aufgabe aus dem Bild.
  const eqAt = narrowOp ? node.rows[0].cells.indexOf("=") : -1;
  const wrap = narrowOp && eqAt > 0 && W > 0 && (W - 12) / (cols + offset) < 34;
  const colsStatic = wrap ? Math.max(eqAt, node.rows[0].cells.length - eqAt, ...node.rows.slice(1).map(widthOf)) : cols;
  const totalCols = colsStatic + offset;
  /** Zeilenteile (meist einer, bei umbrochener Kopfzeile zwei): angezeigte Zellen und ihre ursprüngliche Spalte. Was (noch) nicht erscheint, fällt weg. */
  const partsOf = (row: ColumnRow, r: number): { cells: Cell[]; orig: number[] }[] => {
    const orig = row.cells.map((_, c) => c).filter((c) => c < widthOf(row) && (!reveal || !reveal.cellHidden(r, c)));
    const cells = orig.map((c) => row.cells[c]);
    if (wrap && r === 0) {
      const k = orig.findIndex((c) => c >= eqAt);
      return k < 0 ? [{ cells, orig }] : [{ cells: cells.slice(0, k), orig: orig.slice(0, k) }, { cells: cells.slice(k), orig: orig.slice(k) }];
    }
    return [{ cells, orig }];
  };
  const colsNow = reveal || wrap ? Math.max(1, ...node.rows.map((row, r) => (!reveal || reveal.rowShown(r) ? Math.max(0, ...partsOf(row, r).map((part) => part.cells.length)) : 0))) + offset : totalCols;
  // Kästchen so groß wie möglich (gut antippbar), höchstens 52 px; auf dem Handy lieber etwas kleiner als seitlich scrollen
  // (Division im Aufbau-Gitter: ist es unter 34 px, bricht das Ergebnis um, siehe wrap)
  const size = Math.floor(clamp((W - 12) / totalCols, 30, 52));

  /** Division: Minuszeichen direkt vor die Zahl der Nebenrechnung, sonst in die Zeichenspalte ganz links */
  const opColumn = (cells: readonly Cell[]) => {
    if (!division) return 0;
    const first = firstFilled(cells);
    return first <= 0 ? 0 : first - 1 + offset;
  };

  /** Ausdehnung eines Strichs unter Zeile i (Division: nur so breit wie die Nebenrechnung) */
  const ruleSpan = (index: number): [number, number] => {
    if (!division) return [0, totalCols - 1];
    const rows = [node.rows[index], node.rows[index + 1]].filter((row) => row && firstFilled(row.cells) >= 0);
    if (!rows.length) return [0, totalCols - 1];
    const starts = rows.map((row) => {
      const first = firstFilled(row.cells);
      return row.op ? opColumn(row.cells) : first + offset;
    }).filter((value) => value >= 0);
    const ends = rows.map((row) => lastFilled(row.cells) + offset).filter((value) => value >= 0);
    return [Math.min(...starts), Math.max(...ends)];
  };

  const kinds = columnRowKinds(node);
  const dotAt = node.follow === "mul" ? node.rows[0].cells.indexOf("·") : -1;
  // Stellenwert-Namen nur bei Addition/Subtraktion (rechtsbündig, ohne „·“/„:“ in den Zellen)
  const plainAddSub = !division && hasOp && !node.rows.some((row) => row.cells.some((cell) => typeof cell === "string" && /[·×=]/.test(cell)));
  const place = (col: number) => plainAddSub ? PLACES[cols - 1 - col] : undefined;
  /** Multiplikation im Aufbau-Gitter: Feldnamen mit Teilprodukt und Stelle */
  const mulLabel = (row: number, col: number): string => {
    const info = node.rows[row];
    const head = node.rows[0].cells;
    const dot = head.indexOf("·");
    const fromRight = (end: number) => end - col + 1;
    if (info.step !== undefined) {
      const end = dot + 1 + info.step + 0;
      return info.note === "merk" ? `Merkzahl beim ${info.step + 1}. Teilprodukt, Stelle ${fromRight(end)} von rechts` : `${info.step + 1}. Teilprodukt (Ziffer ${head[end]} von ${head.slice(dot + 1).join("")}), Stelle ${fromRight(end)} von rechts`;
    }
    if (info.note === "carry") return `Übertrag, Stelle ${head.length - col} von rechts`;
    return `Ergebnis, Stelle ${head.length - col} von rechts`;
  };
  const gapLabel = (row: number, col: number) => {
    if (node.follow === "mul") return mulLabel(row, col);
    const where = place(col);
    switch (kinds[row]) {
      case "note": return isTenCell(node.rows[row].cells[col])
        ? (where ? `Entbündelte 10 über den ${where}` : `Entbündelte 10 in Spalte ${col + 1}`)
        : (where ? `Verringerte Ziffer über den ${where}` : `Verringerte Ziffer in Spalte ${col + 1}`);
      case "carry": return where ? `Übertrag bei den ${where}` : `Übertrag in Zeile ${row + 1}, Spalte ${col + 1}`;
      default: {
        // Division im Aufbau-Gitter: Ergebnis, Rest und die Zeilen der Teilrechnungen
        if (reveal) {
          const info = node.rows[row];
          const lead = node.rows[0].cells[0] === null ? 1 : 0;
          if (row === 0) {
            const [qFrom, qTo] = info.quotient ?? [0, 0];
            return col >= qFrom && col < qTo ? `Ergebnis, Stelle ${col - qFrom + 1}` : `Rest, Stelle ${col - (node.rows[0].cells.indexOf("R") + 1) + 1}`;
          }
          return `${info.note === "prod" ? "Produkt" : "Rest mit heruntergeholter Ziffer"} der Teilrechnung ${(info.step ?? 0) + 1}, Spalte ${col - lead + 1}`;
        }
        return `Ziffer in Zeile ${row + 1}, Spalte ${col + 1}`;
      }
    }
  };

  return (
    <>
    <div className="ct-column-wrap ct-scroll" ref={ref}>
      <div
        className={"ct-column" + (division ? " division" : "")}
        role="table"
        aria-label="Schriftliche Rechnung"
        style={{ gridTemplateColumns: `repeat(${colsNow}, ${size}px)`, ["--cell" as string]: size + "px" }}
      >
        {node.rows.map((row, r) => {
          if (reveal && !reveal.rowShown(r)) return null;
          const ruled = node.rules.includes(r);
          const [from, to] = ruled ? ruleSpan(r) : [-1, -1];
          const opAt = row.op ? opColumn(row.cells) : -1;
          return partsOf(row, r).map((part, partIndex) => {
          const rowCells = part.cells;
          const origCol = part.orig;
          const cells: (Cell | { op: string })[] = Array.from({ length: colsNow }, (_, c) => {
            if (c === opAt && row.op) return { op: row.op };
            const cell = rowCells[c - offset];
            return c - offset >= 0 ? cell ?? null : null;
          });
          return (
            <div key={`${r}-${partIndex}`} role="row" className={"col-row" + (row.carry ? " carry" : "")} style={{ display: "contents" }}>
              {cells.map((cell, c) => {
                const cls = ["col-cell"];
                const kind = kinds[r];
                const struck = !!row.strike?.includes(c - offset);
                if (ruled && c >= from && c <= to) cls.push("ruled");
                if (row.carry) cls.push("carry");
                if (kind === "note" && c - offset >= 0) {
                  const own = row.cells[c - offset];
                  cls.push("note", isTenCell(own) ? "note-ten" : "note-less");
                  // verringerte Ziffer rückt dicht über die durchgestrichene, wenn die Notizzeile darunter dort frei ist
                  const below = kinds[r + 1] === "note" ? node.rows[r + 1].cells[c - offset] : null;
                  if (!node.build && !isTenCell(own) && !isEmpty(own) && kinds[r + 1] === "note" && isEmpty(below)) cls.push("drop");
                }
                if (struck) cls.push("struck");
                if (cell !== null && typeof cell === "object" && "op" in cell) {
                  cls.push("op");
                  return <span key={c} role="cell" className={cls.join(" ")}>{cell.op}</span>;
                }
                // Aufbau-Gitter beim Entbündeln: Stempel „10“ und antippbare, ableitend durchgestrichene Ziffer des Minuenden
                if (isGapCell(cell) && cell.stamp !== undefined) {
                  return <span key={c} role="cell" className={cls.join(" ")}><StampMark gap={cell} label={(place(c - offset) ? `Kleine 10 über den ${place(c - offset)}` : `Kleine 10 in Spalte ${c - offset + 1}`)} /></span>;
                }
                // Multiplikation im Aufbau-Gitter: Tipp auf eine Ziffer des zweiten Faktors öffnet ihre Teilprodukt-Zeile
                if (reveal?.openStep && r === 0 && typeof cell === "string" && /^\d$/.test(cell) && (origCol[c - offset] ?? -1) > dotAt) {
                  const q = origCol[c - offset] - dotAt - 1;
                  if (node.rows.some((item) => item.step === q)) {
                    return (
                      <span key={c} role="cell" className={cls.join(" ") + " stampable"}>
                        <button type="button" className="col-digit col-digit-btn" onClick={() => reveal.openStep?.(q)} aria-label={`Ziffer ${cell} des zweiten Faktors, antippen für das Teilprodukt`} data-keep-enter>{cell}</button>
                      </span>
                    );
                  }
                }
                if (typeof cell === "string" && /^\d$/.test(cell) && (row.stampBy !== undefined || row.strikeBy !== undefined)) {
                  const col = c - offset;
                  const stamp = row.stampBy !== undefined ? node.rows[row.stampBy]?.cells[col] : undefined;
                  const lessCell = row.strikeBy !== undefined ? node.rows[row.strikeBy]?.cells[col] : undefined;
                  // Notizfeld „verringert“ in der Nachbarspalte links (nächste Ziffernspalte; das Komma wird übersprungen)
                  let neighbor: NumberGap | undefined;
                  if (row.strikeBy !== undefined) for (let left = col - 1; left >= 0 && !neighbor; left--) { const candidate = node.rows[row.strikeBy].cells[left]; if (isGapCell(candidate ?? null)) neighbor = candidate as NumberGap; }
                  return <DigitCell key={c} digit={cell} cls={cls} label={`Obere Ziffer ${cell}${place(col) ? " bei den " + place(col) : ""}`}
                    stamp={stamp && isGapCell(stamp) ? stamp : undefined} less={lessCell && isGapCell(lessCell) ? lessCell : undefined} neighbor={neighbor} />;
                }
                if (isGapCell(cell)) {
                  cls.push("has-gap");
                  return (
                    <span key={c} role="cell" className={cls.join(" ")}>
                      <NumberField gap={cell} variant={row.carry ? "carry" : "cell"} label={gapLabel(r, origCol[c - offset] ?? c - offset) + (struck ? ", durchgestrichen" : "")} />
                    </span>
                  );
                }
                const text = cell ?? "";
                if (/^[:=·×+−-]$/.test(text.trim())) cls.push("sign");
                if (struck && text.trim()) return <span key={c} role="cell" className={cls.join(" ")} aria-label={`${text.trim()}, durchgestrichen`}><span className="col-digit" aria-hidden="true">{text}</span></span>;
                return <span key={c} role="cell" className={cls.join(" ")}>{text}</span>;
              })}
            </div>
          );
          });
        })}
      </div>
    </div>
    {reveal?.more && <button type="button" className="col-more" onClick={reveal.more} data-keep-enter>＋ nächste Zeile</button>}
    </>
  );
}

// ---------------------------------------------------------------------------
// Kreuzzahlrätsel: je Kästchen ein Zeichen; Ziffern über den Ziffernblock (springt weiter), Vorzeichen/Komma durch
// Antippen (wechselt die Optionen der SelectGap).

type CrossNode = Extract<Content, { t: "crossnumber" }>;
type CrossCell = CrossNode["cells"][number][number];

function CycleField({ gap }: { gap: SelectGap }) {
  const view = useGap(gap, { kind: "select", index: null } as Extract<GapInput, { kind: "select" }>);
  const chosen = view.input.index;
  const showSolution = view.mode === "solution" && !view.ownCorrect;
  const shown = showSolution ? gap.options[gap.answer] : chosen === null ? "" : gap.options[chosen];
  return (
    <button
      type="button"
      className={"gap-number v-cell cross-cycle" + markClass(view) + (view.editable ? " is-editable" : "")}
      disabled={!view.editable}
      onClick={() => view.set({ kind: "select", index: chosen === null ? 0 : (chosen + 1) % gap.options.length })}
      aria-label={`Zeichen wählen (${gap.options.join(" oder ")})${chosen !== null ? ", gewählt: " + gap.options[chosen] : ""}`}
      data-gap={view.index}
      data-keep-enter
    >
      {showSolution && chosen !== null && <s className="gap-own">{gap.options[chosen]}</s>}
      <span className="gap-value">{shown}</span>
      <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} />
    </button>
  );
}

export function CrossNumberView({ node }: { node: CrossNode }) {
  const cols = Math.max(...node.cells.map((row) => row.length));
  const numberAt = new Map((node.numbers ?? []).map((item) => [item.at[0] + "," + item.at[1], item.n]));
  const cell = (value: CrossCell, r: number, c: number) => {
    const n = numberAt.get(r + "," + c);
    const cls = "cross-cell" + (value === null ? " black" : "");
    return (
      <div key={c} className={cls} style={{ gridRow: r + 1, gridColumn: c + 1 }}>
        {n !== undefined && <span className="cross-num" aria-hidden="true">{n}</span>}
        {value === null ? null
          : typeof value === "string" ? <span className="cross-given">{value}</span>
          : value.gap === "select" ? <CycleField gap={value} />
          : <NumberField gap={value} variant="cell" label={n !== undefined ? `Eintrag ${n}` : undefined} />}
      </div>
    );
  };
  return (
    <div className="ct-cross">
      <div className="ct-scroll cross-scroll">
        <div className="cross-grid" style={{ gridTemplateColumns: `repeat(${cols}, var(--cell))`, ["--cell" as string]: `max(32px, min(50px, calc((100cqw - 8px) / ${cols})))` }} role="group" aria-label="Kreuzzahlrätsel">
          {node.cells.map((row, r) => row.map((value, c) => cell(value, r, c)))}
        </div>
      </div>
      {(node.across?.length || node.down?.length) ? (
        <div className="cross-clues">
          {node.across?.length ? <div><strong>Waagerecht</strong><ul>{node.across.map((clue, i) => <li key={i}>{clue}</li>)}</ul></div> : null}
          {node.down?.length ? <div><strong>Senkrecht</strong><ul>{node.down.map((clue, i) => <li key={i}>{clue}</li>)}</ul></div> : null}
        </div>
      ) : null}
    </div>
  );
}
