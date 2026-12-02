// Klasse 6 · Kapitel 5 Symmetrie (5.1 Achsensymmetrie, Streifzug Symmetrieachsen konstruieren,
// 5.2 Punktsymmetrie, 5.3 Drehsymmetrie, 5.4 Symmetrie im Raum).
// Siehe docs/AUFGABEN-LEITFADEN.md.
//
// Alle Symmetrie-Eigenschaften der gezeigten Figuren werden berechnet (util-f6-k5.ts), nicht behauptet:
// Achsen, Drehwinkel und Punktsymmetrie ergeben sich aus der Figur selbst. Spiegelachsen und Drehzentren sind
// eingezeichnet, Hilfslinien zur Lösung nie.

import type { BlockDef, ConstrContent, ConstrElem, Content, FigureItem, GridPointGap, Inline, Level, Pt, Rng, SelectGap as SelectGapT, Step, Task, WorkedLine } from "../types";
import { choice, mistake, num, pick, randInt, sample, sel, shuffle, sortContent, step, text } from "./util-k1a";
import { arrange, clipLine, segmentsTouch, viewItems, views, voxelOccluded, type Sub } from "./util-k3";
import {
  axisAngles, cellKey, cellSet, cellsBox, connected, isAxisSym, isPointSym, isRotSym, layout, letterShape, mapCell, mapShape,
  motifCells, normCells, pix, normShape, pickClaims, planeRect, randomBlob, reflectAt, regularPoly, rotateAt, rotated, rotationAngles, rpt, shapeBox,
  shapeItems, starPoly, uniqCells, BIG_MOTIFS, SMALL_MOTIFS, bodyDrawing, buildingDrawing, setKavalier,
  type Body, type Cell, type Claim, type Plane3, type Shape, type V3,
} from "./util-f6-k5";
import { completeF6Blocks } from "./util-f6-explain";
import { keyLike } from "@schule/luecken/src/content/helpers";
import { constrCards } from "@schule/luecken/src/content/constr";

type Draft = Omit<Task, "blockId" | "level" | "key">;

const RF = ["richtig", "falsch"];
const ABC = ["A", "B", "C", "D", "E", "F"];
const fig = (width: number, height: number, items: FigureItem[], grid = true): Content => ({ t: "figure", width: Math.ceil(width), height: Math.ceil(height), grid, items });
type GpMistake = { at: Pt; message: string; why?: string; rule?: string; next?: string; tag?: string; short?: string; row?: number };
const samePt = (a: Pt, b: Pt) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
/** Punkt setzen; mistakes = typische falsche Lagen (gezielte Rückmeldung), nie die Lösung oder eine gleichwertige Lage */
const gp = (label: string, answer: Pt, accept?: Pt[], mistakes?: GpMistake[]): GridPointGap => {
  const gap: GridPointGap = accept?.length ? { gap: "gridpoint", label, answer, accept } : { gap: "gridpoint", label, answer };
  const list: GpMistake[] = [];
  for (const m of mistakes ?? []) if (!samePt(m.at, answer) && !(accept ?? []).some((a) => samePt(a, m.at)) && !list.some((x) => samePt(x.at, m.at))) list.push({ ...m, at: rpt(m.at) });
  if (list.length) gap.mistakes = list;
  return gap;
};
/** Zahlenfehler mit eigener Ursache (why/tag/next/row) – wie mistake(), nur ausführlicher */
const mistakeD = (value: number, message: string, extra: { why?: string; rule?: string; next?: string; tag?: string; short?: string; row?: number } = {}) => ({ ...mistake(value, message), ...extra });
type ChoiceNode = Extract<Content, { t: "choice" }>;
/**
 * Gezielte Karten je Option: msg liefert die Meldung, wenn die Option (falsch) mitgewählt wurde bzw. – bei Mehrfachauswahl und
 * richtiger Option – wenn sie vergessen wurde. Ohne Meldung bleibt die allgemeine Karte.
 */
type CardExtra = { why?: string; rule?: string; next?: string; tag?: string; short?: string; row?: number };
function withCards(node: Content, msg: (option: string, index: number, correct: boolean) => string | undefined, extra?: (option: string, index: number, correct: boolean) => CardExtra | undefined): Content {
  const c = node as ChoiceNode;
  const mistakes = c.options.flatMap((option, index) => {
    const correct = c.answer.includes(index);
    if (correct && !c.multiple) return [];
    const message = msg(option, index, correct);
    return message ? [{ option: index, message, ...(extra?.(option, index, correct) ?? {}) }] : [];
  });
  return mistakes.length ? { ...c, mistakes } : c;
}
/** Wahrheitswert-Zeile: bei falscher Wahl kommt die Begründung der Aussage (ohne die Wörter „richtig“/„falsch“) */
const rfSelect = (c: Claim, row: number) => {
  const reason = c.ok ? c.whyOk : c.why;
  const gap = sel(RF, c.ok ? 0 : 1);
  return reason ? { ...gap, mistakes: [{ option: c.ok ? 1 : 0, message: reason, row }] } : gap;
};
const pr = (s: string) => s + "′";
/** Auswahl mit fester Reihenfolge (Namen, Nummern, Ansichten): nicht mischen */
const inOrder = (options: string[], correct: string[], multiple = true): Content => ({ t: "choice", options, answer: correct.map((c) => options.indexOf(c)), multiple });
const pr2 = (s: string) => s + "″";
const list = (items: string[]) => (items.length <= 1 ? items.join("") : items.slice(0, -1).join(", ") + " und " + items[items.length - 1]);

/** Weg auf dem Kästchenpapier in Worten (y nach unten) */
function moves(dx: number, dy: number): string {
  const parts: string[] = [];
  const f = (v: number) => String(Math.abs(v)).replace(".", ",");
  if (dx) parts.push(`${f(dx)} nach ${dx > 0 ? "rechts" : "links"}`);
  if (dy) parts.push(`${f(dy)} nach ${dy > 0 ? "unten" : "oben"}`);
  return parts.join(", ") || "0";
}
/** Weg im Koordinatensystem in Worten (y nach oben) */
const movesMath = (dx: number, dy: number) => moves(dx, -dy);

function axisWord(angles: number[]): string {
  if (angles.length > 1) return `${angles.length} Achsen`;
  const a = angles[0];
  return a === 0 ? "waagerechte Achse" : a === 90 ? "senkrechte Achse" : "schräge Achse";
}

/** Lattice-Vieleck: Punkte gegen den Uhrzeigersinn um den Schwerpunkt sortiert */
function orderAround(points: Pt[]): Pt[] {
  const c: Pt = [points.reduce((a, p) => a + p[0], 0) / points.length, points.reduce((a, p) => a + p[1], 0) / points.length];
  return [...points].sort((p, q) => Math.atan2(p[1] - c[1], p[0] - c[0]) - Math.atan2(q[1] - c[1], q[0] - c[0]));
}
const area2 = (pts: Pt[]) => Math.abs(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0));
function collinear3(pts: Pt[]): boolean {
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) for (let k = j + 1; k < pts.length; k++) {
    const [a, b, c] = [pts[i], pts[j], pts[k]];
    if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) === 0) return true;
  }
  return false;
}
/** konvex (alle Kreuzprodukte gleiches Vorzeichen) */
function convex(pts: Pt[]): boolean {
  let sign = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], c = pts[(i + 2) % pts.length];
    const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (cr === 0) return false;
    if (!sign) sign = Math.sign(cr);
    else if (Math.sign(cr) !== sign) return false;
  }
  return true;
}
/** kleinster Innenwinkel eines Vielecks in Grad (keine zu spitzen, „dünnen“ Figuren) */
function minAngle(pts: Pt[]): number {
  let m = 180;
  pts.forEach((p, i) => {
    const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length];
    const u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]];
    const c = (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]));
    m = Math.min(m, (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI);
  });
  return m;
}
/** größter Innenwinkel eines konvexen Vielecks (Summe (n−2)·180 minus die übrigen … einfacher direkt) */
function maxAngle(pts: Pt[]): number {
  let m = 0;
  pts.forEach((p, i) => {
    const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length];
    const u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]];
    const c = (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]));
    m = Math.max(m, (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI);
  });
  return m;
}
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const minPairDist = (pts: Pt[]) => { let m = Infinity; for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) m = Math.min(m, dist(pts[i], pts[j])); return m; };

/** Zufallsvieleck mit n Ecken (konvex, Gitterpunkte) in einem Kasten; null, wenn nichts passt */
function randomPolygon(rng: Rng, n: number, x0: number, y0: number, x1: number, y1: number, test: (p: Pt) => boolean = () => true, minArea = 6): Pt[] | null {
  for (let guard = 0; guard < 400; guard++) {
    const pts: Pt[] = [];
    for (let i = 0; i < n; i++) pts.push([randInt(rng, x0, x1), randInt(rng, y0, y1)]);
    if (!pts.every(test)) continue;
    if (new Set(pts.map((p) => p.join(","))).size < n || collinear3(pts)) continue;
    const ord = orderAround(pts);
    if (!convex(ord) || area2(ord) < 2 * minArea || minPairDist(ord) < 2 || minAngle(ord) < 28 || maxAngle(ord) > 160) continue;
    return ord;
  }
  return null;
}

// ===========================================================================
// Figurenbibliothek (einfache Formen, Vierecke, Flaggen, Zeichen)

interface Named { shape: Shape; name: string }

const P = (pts: Pt[], fill = false) => ({ pts, fill });
const rectPts = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

/** einfache Formen auf dem Gitter (Stufe leicht) – Symmetrie wird später berechnet */
function simpleForm(rng: Rng, kind: string): Named {
  let s: Shape;
  switch (kind) {
    case "Rechteck": { const w = randInt(rng, 3, 6); let h = randInt(rng, 2, 4); if (h === w) h = w - 1; s = { polys: [P(rectPts(0, 0, w, h), true)] }; break; }
    case "Quadrat": { const a = randInt(rng, 3, 4); s = { polys: [P(rectPts(0, 0, a, a), true)] }; break; }
    case "Dreieck": { const w = pick(rng, [4, 6]); const h = randInt(rng, 3, 5); s = { polys: [P([[0, h], [w, h], [w / 2, 0]], true)] }; break; }
    case "Haus": { const w = pick(rng, [4, 6]); const d = randInt(rng, 2, 3); const r = randInt(rng, 2, 3); s = { polys: [P([[0, d + r], [w, d + r], [w, r], [w / 2, 0], [0, r]], true)] }; break; }
    case "Pfeil": { const L = randInt(rng, 5, 6); s = { polys: [P([[1, L], [3, L], [3, 2], [4, 2], [2, 0], [0, 2], [1, 2]], true)] }; break; }
    case "Drachen": { const t = randInt(rng, 1, 2); const h = randInt(rng, 5, 6); s = { polys: [P([[2, 0], [4, t], [2, h], [0, t]], true)] }; break; }
    case "Trapez": { const w = pick(rng, [5, 6]); const k = 1; const h = randInt(rng, 2, 4); s = { polys: [P([[0, h], [w, h], [w - k, 0], [k, 0]], true)] }; break; }
    case "Parallelogramm": {
      // Seiten deutlich verschieden lang (sonst wirkt es wie eine Raute mit schräger Achse)
      let w = 4, k = 2, h = 2;
      for (let g = 0; g < 50; g++) { w = randInt(rng, 3, 5); k = randInt(rng, 1, 2); h = randInt(rng, 2, 3); if (Math.abs(w - Math.hypot(k, h)) >= 1) break; }
      s = { polys: [P([[k, 0], [w + k, 0], [w, h], [0, h]], true)] }; break;
    }
    case "Dreieck schief": {
      // rechtwinklig mit verschieden langen Katheten: sicher ohne Achse, auch nicht „fast“
      const w = randInt(rng, 4, 6); let h = randInt(rng, 2, 4); if (Math.abs(h - w) < 2) h = w - 2;
      const top = pick(rng, [0, w]); s = { polys: [P([[0, h], [w, h], [top, 0]], true)] }; break;
    }
    case "Trapez schief": { const w = randInt(rng, 4, 6); const h = randInt(rng, 2, 4); s = { polys: [P([[0, h], [w, h], [w - 1, 0], [0, 0]], true)] }; break; }
    case "Blitz": s = { polys: [P([[2, 0], [4, 0], [3, 2], [4, 2], [1, 6], [2, 3], [1, 3]], true)] }; break;
    case "Fahne": { const h = randInt(rng, 5, 6); s = { lines: [[[0, 0], [0, h]]], polys: [P([[0, 0], [3, 1], [0, 2]], true)] }; break; }
    default: { const a = randInt(rng, 4, 5); const b = randInt(rng, 2, a - 1); s = { polys: [P([[0, 0], [1, 0], [1, a - 1], [b, a - 1], [b, a], [0, a]], true)] }; break; } // Winkel mit ungleichen Schenkeln
  }
  // Häuser, Fahnen und Dreiecke bleiben aufrecht stehen
  const k = ["Haus", "Fahne", "Dreieck", "Blitz", "Dreieck schief", "Trapez", "Trapez schief"].includes(kind) ? 0 : randInt(rng, 0, 3);
  return { shape: normShape(mapShape(s, rotateAt([0, 0], 90 * k))), name: kind };
}
const SIMPLE_SYM = ["Rechteck", "Quadrat", "Dreieck", "Haus", "Pfeil", "Drachen", "Trapez"];
const SIMPLE_NON = ["Parallelogramm", "Dreieck schief", "Trapez schief", "Blitz", "Fahne", "Winkel"];

/** Vierecke auf dem Gitter */
function quadShape(rng: Rng, kind: string): Named {
  let pts: Pt[];
  switch (kind) {
    case "Quadrat": { const a = randInt(rng, 3, 4); pts = rectPts(0, 0, a, a); break; }
    case "Rechteck": { const w = randInt(rng, 4, 6); const h = randInt(rng, 2, w - 1); pts = rectPts(0, 0, w, h); break; }
    case "Raute": { const w = randInt(rng, 2, 3); let h = randInt(rng, 2, 4); if (h === w) h = w + 1; pts = [[0, h], [w, 0], [2 * w, h], [w, 2 * h]]; break; }
    case "Parallelogramm": { const w = randInt(rng, 3, 5); const k = randInt(rng, 1, 2); const h = randInt(rng, 2, 3); pts = [[k, 0], [w + k, 0], [w, h], [0, h]]; break; }
    case "Drachenviereck": { const t = randInt(rng, 1, 2); const h = randInt(rng, 4, 6); const w = pick(rng, [2, 3]); pts = [[w, 0], [2 * w, t], [w, h], [0, t]]; break; }
    case "gleichschenkliges Trapez": { const w = randInt(rng, 5, 6); const k = randInt(rng, 1, 2); const h = randInt(rng, 2, 3); pts = [[0, h], [w, h], [w - k, 0], [k, 0]]; break; }
    default: { const w = randInt(rng, 5, 6); const h = randInt(rng, 2, 3); const a = randInt(rng, 0, 1); const b = randInt(rng, 2, 3); pts = [[0, h], [w, h], [w - b, 0], [a, 0]]; break; } // Trapez
  }
  const k = randInt(rng, 0, 3);
  return { shape: normShape(mapShape({ polys: [P(pts, true)] }, rotateAt([0, 0], 90 * k))), name: kind };
}
const QUADS = ["Quadrat", "Rechteck", "Raute", "Parallelogramm", "Drachenviereck", "gleichschenkliges Trapez", "Trapez"];

/** Flaggen (Rechteck 6 × 4, gefärbte Teile) */
function flagShape(rng: Rng, kind?: string): Named {
  const W = 6, H = 4;
  const frame = P(rectPts(0, 0, W, H));
  const k = kind ?? pick(rng, ["2 Streifen quer", "3 Streifen quer", "3 Streifen längs", "2 Streifen längs", "Kreuz mittig", "Kreuz versetzt", "Keil", "Kreis mittig", "Kreis versetzt", "Diagonale", "Ecken"]);
  let parts: Shape;
  switch (k) {
    case "2 Streifen quer": parts = { polys: [P(rectPts(0, 0, W, 2), true)] }; break;
    case "3 Streifen quer": parts = { polys: [P([[0, 4 / 3], [W, 4 / 3], [W, 8 / 3], [0, 8 / 3]], true)] }; break;
    case "3 Streifen längs": parts = { polys: [P(rectPts(2, 0, 2, H), true)] }; break;
    case "2 Streifen längs": parts = { polys: [P(rectPts(0, 0, 3, H), true)] }; break;
    case "Kreuz mittig": parts = { polys: [P(rectPts(2.5, 0, 1, H), true), P(rectPts(0, 1.5, W, 1), true)] }; break;
    case "Kreuz versetzt": parts = { polys: [P(rectPts(1.5, 0, 1, H), true), P(rectPts(0, 1.5, W, 1), true)] }; break;
    case "Keil": parts = { polys: [P([[0, 0], [2.5, 2], [0, H]], true)] }; break;
    case "Kreis mittig": parts = { circles: [{ c: [3, 2], r: 1.2, fill: true }] }; break;
    case "Kreis versetzt": parts = { circles: [{ c: [2, 2], r: 1.2, fill: true }] }; break;
    case "Diagonale": parts = { polys: [P([[0, 0], [W, 0], [0, H]], true)] }; break;
    default: parts = { polys: [P(rectPts(0, 0, 3, 2), true), P(rectPts(3, 2, 3, 2), true)] }; break; // Ecken (punktsymmetrisch)
  }
  return { shape: { polys: [frame, ...(parts.polys ?? [])], circles: parts.circles }, name: "Flagge " + k };
}

/** kleine Verkehrszeichen-Figuren */
function signShape(kind: string): Named {
  const c: Pt = [3, 3];
  switch (kind) {
    case "Vorfahrtstraße": return { name: kind, shape: { polys: [P([[3, 0], [6, 3], [3, 6], [0, 3]]), P([[3, 1.5], [4.5, 3], [3, 4.5], [1.5, 3]], true)] } };
    case "Einfahrt verboten": return { name: kind, shape: { circles: [{ c, r: 3, fill: true }], polys: [P(rectPts(1.2, 2.4, 3.6, 1.2))] } };
    case "Halteverbot": return { name: kind, shape: { circles: [{ c, r: 3 }], lines: [[[1, 1], [5, 5]], [[5, 1], [1, 5]]] } };
    case "Durchfahrt verboten": return { name: kind, shape: { circles: [{ c, r: 3 }, { c, r: 2.2 }] } };
    case "Vorfahrt gewähren": return { name: kind, shape: { polys: [P([[0, 0.8], [6, 0.8], [3, 6]]), P([[1.4, 1.6], [4.6, 1.6], [3, 4.4]], true)] } };
    case "Andreaskreuz": return { name: kind, shape: { polys: [P([[0.4, 0], [6, 5.6], [5.6, 6], [0, 0.4]], true), P([[5.6, 0], [6, 0.4], [0.4, 6], [0, 5.6]], true)] } };
    case "Einbahnstraße": return { name: kind, shape: { polys: [P(rectPts(0, 1.5, 6, 3)), P([[0.6, 2.6], [3.6, 2.6], [3.6, 2], [5.4, 3], [3.6, 4], [3.6, 3.4], [0.6, 3.4]], true)] } };
    default: return { name: kind, shape: { polys: [P([[0, 5.6], [6, 5.6], [3, 0.4]]), P(rectPts(2.7, 2, 0.6, 2), true), P(rectPts(2.7, 4.4, 0.6, 0.6), true)] } }; // Gefahrenstelle
  }
}
const SIGNS = ["Vorfahrtstraße", "Einfahrt verboten", "Halteverbot", "Durchfahrt verboten", "Vorfahrt gewähren", "Andreaskreuz", "Einbahnstraße", "Gefahrenstelle"];

/** Kästchenfigur um 90° gedreht (k-mal) und in die Ecke geschoben */
const turnCells = (cells: Cell[], k: number): Cell[] => normCells(cells.map(mapCell(rotateAt([0, 0], 90 * k))));
const mirrorCellsX = (cells: Cell[]): Cell[] => normCells(cells.map(([x, y]) => [-x, y] as Cell));

/** kleine Abweichung: ein Kästchen weg oder dazu, danach keine Achse mehr */
function deviate(rng: Rng, cells: Cell[], keep: (c: Cell[]) => boolean): Cell[] | null {
  const set = cellSet(cells);
  for (let guard = 0; guard < 80; guard++) {
    let next: Cell[];
    if (rng() < 0.5 && cells.length > 4) {
      const drop = pick(rng, cells);
      next = cells.filter((c) => cellKey(c) !== cellKey(drop));
    } else {
      const [x, y] = pick(rng, cells);
      const [dx, dy] = pick(rng, [[1, 0], [-1, 0], [0, 1], [0, -1]] as Cell[]);
      const c: Cell = [x + dx, y + dy];
      if (set.has(cellKey(c))) continue;
      next = [...cells, c];
    }
    if (connected(next) && keep(next)) return normCells(next);
  }
  return null;
}

// ===========================================================================
// 5.1 Achsensymmetrie

// achsensym-erkennen ----------------------------------------------------------

function achsensymErkennen(level: Level, rng: Rng): Draft {
  if (level === 1 && rng() < 0.5) {
    // Großbuchstaben
    const pool = ["A", "B", "C", "D", "E", "F", "G", "H", "J", "K", "L", "M", "N", "P", "R", "S", "T", "U", "V", "W", "Y", "Z"];
    let letters: string[];
    do letters = sample(rng, pool, 5); while (!letters.some((l) => isAxisSym(letterShape(l))) || letters.every((l) => isAxisSym(letterShape(l))));
    const { width, height, items } = layout(letters.map((l) => ({ shape: letterShape(l) })), 5, 2);
    const yes = letters.filter((l) => isAxisSym(letterShape(l)));
    const no = letters.filter((l) => !isAxisSym(letterShape(l)));
    const worked: WorkedLine[] = [
      { title: "Falten", text: "Eine Figur ist achsensymmetrisch, wenn sie beim Falten entlang einer Linie genau auf sich selbst fällt." },
      ...letters.map((l) => {
        return { title: l, text: isAxisSym(letterShape(l))
          ? `${l} ist achsensymmetrisch: Beim Falten passt er auf sich (${axisWord(axisAngles(letterShape(l)))}).`
          : `${l} ist nicht achsensymmetrisch: Bei keiner Faltung senkrecht oder waagerecht passen die Hälften genau aufeinander.` + (isPointSym(letterShape(l)) ? " Nach einer halben Drehung sieht er gleich aus – das ist keine Achsensymmetrie." : "") };
      }),
      { title: "Ergebnis", text: `Achsensymmetrisch: ${yes.join(", ")}.` },
    ];
    return {
      steps: [{ ...step("Welche Buchstaben sind achsensymmetrisch? Wähle alle aus.", [fig(width, height, items), withCards(inOrder(letters, yes), (l, _i, correct) => correct
        ? "Es fehlt noch ein achsensymmetrischer Buchstabe. Falte jeden Buchstaben, den du nicht angekreuzt hast, in Gedanken."
        : "Falte den Buchstaben in Gedanken senkrecht und waagerecht: Die Hälften passen nie aufeinander." + (isPointSym(letterShape(l)) ? " Dass er nach einer halben Drehung gleich aussieht, ist keine Achsensymmetrie." : ""))], `Falte ${list(letters)}: Bei welchen passen die Hälften?`,
        `Achsensymmetrisch: ${yes.map((l) => `${l} (${axisWord(axisAngles(letterShape(l)))})`).join(", ")}. Nicht achsensymmetrisch: ${list(no)}.`), hintRetry: `Prüfe ${letters[0]} zuerst: Falte ihn senkrecht, dann waagerecht. Passt er in einer Richtung genau auf sich?`, worked }],
    };
  }
  let named: Named[];
  if (level === 1) {
    const nSym = randInt(rng, 1, 3);
    const kinds = [...sample(rng, SIMPLE_SYM, nSym), ...sample(rng, SIMPLE_NON, 4 - nSym)];
    named = shuffle(rng, kinds).map((k) => simpleForm(rng, k));
  } else if (level === 2) {
    const nSym = randInt(rng, 1, 3);
    named = [];
    const motifs = sample(rng, [...SMALL_MOTIFS, ...BIG_MOTIFS.filter((m) => m.rows.length <= 6)], 4);
    const pool = shuffle(rng, [...SMALL_MOTIFS, ...BIG_MOTIFS.filter((m) => m.rows.length <= 6)]);
    for (const m of pool) {
      if (named.length === 4) break;
      let cells = turnCells(motifCells(m), randInt(rng, 0, 3));
      if (named.length >= nSym) {
        const d = deviate(rng, cells, (c) => !isAxisSym({ cells: c }));
        if (!d) continue; // keine passende Abweichung: nächstes Motiv
        cells = d;
      }
      named.push({ shape: { cells }, name: m.name });
    }
    void motifs;
    named = shuffle(rng, named);
  } else {
    // schwer: einzige Achse schräg
    named = [];
    const nDiag = randInt(rng, 1, 2);
    for (let i = 0; i < 4; i++) {
      let cells: Cell[] = [];
      for (let guard = 0; guard < 300; guard++) {
        if (i < nDiag) {
          const blob = randomBlob(rng, randInt(rng, 5, 8), 5, 5).filter(([x, y]) => x >= y);
          const full = uniqCells([...blob, ...blob.map(([x, y]) => [y, x] as Cell)]);
          cells = rng() < 0.5 ? normCells(full) : mirrorCellsX(full);
          const ax = axisAngles({ cells });
          if (cells.length >= 6 && connected(cells) && ax.length === 1 && (ax[0] === 45 || ax[0] === 135)) break;
        } else if (i === nDiag && rng() < 0.6) {
          // fast schräg symmetrisch: ein Kästchen stört
          const blob = randomBlob(rng, randInt(rng, 5, 8), 5, 5).filter(([x, y]) => x >= y);
          const full = normCells(uniqCells([...blob, ...blob.map(([x, y]) => [y, x] as Cell)]));
          const d = full.length >= 6 && connected(full) ? deviate(rng, full, (c) => !isAxisSym({ cells: c })) : null;
          if (d) { cells = d; break; }
        } else {
          cells = normCells(randomBlob(rng, randInt(rng, 6, 9), 5, 5));
          if (!isAxisSym({ cells })) break;
        }
      }
      named.push({ shape: { cells }, name: i < nDiag ? "schräg" : "keine" });
    }
    named = shuffle(rng, named);
  }
  const labels = ABC.slice(0, named.length);
  const { width, height, items } = layout(named.map((n, i) => ({ shape: n.shape, label: labels[i] })), named.length, 2);
  const yes = labels.filter((_, i) => isAxisSym(named[i].shape));
  const no = labels.filter((_, i) => !isAxisSym(named[i].shape));
  if (!yes.length || !no.length) return achsensymErkennen(level, rng);
  const hint = level === 1
    ? `Falte die ${named.length} Figuren nacheinander: Bei welcher passen beide Hälften genau aufeinander?`
    : level === 2
      ? `Prüfe die ${named.length} Figuren Kästchen für Kästchen: Hat jedes Kästchen ein Gegenstück?`
      : `Falte die ${named.length} Figuren auch entlang einer Diagonalen: Liegen dann alle Kästchen aufeinander?`;
  const detail = (l: string) => axisWord(axisAngles(named[labels.indexOf(l)].shape));
  const reasonOf = (i: number) => isAxisSym(named[i].shape)
    ? `${labels[i]} ist achsensymmetrisch: Es gibt ${axisAngles(named[i].shape).length === 1 ? `eine ${axisWord(axisAngles(named[i].shape))}` : `${axisAngles(named[i].shape).length} Symmetrieachsen`}.`
    : `${labels[i]} ist nicht achsensymmetrisch: ${level === 3 ? "Bei keiner Faltung – auch nicht entlang einer Diagonalen – passen alle Kästchen aufeinander." : level === 2 ? "Ein Kästchen hat kein Gegenstück auf der anderen Seite einer Faltlinie." : "Bei keiner Faltung passen die beiden Hälften genau aufeinander."}`;
  const expl = `Achsensymmetrisch: ${yes.map((l) => `${l} (${detail(l)})`).join(", ")}. ` +
    `Nicht achsensymmetrisch: ${no.map((l) => `${l} (${level === 3 ? "keine Achse, auch nicht schräg" : level === 2 ? "ein Kästchen ohne Spiegelbild" : "keine Faltung passt"})`).join(", ")}.`;
  const cards = withCards(inOrder(labels, yes), (_l, _i, correct) => correct
    ? (level === 3 ? "Es gibt noch eine achsensymmetrische Figur. Prüfe auch die Diagonalen." : "Es fehlt noch eine achsensymmetrische Figur. Prüfe bei jeder Figur, die du nicht angekreuzt hast, ob zu jedem Kästchen ein Spiegelbild da ist.")
    : level === 3 ? "Falte in Gedanken senkrecht, waagerecht und entlang beider Diagonalen: Nirgends passen alle Kästchen aufeinander."
      : level === 2 ? "Bei dieser Figur passt mindestens ein Kästchen nicht zu seinem Spiegelbild."
        : "Falte die Figur in Gedanken: Die Hälften passen nirgends genau aufeinander.",
    (_l, i, correct) => correct
      ? { why: "Entlang einer Faltlinie liegen alle Kästchen genau auf einem Gegenstück.", tag: "Achse gefunden", next: "Prüfe noch die übrigen Figuren auf eine Faltlinie.", row: i + 1 }
      : { why: level === 3 ? "Auch entlang der Diagonalen hat mindestens ein Kästchen kein Gegenstück." : "Mindestens ein Kästchen hat kein Gegenstück auf der anderen Seite.", tag: "Kästchen ohne Spiegelbild", next: "Prüfe Kästchen für Kästchen, ob jedes ein Gegenstück hat.", row: i + 1 });
  const worked: WorkedLine[] = [
    { title: "Falten", text: level === 3 ? "Falte jede Figur in Gedanken auch entlang einer Diagonalen. Nur wenn dabei jede Hälfte genau auf der anderen liegt, ist die Linie eine Symmetrieachse." : "Falte jede Figur in Gedanken: Nur wenn beide Hälften genau aufeinander passen, ist die Faltlinie eine Symmetrieachse." },
    ...named.map((_, i) => ({ title: `Figur ${labels[i]}`, text: reasonOf(i) })),
    { title: "Ergebnis", text: `Achsensymmetrisch: ${yes.map((l) => `${l} (${detail(l)})`).join(", ")}.` },
  ];
  return { steps: [{ ...step("Welche Figuren sind achsensymmetrisch? Wähle alle aus.", [fig(width, height, items), cards], hint, expl), hintRetry: level === 3
    ? `Prüfe bei Figur ${labels[0]} zuerst die Diagonale durch die Ecken. Liegt jedes Kästchen auf einem Gegenstück?`
    : level === 2
      ? `Suche bei Figur ${labels[0]} zu einem Kästchen am Rand das Gegenstück gegenüber. Fehlt es, passt die Figur nicht beim Falten.`
      : `Nimm Figur ${labels[0]} (${named[0].name}) und falte sie senkrecht. Liegen die beiden Hälften genau aufeinander?`, worked }] };
}

// achsensym-achsen-anzahl --------------------------------------------------------

interface CountItem { shape: Shape; n: number; mistakes: { value: number; message: string }[]; name: string; reason: string }

/** Begründung der Achsenzahl aus der Figurenart (nur Aussagen, die für jede Ausprägung stimmen) */
function countReason(name: string, n: number): string {
  switch (name) {
    case "Rechteck": return "Zwei Mittellinien sind Achsen; die Diagonalen nicht, weil die Ecken beim Falten nicht aufeinander fallen.";
    case "Quadrat": return "Zwei Mittellinien und zwei Diagonalen sind Achsen.";
    case "Raute": return "Die beiden Diagonalen sind Achsen; die Mittellinien nicht.";
    case "Parallelogramm": return "Keine Faltung lässt die beiden Hälften genau aufeinander fallen.";
    case "Drachenviereck": return "Eine Diagonale ist Achse, die andere nicht.";
    case "gleichschenkliges Trapez": return "Die Mittelsenkrechte der beiden parallelen Seiten ist Achse.";
    case "Trapez": return "Keine Faltung lässt die beiden Hälften genau aufeinander fallen.";
    case "Kreis": return "Jede Gerade durch den Mittelpunkt ist eine Achse.";
  }
  if (name.length === 1) return n === 0 ? "Keine Faltung senkrecht oder waagerecht passt." : `${n === 1 ? "Eine Faltung" : "Zwei Faltungen"} passt${n === 1 ? "" : "en"} genau.`;
  if (name.startsWith("Flagge")) return n === 0 ? "Beim Falten passen die gefärbten Teile nie genau aufeinander." : `${n === 1 ? "Nur eine Faltlinie" : n + " Faltlinien"} lässt${n === 1 ? "" : "en"} die gefärbten Teile genau aufeinander fallen.`;
  if (/^n\d/.test(name)) return `Ein regelmäßiges Vieleck mit ${n} Ecken hat ${n} Achsen: durch jede Ecke und die gegenüberliegende Seitenmitte.`;
  if (/^s\d/.test(name)) return `Ein Stern mit ${n} Spitzen hat ${n} Achsen: durch jede Spitze und die gegenüberliegende Einbuchtung.`;
  return n === 0 ? "Keine Faltung passt." : `${n === 1 ? "Eine Faltung passt" : `${n} Faltungen passen`}.`;
}

function countItem(shape: Shape, name: string): CountItem {
  const n = axisAngles(shape).length;
  const m: { value: number; message: string }[] = [];
  if (name === "Rechteck") m.push({ value: 4, message: "Die Diagonalen eines Rechtecks sind keine Symmetrieachsen: Beim Falten passen die Ecken nicht aufeinander." });
  if (name === "Quadrat") m.push({ value: 2, message: "Beim Quadrat sind auch die beiden Diagonalen Symmetrieachsen." });
  if (name === "Raute") m.push({ value: 4, message: "Bei der Raute sind nur die Diagonalen Symmetrieachsen, nicht die Mittellinien." });
  if (name === "Parallelogramm") m.push({ value: 2, message: "Falte in Gedanken: Beim Parallelogramm passen die Hälften nie aufeinander, auch nicht an den Diagonalen." });
  if (name === "Drachenviereck") m.push({ value: 2, message: "Nur eine Diagonale des Drachenvierecks ist Symmetrieachse." });
  if (name.length === 1 && n === 2) m.push({ value: 1, message: "Es gibt eine senkrechte und eine waagerechte Achse." });
  if (name.length === 1 && n === 0 && isPointSym(shape)) m.push({ value: 1, message: "Der Buchstabe sieht nach einer halben Drehung gleich aus. Das ist aber keine Achsensymmetrie." });
  if (n === 1) m.push({ value: 2, message: "Prüfe die zweite Richtung noch einmal: Passen die Hälften dort wirklich aufeinander?" });
  return { shape, n, mistakes: m.filter((x) => x.value !== n), name, reason: countReason(name, n) };
}

function achsenAnzahl(level: Level, rng: Rng): Draft {
  let items: CountItem[];
  let circle = false;
  if (level === 1) {
    const first = rng() < 0.5 ? simpleForm(rng, "Rechteck") : simpleForm(rng, "Quadrat");
    const pool = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "K", "L", "M", "N", "P", "R", "S", "T", "U", "V", "W", "Y", "Z", "O"];
    let letters: string[];
    do letters = sample(rng, pool, 2); while (axisAngles(letterShape(letters[0])).length === axisAngles(letterShape(letters[1])).length && rng() < 0.7);
    items = shuffle(rng, [countItem(first.shape, first.name), ...letters.map((l) => countItem(letterShape(l), l))]);
  } else if (level === 2) {
    const quads = sample(rng, QUADS, 2).map((k) => quadShape(rng, k));
    const flag = flagShape(rng);
    items = shuffle(rng, [...quads, flag].map((q) => countItem(q.shape, q.name)));
  } else {
    const kinds = sample(rng, ["n3", "n5", "n6", "n8", "s4", "s5", "s6", "s8"], 2);
    items = kinds.map((k) => {
      const n = Number(k.slice(1));
      const phase = pick(rng, [90, 90 + 180 / n, 0, 45]);
      const pts = k[0] === "n" ? regularPoly(n, 3, [0, 0], phase) : starPoly(n, 3.2, n === 4 ? 1.2 : 1.45, [0, 0], phase);
      const shape = normShape({ polys: [P(pts, true)] });
      const item = countItem(shape, k);
      item.mistakes.push({ value: 2 * n, message: "Jede Achse geht durch zwei Stellen des Randes. Hast du doppelt gezählt?" });
      if (n % 2 === 0) item.mistakes.push({ value: n / 2, message: k[0] === "n" ? "Achsen gehen durch gegenüberliegende Ecken und auch durch gegenüberliegende Seitenmitten." : "Achsen gehen durch Spitzen und auch durch die Einbuchtungen." });
      return item;
    });
    circle = rng() < 0.4;
  }
  const labels = items.map((_, i) => String(i + 1));
  const drawn = layout(items.map((it, i) => ({ shape: it.shape, label: "Figur " + labels[i] })), items.length, 3);
  const content: Content[] = [fig(drawn.width, drawn.height, drawn.items, level < 3)];
  content.push({ t: "table", head: [["Figur"], ...labels.map((l) => [l])], rows: [[["Anzahl der Achsen"], ...items.map((it) => [num(it.n, { mistakes: it.mistakes })])]] });
  if (circle) content.push(text("Ein Kreis hat ", { ...sel(["1", "2", "4", "unendlich viele"], 3), mistakes: [0, 1, 2].map((option) => ({ option, message: "Dreh den Kreis um seinen Mittelpunkt und falte ihn erneut: Er passt in jeder Richtung auf sich." })) }, " Symmetrieachsen."));
  const hint = level === 1
    ? "Prüfe bei Figur 1 die senkrechte, waagerechte und schräge Faltlinie. Bei welcher fallen die Hälften genau aufeinander?"
    : level === 2
      ? "Falte bei Figur 1 die Mittellinien und die Diagonalen: Passen auch die gefärbten Teile?"
      : "Zähle bei Figur 1 die Achsen durch Ecken und Seitenmitten: Wie viele sind es?";
  const expl = items.map((it, i) => `Figur ${labels[i]}: ${it.n}. ${it.reason}`).join(" ") + (circle ? " Beim Kreis ist jede Gerade durch den Mittelpunkt eine Achse: unendlich viele." : "");
  const worked: WorkedLine[] = [
    { title: "Faltlinien prüfen", text: level === 1 ? "Falte in Gedanken senkrecht, waagerecht und entlang der Diagonalen: Wie oft passen die Hälften genau aufeinander?" : level === 2 ? "Prüfe bei jeder Figur die Mittellinien und die Diagonalen; bei der Flagge zählen auch die gefärbten Teile." : "Bei regelmäßigen Figuren gehen Achsen durch Ecken bzw. Spitzen und durch Seitenmitten bzw. Einbuchtungen." },
    ...items.map((it, i) => ({ title: `Figur ${labels[i]}`, text: `${it.n === 0 ? "Keine Symmetrieachse" : it.n === 1 ? "Eine Symmetrieachse" : `${it.n} Symmetrieachsen`}: ${it.reason}` })),
    ...(circle ? [{ title: "Kreis", text: "Jede Gerade durch den Mittelpunkt ist eine Symmetrieachse: Der Kreis hat unendlich viele." }] : []),
    { title: "Ergebnis", text: `Anzahl je Figur: ${items.map((it, i) => `Figur ${labels[i]}: ${it.n}`).join(", ")}.` + (circle ? " Kreis: unendlich viele." : "") },
  ];
  return { steps: [{ ...step("Wie viele Symmetrieachsen hat jede Figur?", content, hint, expl), hintRetry: `Beginne mit Figur ${labels[0]}: Falte sie zuerst senkrecht und prüfe, ob die Hälften genau aufeinanderfallen.`, worked }] };
}

// achsensym-achse-waehlen ------------------------------------------------------------

interface Cand { p: Pt; d: Pt }

function axisShape(rng: Rng, level: Level): Named {
  const kinds1 = ["Rechteck", "Dreieck", "Haus", "Pfeil", "Trapez", "Drachen", "Raute"];
  const kinds2 = ["Quadrat", "Raute schräg", "Drachen schräg", "Dreieck schräg", "Rechteck schräg", "Haus", "Pfeil", "Rechteck", "Raute"];
  const kinds3 = ["Rechteck", "Parallelogramm", "Quadrat", "Raute", "Drachenviereck", "Rechteck schräg", "Raute schräg"];
  const kind = pick(rng, level === 1 ? kinds1 : level === 2 ? kinds2 : kinds3);
  const turn = (s: Shape): Shape => normShape(mapShape(s, rotateAt([0, 0], 90 * randInt(rng, 0, 3))));
  switch (kind) {
    case "Raute": return quadShape(rng, "Raute");
    case "Parallelogramm": return quadShape(rng, "Parallelogramm");
    case "Drachenviereck": return quadShape(rng, "Drachenviereck");
    case "Quadrat": { const a = randInt(rng, 4, 5); return { name: kind, shape: { polys: [P(rectPts(0, 0, a, a), true)] } }; }
    case "Rechteck": { const w = randInt(rng, 5, 7); const h = randInt(rng, 3, w - 2); return { name: kind, shape: turn({ polys: [P(rectPts(0, 0, w, h), true)] }) }; }
    case "Raute schräg": { const a = randInt(rng, 3, 4); const b = randInt(rng, 1, 2); return { name: "Raute", shape: turn({ polys: [P([[0, 0], [a, b], [a + b, a + b], [b, a]], true)] }) }; }
    case "Drachen schräg": { const a = randInt(rng, 3, 4); const b = randInt(rng, 1, 2); const c = randInt(rng, 3, 4); return { name: "Drachenviereck", shape: turn({ polys: [P([[0, 0], [a, b], [c, c], [b, a]], true)] }) }; }
    case "Dreieck schräg": { const a = randInt(rng, 4, 5); const b = randInt(rng, 1, 2); return { name: "Dreieck", shape: turn({ polys: [P([[0, 0], [a, b], [b, a]], true)] }) }; }
    case "Rechteck schräg": { const a = randInt(rng, 2, 3); const b = a + randInt(rng, 1, 2); return { name: "Rechteck", shape: turn({ polys: [P([[0, a], [a, 0], [a + b, b], [b, a + b]], true)] }) }; }
    default: return simpleForm(rng, kind);
  }
}

function achseWaehlen(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 60; attempt++) {
    const named = axisShape(rng, level);
    const shape = shiftShape2(named.shape, 2, 2);
    const box = shapeBox(shape);
    const pts = shape.polys![0].pts;
    // Mitte des umschließenden Rechtecks (liegt auf halben Gitterlinien)
    const c: Pt = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2];
    const dirs: Pt[] = level === 1 ? [[1, 0], [0, 1]] : [[1, 0], [0, 1], [1, 1], [1, -1]];
    const cands: Cand[] = [];
    for (const d of dirs) {
      cands.push({ p: c, d });
      for (const off of [-2, -1, 1, 2]) {
        const n: Pt = [-d[1], d[0]];
        const len = Math.hypot(n[0], n[1]);
        const k = d[0] && d[1] ? off / 2 : off; // bei schrägen Linien halbe Diagonalen, damit sie durch Gitterpunkte gehen
        cands.push({ p: rpt([c[0] + (n[0] / len) * (d[0] && d[1] ? Math.SQRT2 * k : k), c[1] + (n[1] / len) * (d[0] && d[1] ? Math.SQRT2 * k : k)]), d });
      }
    }
    // Fallen: Linien durch Ecken
    for (const p of pts) for (const d of dirs) cands.push({ p, d });
    if (level === 3 && pts.length === 4) {
      cands.push({ p: pts[0], d: [pts[2][0] - pts[0][0], pts[2][1] - pts[0][1]] }, { p: pts[1], d: [pts[3][0] - pts[1][0], pts[3][1] - pts[1][1]] });
    }
    const isAxis = (cd: Cand) => invariantLine(shape, cd);
    const keyOf = (cd: Cand) => { const deg = Math.round((Math.atan2(-cd.d[1], cd.d[0]) * 180) / Math.PI + 360) % 180; const n = [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)]; return `${deg}:${Math.round((cd.p[0] * n[0] + cd.p[1] * n[1]) * 100)}`; };
    const uniq = [...new Map(cands.map((cd) => [keyOf(cd), cd] as [string, Cand])).values()];
    // Linien müssen die Figur schneiden
    const crossing = uniq.filter((cd) => lineHitsShape(pts, cd));
    const good = crossing.filter(isAxis);
    const bad = crossing.filter((cd) => !isAxis(cd));
    if (!good.length && level < 3) continue;
    let chosen: Cand[];
    if (level === 3) {
      const traps = bad.filter((cd) => pts.some((p) => onLine(p, cd)) || eqPt2(cd.p, c));
      chosen = [...good.slice(0, 4), ...sample(rng, traps.length ? traps : bad, Math.max(1, 4 - Math.min(good.length, 4)))].slice(0, 5);
      if (chosen.length < 3) continue;
    } else {
      const nGood = Math.min(good.length, randInt(rng, 1, 2));
      const gSel = sample(rng, good, nGood);
      const dirKey = (cd: Cand) => Math.round((Math.atan2(cd.d[1], cd.d[0]) * 180) / Math.PI + 360) % 180;
      const cross = bad.filter((cd) => gSel.every((g) => dirKey(g) !== dirKey(cd)));
      const first = cross.length ? [pick(rng, cross)] : [];
      chosen = [...gSel, ...first, ...sample(rng, bad.filter((cd) => !first.includes(cd)), 4 - nGood - first.length)];
      if (chosen.length < 3 || chosen.every(isAxis)) continue;
    }
    chosen = shuffle(rng, chosen);
    const names = ["a", "b", "c", "d", "e"].slice(0, chosen.length);
    const W = Math.ceil(box.x1) + 2, H = Math.ceil(box.y1) + 2;
    const items: FigureItem[] = shapeItems(shape);
    const taken: Pt[] = [];
    let okLabels = true;
    chosen.forEach((cd, i) => {
      const clip = clipLine(cd.p, cd.d, [0.4, 0.4, W - 0.4, H - 0.4]);
      if (!clip) { okLabels = false; return; }
      const [a, b] = clip;
      items.push({ k: "segment", from: rpt(a), to: rpt(b), dashed: true, color: "coral" });
      const u: Pt = [(b[0] - a[0]) / dist(a, b), (b[1] - a[1]) / dist(a, b)];
      const spots: Pt[] = [rpt([b[0] + u[0] * 0.6, b[1] + u[1] * 0.6]), rpt([a[0] - u[0] * 0.6, a[1] - u[1] * 0.6])];
      const spot = spots.find((s) => taken.every((t) => dist(t, s) > 1.3));
      if (!spot) { okLabels = false; return; }
      taken.push(spot);
      items.push({ k: "text", at: spot, text: names[i] });
    });
    if (!okLabels) continue;
    const yes = names.filter((_, i) => isAxis(chosen[i]));
    // gezielte Karten: warum diese Linie keine Achse ist bzw. was noch fehlt
    const lineReason = (cd: Cand): string => {
      const thru = pts.filter((p) => onLine(p, cd));
      if (thru.length >= 2 && named.name === "Rechteck") return "Die Diagonalen eines Rechtecks sind keine Symmetrieachsen: Beim Falten landen die Ecken nicht aufeinander.";
      if (thru.length >= 2 && named.name === "Parallelogramm") return "Ein Parallelogramm hat keine Symmetrieachse: Beim Falten passen die Hälften nie aufeinander, auch nicht an einer Diagonalen.";
      if (thru.length >= 2) return "Eine Linie durch zwei Ecken ist nicht automatisch eine Achse: Beim Falten landen die übrigen Ecken nicht aufeinander.";
      if (eqPt2(cd.p, c)) return "Die Linie geht durch die Mitte, aber die beiden Hälften passen beim Falten nicht aufeinander.";
      if (thru.length === 1) return "Eine Linie durch eine Ecke ist noch keine Achse: Falte in Gedanken, die Ecken auf beiden Seiten landen nicht aufeinander.";
      return "Diese Linie liegt nicht in der Mitte der Figur: Die beiden Hälften passen beim Falten nicht aufeinander.";
    };
    const lineCards = (node: Content): Content => withCards(node, (o, _i, correct) => {
      if (o === "keine") return correct ? "Prüfe jede Linie einzeln: Passen die Hälften beim Falten wirklich aufeinander?" : "Falte die Figur an jeder Linie einzeln: An mindestens einer Linie passen die Hälften genau aufeinander.";
      return correct ? "Es gibt noch eine Symmetrieachse. Falte die Figur an jeder Linie, die du nicht angekreuzt hast." : lineReason(chosen[names.indexOf(o)]);
    }, (o, _i, correct) => {
      if (o === "keine") return correct
        ? { why: "An keiner der Linien fallen die beiden Hälften genau aufeinander.", tag: "keine Achse", next: "Falte entlang jeder Linie und vergleiche die Hälften.", row: 0 }
        : { why: `An der Linie ${yes[0]} passen die Hälften beim Falten genau aufeinander.`, tag: "Achse übersehen", next: "Falte jede Linie einzeln: An mindestens einer passt die Figur genau auf sich.", row: names.indexOf(yes[0]) + 1 };
      const i = names.indexOf(o);
      return correct
        ? { why: "Entlang dieser Linie fallen die beiden Hälften genau aufeinander.", tag: "Achse gefunden", next: "Prüfe die übrigen Linien, ob noch eine weitere Achse dabei ist.", row: i + 1 }
        : { why: lineReason(chosen[i]), tag: "Linie geprüft", next: "Falte in Gedanken entlang jeder Linie und vergleiche die beiden Hälften.", row: i + 1 };
    });
    let choiceNode: Content;
    if (level === 3) {
      const options = [...names, "keine"];
      choiceNode = lineCards({ t: "choice", options, answer: yes.length ? yes.map((n) => options.indexOf(n)) : [options.length - 1], multiple: true });
    } else choiceNode = lineCards(inOrder(names, yes));
    const instr = level === 3 ? "Welche der Linien sind Symmetrieachsen? Wähle alle aus." : "Welche Linien sind Symmetrieachsen der Figur? Wähle alle aus.";
    const hint = level === 3
      ? "Falte in Gedanken entlang einer Linie. Landet jede Ecke auf einer Ecke oder auf der Faltlinie?"
      : `Prüfe die ${chosen.length} Linien einzeln: Wo passen die Hälften beim Falten genau aufeinander?`;
    const extra = named.name === "Rechteck" && level === 3 ? " Die Diagonalen eines Rechtecks sind keine Achsen." : named.name === "Parallelogramm" ? " Ein Parallelogramm hat keine Symmetrieachse." : "";
    const noAxisReason = chosen.map((cd, i) => ({ name: names[i], axis: isAxis(cd), reason: lineReason(cd) })).filter((x) => !x.axis);
    const expl = (yes.length ? `Symmetrieachsen: ${list(yes)}.` : "Keine der Linien ist eine Symmetrieachse.") +
      (noAxisReason.length ? " " + noAxisReason.map((x) => `${x.name} ist keine Achse. ${x.reason}`).join(" ") : "") + extra;
    const worked: WorkedLine[] = [
      { title: "Falten", text: "Prüfe jede Linie einzeln: Nur wenn beim Falten beide Hälften genau aufeinander passen, ist die Linie eine Symmetrieachse." },
      ...chosen.map((cd, i) => ({
        title: `Linie ${names[i]}`,
        text: isAxis(cd) ? `${names[i]} ist eine Symmetrieachse: Beim Falten entlang ${names[i]} passen beide Hälften genau aufeinander.` : `${names[i]} ist keine Symmetrieachse: ${lineReason(cd)}`,
      })),
      { title: "Ergebnis", text: yes.length ? `Symmetrieachsen: ${list(yes)}.` : "Keine der Linien ist eine Symmetrieachse." },
    ];
    return { steps: [{ ...step(instr, [fig(W, H, items), choiceNode], hint, expl), hintRetry: level === 3
      ? `Falte ${named.name} entlang Linie ${names[0]}. Vergleiche zuerst die Ecken links und rechts dieser Linie.`
      : `Falte ${named.name} entlang Linie ${names[0]} und prüfe eine Ecke: Liegt sie danach auf einer anderen Ecke oder auf der Faltlinie?`, worked }] };
  }
  throw new Error("achse-waehlen: keine Figur gefunden");
}

const shiftShape2 = (s: Shape, dx: number, dy: number) => mapShape(normShape(s), (p) => rpt([p[0] + dx, p[1] + dy]));
const eqPt2 = (a: Pt, b: Pt) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
function onLine(p: Pt, cd: Cand): boolean {
  return Math.abs((p[0] - cd.p[0]) * cd.d[1] - (p[1] - cd.p[1]) * cd.d[0]) < 1e-6;
}
function invariantLine(shape: Shape, cd: Cand): boolean {
  const deg = (Math.atan2(-cd.d[1], cd.d[0]) * 180) / Math.PI;
  const m = reflectAt(cd.p, deg);
  const a = mapShape(shape, m);
  const key = (s: Shape) => s.polys!.map((p) => p.pts.map((q) => rpt(q).join(",")).sort().join(";")).join("|");
  return key(a) === key(shape);
}
/** geht die Linie durch das Innere des (konvexen) Vielecks? */
function lineHitsShape(pts: Pt[], cd: Cand): boolean {
  const side = pts.map((p) => (p[0] - cd.p[0]) * cd.d[1] - (p[1] - cd.p[1]) * cd.d[0]);
  return side.some((s) => s > 1e-6) && side.some((s) => s < -1e-6);
}

// achsenspiegelung-punkt ------------------------------------------------------------

type Axis = { kind: "v"; x: number } | { kind: "h"; y: number } | { kind: "d"; c: number } | { kind: "a"; c: number };

/** Spiegelung auf dem Kästchenpapier (y nach unten); d: y = x + c, a: y = −x + c */
function mirror(p: Pt, ax: Axis): Pt {
  switch (ax.kind) {
    case "v": return [2 * ax.x - p[0], p[1]];
    case "h": return [p[0], 2 * ax.y - p[1]];
    case "d": return [p[1] - ax.c, p[0] + ax.c];
    case "a": return [ax.c - p[1], ax.c - p[0]];
  }
}
/** Seite der Achse: −1, 0 (auf der Achse), 1 */
function sideOf(p: Pt, ax: Axis): number {
  switch (ax.kind) {
    case "v": return Math.sign(p[0] - ax.x);
    case "h": return Math.sign(p[1] - ax.y);
    case "d": return Math.sign(p[1] - p[0] - ax.c);
    case "a": return Math.sign(p[1] + p[0] - ax.c);
  }
}
function axisLine(ax: Axis, cols: number, rows: number, label: string) {
  const base = { extend: "line" as const, dashed: true, color: "coral" as const, label };
  switch (ax.kind) {
    case "v": return { from: [ax.x, 0] as Pt, to: [ax.x, rows] as Pt, ...base };
    case "h": return { from: [0, ax.y] as Pt, to: [cols, ax.y] as Pt, ...base };
    case "d": { const x0 = Math.max(0, -ax.c); return { from: [x0, x0 + ax.c] as Pt, to: [x0 + 1, x0 + 1 + ax.c] as Pt, ...base }; }
    case "a": { const x0 = Math.max(0, ax.c - rows); return { from: [x0, ax.c - x0] as Pt, to: [x0 + 1, ax.c - x0 - 1] as Pt, ...base }; }
  }
}
const inGrid = (p: Pt, cols: number, rows: number) => p[0] >= 0 && p[1] >= 0 && p[0] <= cols && p[1] <= rows;

/** Beschreibung „A liegt 3 Kästchen links von a → A′ 3 Kästchen rechts“ */
function mirrorWords(name: string, p: Pt, ax: Axis, an = "a", img = pr(name)): string {
  if (sideOf(p, ax) === 0) return `${name} liegt auf ${an}, also ist ${img} = ${name}`;
  if (ax.kind === "v") { const d = p[0] - ax.x; const [s1, s2] = d < 0 ? ["links", "rechts"] : ["rechts", "links"]; return `${name} liegt ${Math.abs(d)} Kästchen ${s1} von ${an}, ${img} ${Math.abs(d)} Kästchen ${s2}`; }
  if (ax.kind === "h") { const d = p[1] - ax.y; const [s1, s2] = d < 0 ? ["über", "unter"] : ["unter", "über"]; return `${name} liegt ${Math.abs(d)} Kästchen ${s1} ${an}, ${img} ${Math.abs(d)} Kästchen ${s2} ${an}`; }
  const steps = Math.abs(ax.kind === "d" ? p[1] - p[0] - ax.c : p[1] + p[0] - ax.c) / 2;
  const q = mirror(p, ax);
  const way = `von ${name} aus ${moves(q[0] - p[0], q[1] - p[1])}`;
  const st = steps === 0.5 ? "eine halbe Kästchendiagonale" : steps === 1 ? "eine Kästchendiagonale" : `${String(steps).replace(".", ",")} Kästchendiagonalen`;
  return `${name} liegt ${st} von ${an} entfernt, ${img} ebenso auf der anderen Seite (${way})`;
}

/** typische falsche Lagen beim Spiegeln auf dem Kästchenpapier (y nach unten): nicht gespiegelt, Abstand verzählt, bei schräger Achse waagerecht/senkrecht statt schräg */
function mirrorMistakes(p: Pt, ax: Axis, q: Pt, cols?: number, rows?: number, row?: number): GpMistake[] {
  if (sideOf(p, ax) === 0) return [];
  const out: GpMistake[] = [{
    at: p, message: "Das ist der Ausgangspunkt. Der Bildpunkt liegt auf der anderen Seite der Achse.",
    why: "Der Bildpunkt entsteht durch die Spiegelung, nicht durch Abschreiben des Ausgangspunkts.", tag: "nicht gespiegelt",
    next: "Gehe von jedem Punkt senkrecht zur Achse und auf der anderen Seite gleich weit weiter.", row,
  }];
  const away: Pt = ax.kind === "v" ? [1, 0] : ax.kind === "h" ? [0, 1] : ax.kind === "d" ? [1, -1] : [1, 1];
  for (const sgn of [1, -1]) {
    const at: Pt = [q[0] + sgn * away[0], q[1] + sgn * away[1]];
    const backToStart = sideOf(at, ax) === sideOf(p, ax);
    out.push({
      at,
      message: backToStart ? "Der Bildpunkt liegt auf der falschen Seite der Achse." : "Der Bildpunkt ist nicht gleich weit von der Achse entfernt.",
      why: backToStart ? "Der Bildpunkt ist über die Achse hinaus wieder auf die Seite des Ausgangspunkts geraten." : "Der Abstand zur Achse muss auf beiden Seiten gleich groß sein.",
      tag: backToStart ? "falsche Seite" : "Abstand verzählt",
      next: "Zähle den Abstand vom Punkt bis zur Achse genau und gehe ihn auf der anderen Seite noch einmal.", row,
    });
  }
  if (ax.kind === "d" || ax.kind === "a") {
    const xa = ax.kind === "d" ? p[1] - ax.c : ax.c - p[1];
    const ya = ax.kind === "d" ? p[0] + ax.c : ax.c - p[0];
    out.push({ at: [2 * xa - p[0], p[1]], message: "Bei einer schrägen Achse gehst du schräg durch die Kästchen auf die Achse zu, nicht waagerecht.", why: "Der Weg zur Achse verläuft senkrecht zur schrägen Achse, also schräg durch die Kästchen.", tag: "waagerecht gespiegelt", next: "Gehe schräg durch die Kästchen auf die Achse zu.", row });
    out.push({ at: [p[0], 2 * ya - p[1]], message: "Bei einer schrägen Achse gehst du schräg durch die Kästchen auf die Achse zu, nicht senkrecht.", why: "Der Weg zur Achse verläuft senkrecht zur schrägen Achse, also schräg durch die Kästchen.", tag: "senkrecht gespiegelt", next: "Gehe schräg durch die Kästchen auf die Achse zu.", row });
  }
  return out.filter((m) => !samePt(m.at, q)).filter((m) => cols === undefined || rows === undefined || inGrid(m.at, cols, rows));
}

function achsenspiegelungPunkt(level: Level, rng: Rng): Draft {
  const cols = level === 3 ? 12 : 14, rows = level === 3 ? 12 : 10;
  for (let attempt = 0; attempt < 200; attempt++) {
    let ax: Axis;
    if (level < 3) ax = rng() < 0.55 ? { kind: "v", x: randInt(rng, 5, 9) } : { kind: "h", y: randInt(rng, 4, 6) };
    else ax = rng() < 0.5 ? { kind: "d", c: randInt(rng, -2, 2) } : { kind: "a", c: randInt(rng, 10, 14) };
    const side = rng() < 0.5 ? -1 : 1;
    const n = level === 1 ? randInt(rng, 1, 2) : level === 2 ? randInt(rng, 3, 4) : randInt(rng, 3, 4);
    let pts: Pt[] | null;
    const okPt = (p: Pt) => sideOf(p, ax) === side && inGrid(mirror(p, ax), cols, rows) && p[0] >= 1 && p[1] >= 1 && p[0] <= cols - 1 && p[1] <= rows - 1;
    if (level === 1) {
      pts = [];
      for (let i = 0; i < n; i++) pts.push([randInt(rng, 1, cols - 1), randInt(rng, 1, rows - 1)]);
      if (!pts.every(okPt) || (n === 2 && dist(pts[0], pts[1]) < 2)) continue;
    } else if (level === 2) {
      pts = randomPolygon(rng, n, 1, 1, cols - 1, rows - 1, okPt, 4);
    } else {
      // eine Ecke auf der Achse
      const onAxis = (p: Pt) => sideOf(p, ax) === 0 && p[0] >= 1 && p[1] >= 1 && p[0] <= cols - 1 && p[1] <= rows - 1;
      pts = randomPolygon(rng, n, 1, 1, cols - 1, rows - 1, (p) => okPt(p) || onAxis(p), 7);
      const want = rng() < 0.35 ? 0 : 1;
      if (pts && pts.filter((p) => sideOf(p, ax) === 0).length !== want) pts = null;
    }
    if (!pts) continue;
    const names = ABC.slice(0, pts.length);
    const images = pts.map((p) => mirror(p, ax));
    const axisL = axisLine(ax, cols, rows, "a");
    const baseGrid: Content = {
      t: "grid", cols, rows,
      lines: pts.length === 2 ? [axisL, { from: pts[0], to: pts[1] }] : [axisL],
      ...(pts.length >= 3 ? { polygons: [{ points: pts }] } : {}),
      points: pts.map((p, i) => ({ at: p, label: names[i] })),
      ...(pts.length >= 3 ? { connect: "closed" as const } : pts.length === 2 ? { connect: "open" as const } : {}),
    };
    const grid: Content = { ...baseGrid, place: images.map((q, i) => gp(pr(names[i]), q, undefined, mirrorMistakes(pts![i], ax, q, cols, rows, 1 + i))) };
    const showGrid: Content = { ...baseGrid, points: [...pts.map((p, i) => ({ at: p, label: names[i] })), ...images.map((q, i) => ({ at: q, label: pr(names[i]) }))] };
    const what = pts.length === 1 ? `den Punkt ${names[0]}` : pts.length === 2 ? `die Strecke ${names.join("")}` : `das ${pts.length === 3 ? "Dreieck" : "Viereck"} ${names.join("")}`;
    const hint = level < 3
      ? `Zähle von ${names[0]}(${pts[0].join("|")}) bis zur Achse a: Wie viele Kästchen?`
      : `Gehe von ${names[0]}(${pts[0].join("|")}) schräg bis zur Achse a: Wie viele Kästchendiagonalen sind es?`;
    const expl = pts.map((p, i) => mirrorWords(names[i], p, ax)).join(". ") + ".";
    const axisWords = ax.kind === "v" ? `senkrecht (x = ${ax.x} auf dem Kästchenpapier)` : ax.kind === "h" ? `waagerecht (y = ${ax.y} auf dem Kästchenpapier)` : "schräg durch die Kästchen";
    const worked: WorkedLine[] = [
      { title: "Achse a", text: `Die Spiegelachse a verläuft ${axisWords}. Jeder Punkt wird senkrecht zu a gespiegelt.` },
      ...pts.map((p, i) => ({ title: `${names[i]} → ${pr(names[i])}`, text: `${mirrorWords(names[i], p, ax)}: ${pr(names[i])}(${images[i].join("|")}).` })),
      { title: "Probe", text: pts.map((p, i) => sideOf(p, ax) === 0 ? `${names[i]} liegt auf a und bleibt liegen` : `${names[i]} und ${pr(names[i])} sind gleich weit von a entfernt, die Verbindungsstrecke steht senkrecht auf a`).join("; ") + "." },
      { title: "Skizze", text: "Ausgangsfigur, Achse a und Bildfigur.", show: [showGrid] },
    ];
    const distWords = (name: string, p: Pt) => mirrorWords(name, p, ax).split(", ")[0];
    const mainStep = { ...step(`Spiegle ${what} an der Achse a. Setze ${list(images.map((_, i) => pr(names[i])))}.`, [grid], hint, expl), hintRetry: sideOf(pts[0], ax) === 0
      ? `${names[0]} liegt auf a und bleibt liegen. Beginne mit ${names[1]}(${pts[1].join("|")}): ${distWords(names[1], pts[1])}. Auf welcher Seite und wie weit von a muss ${pr(names[1])} liegen?`
      : `Beginne mit ${names[0]}(${pts[0].join("|")}): ${distWords(names[0], pts[0])}. Auf welcher Seite und wie weit von a muss ${pr(names[0])} liegen?`, worked };
    if (level === 1) return { steps: [mainStep] };
    const a0 = names[0];
    const right = "Sie sind gleich weit von a entfernt.";
    const wrong = ["Der Bildpunkt ist weiter von a entfernt als der Punkt.", "Beide liegen auf derselben Seite von a."];
    const opts = shuffle(rng, [right, ...wrong]);
    const checkStep: Step = { ...step("Was gilt bei der Achsenspiegelung für einen Punkt und seinen Bildpunkt?", [
      text({ ...sel(opts, opts.indexOf(right)), mistakes: wrong.map((option) => ({ option: opts.indexOf(option), message: option === wrong[0] ? "Punkt und Bildpunkt haben denselben Abstand zur Achse." : "Der Bildpunkt liegt auf der anderen Seite der Achse.", why: option === wrong[0] ? "Der Abstand der beiden Punkte zur Achse ist gleich groß." : "Beim Spiegeln wechselt der Punkt die Seite der Achse.", tag: "Eigenschaft geprüft", next: "Vergleiche Abstand und Seite von Punkt und Bildpunkt.", row: 1 })) }),
    ], `Vergleiche die 2 Abstände von ${a0} und ${pr(a0)} zu a: Sind sie gleich groß?`, "Punkt und Bildpunkt sind gleich weit von a entfernt; die Achse liegt genau in der Mitte."), worked: [
      { title: "Beobachtung", text: `Im Bild liegen ${a0} und ${pr(a0)} spiegelbildlich zu a.` },
      { title: "Eigenschaft", text: "Punkt und Bildpunkt sind gleich weit von a entfernt; die Verbindungsstrecke steht senkrecht auf a." },
      { title: "Probe", text: "Falte entlang a: Punkt und Bildpunkt fallen genau aufeinander." },
    ] };
    return { steps: [mainStep, checkStep] };
  }
  throw new Error("achsenspiegelung-punkt: keine Aufgabe gefunden");
}

// achsenspiegelung-koordinaten --------------------------------------------------------------

function achsenspiegelungKoord(level: Level, rng: Rng): Draft {
  const xMax = 12, yMax = 10;
  for (let attempt = 0; attempt < 300; attempt++) {
    let map: (p: Pt) => Pt;
    let line: Pt[];
    let def: [Pt, Pt];
    let side: (p: Pt) => number;
    let kind: string;
    let swapC = 0;
    if (level === 1) {
      const k = randInt(rng, 4, 8);
      map = ([x, y]) => [2 * k - x, y];
      def = [[k, randInt(rng, 0, 2)], [k, randInt(rng, 6, 9)]];
      line = [[k, 0], [k, yMax]];
      side = ([x]) => Math.sign(x - k);
      kind = `parallel zur y-Achse (x = ${k})`;
    } else if (level === 2) {
      const k = randInt(rng, 3, 7);
      map = ([x, y]) => [x, 2 * k - y];
      def = [[randInt(rng, 0, 3), k], [randInt(rng, 7, 11), k]];
      line = [[0, k], [xMax, k]];
      side = ([, y]) => Math.sign(y - k);
      kind = `parallel zur x-Achse (y = ${k})`;
    } else {
      // meist die Gerade durch (0|0) und (6|6), manchmal um 2 nach oben/rechts verschoben
      const c = pick(rng, [0, 0, 0, 2, -2]);
      map = ([x, y]) => [y - c, x + c];
      def = c === 0 ? [[0, 0], [6, 6]] : c > 0 ? [[0, c], [6, 6 + c]] : [[-c, 0], [6 - c, 6]];
      line = c >= 0 ? [[0, c], [yMax - c, yMax]] : [[-c, 0], [xMax, xMax + c]];
      side = ([x, y]) => Math.sign(x + c - y);
      kind = `durch P(${def[0].join("|")}) und Q(${def[1].join("|")})`;
      swapC = c;
    }
    const s = rng() < 0.5 ? -1 : 1;
    const n = level === 1 ? 3 : level === 2 ? randInt(rng, 3, 4) : randInt(rng, 3, 5);
    const pts = randomPolygon(rng, n, 0, 0, level === 3 ? yMax : xMax, yMax, (p) => {
      const q = map(p);
      return side(p) === s && q[0] >= 0 && q[1] >= 0 && q[0] <= xMax && q[1] <= yMax && Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) >= 2;
    }, level === 3 ? 5 : 3);
    if (!pts) continue;
    const names = ABC.slice(0, n);
    const imgs = pts.map(map);
    const [P1, P2] = def;
    const coord = (place: boolean): Content => ({
      t: "coord", xMax, yMax,
      points: [...pts.map((p, i) => ({ at: p, label: names[i] })), { at: P1, label: "P" }, { at: P2, label: "Q" }],
      polygons: [{ points: pts }],
      lines: [{ points: line, dashed: true, color: "coral", label: "g" }],
      ...(place ? { place: imgs.map((q, i) => gp(pr(names[i]), q, undefined, coordMistakes(pts[i], q, i + 1))), connect: "closed" as const } : {}),
    });
    /** typische falsche Lagen (y nach oben): nicht gespiegelt, Abstand verzählt, bei schräger Geraden waagerecht/senkrecht bzw. x und y einfach vertauscht */
    const coordMistakes = (p: Pt, q: Pt, row: number): GpMistake[] => {
      const out: GpMistake[] = [{
        at: p, message: "Das ist der Ausgangspunkt. Der Bildpunkt liegt auf der anderen Seite von g.",
        why: "Der Bildpunkt entsteht durch die Spiegelung, nicht durch Abschreiben des Punktes.", tag: "nicht gespiegelt",
        next: "Gehe von jedem Punkt senkrecht (bei schräger Gerade schräg) bis g und auf der anderen Seite gleich weit weiter.", row,
      }];
      const away: Pt = level === 1 ? [1, 0] : level === 2 ? [0, 1] : [1, -1];
      for (const sgn of [1, -1]) {
        const at: Pt = [q[0] + sgn * away[0], q[1] + sgn * away[1]];
        const backToStart = side(at) === side(p);
        out.push({
          at,
          message: backToStart ? "Der Bildpunkt liegt auf der falschen Seite von g." : "Der Bildpunkt ist nicht gleich weit von g entfernt.",
          why: backToStart ? "Der Bildpunkt ist über g hinaus wieder auf die Seite des Ausgangspunkts geraten." : "Der Abstand zu g muss auf beiden Seiten gleich groß sein.",
          tag: backToStart ? "falsche Seite" : "Abstand verzählt",
          next: "Zähle den Weg vom Punkt bis g genau und gehe ihn auf der anderen Seite noch einmal.", row,
        });
      }
      if (level === 3) {
        out.push({ at: [2 * (p[1] - swapC) - p[0], p[1]], message: "Bei einer schrägen Geraden gehst du schräg durch die Kästchen auf g zu, nicht waagerecht.", why: "Der Weg zu g verläuft senkrecht zur schrägen Geraden, also schräg durch die Kästchen.", tag: "waagerecht gespiegelt", next: "Gehe schräg durch die Kästchen auf g zu.", row });
        out.push({ at: [p[0], 2 * (p[0] + swapC) - p[1]], message: "Bei einer schrägen Geraden gehst du schräg durch die Kästchen auf g zu, nicht senkrecht.", why: "Der Weg zu g verläuft senkrecht zur schrägen Geraden, also schräg durch die Kästchen.", tag: "senkrecht gespiegelt", next: "Gehe schräg durch die Kästchen auf g zu.", row });
        if (swapC !== 0) out.push({ at: [p[1], p[0]], message: "Nur bei einer Geraden durch den Nullpunkt tauschen x und y einfach die Plätze. Diese Gerade ist verschoben.", why: "Bei einer verschobenen Geraden genügt das Vertauschen der Koordinaten nicht.", tag: "Koordinaten vertauscht", next: "Verschiebe nach dem Vertauschen noch um den Wert, um den g verschoben ist.", row });
      }
      return out.filter((m) => inGrid(m.at, xMax, yMax));
    };
    const gaps = (): Inline[] => imgs.flatMap((q, i) => {
      const p = pts[i];
      const mx = [mistakeD(p[0], `Das ist die x-Koordinate von ${names[i]}.`, { why: level === 1 ? "Beim Spiegeln an der senkrechten Geraden ändert sich die x-Koordinate." : "Beim Spiegeln ändert sich die Koordinate, die quer zur Geraden zeigt.", tag: "Kopie statt Spiegelung", next: "Vergleiche den Abstand von Punkt und Bildpunkt zur Geraden.", row: i + 1 })];
      const my = [mistakeD(p[1], `Das ist die y-Koordinate von ${names[i]}.`, { why: level === 2 ? "Beim Spiegeln an der waagerechten Geraden ändert sich die y-Koordinate." : "Beim Spiegeln ändert sich die Koordinate, die quer zur Geraden zeigt.", tag: "Kopie statt Spiegelung", next: "Vergleiche den Abstand von Punkt und Bildpunkt zur Geraden.", row: i + 1 })];
      const out: Inline[] = [`${i ? "   " : ""}${pr(names[i])}(`, num(q[0], { mistakes: level === 2 ? [] : level === 3 ? [mistakeD(p[0], "Das ist die x-Koordinate des Ausgangspunkts. Vergleiche Punkt und Bildpunkt genau.", { why: "Der Bildpunkt hat eine andere x-Koordinate als der Ausgangspunkt.", tag: "x nicht gespiegelt", next: "Vertausche x und y und beachte die Verschiebung von g.", row: i + 1 })] : mx }), " | ", num(q[1], { mistakes: level === 1 ? [] : level === 3 ? [mistakeD(p[1], "Das ist die y-Koordinate des Ausgangspunkts. Vergleiche Punkt und Bildpunkt genau.", { why: "Der Bildpunkt hat eine andere y-Koordinate als der Ausgangspunkt.", tag: "y nicht gespiegelt", next: "Vertausche x und y und beachte die Verschiebung von g.", row: i + 1 })] : my }), ")"];
      return out;
    });
    const hint = level === 3
      ? `Gehe von ${names[0]}(${pts[0].join("|")}) schräg durch die Kästchen bis g: Wie viele Kästchendiagonalen sind es?`
      : `Zähle von ${names[0]}(${pts[0].join("|")}) senkrecht bis g: Wie viele Einheiten?`;
    const expl = imgs.map((q, i) => `${names[i]}(${pts[i].join("|")}) → ${pr(names[i])}(${q.join("|")})`).join(", ") + "." +
      (level === 3 ? (swapC === 0 ? " Bei dieser Geraden tauschen x- und y-Koordinate die Plätze." : ` Hier gilt: neues x = altes y ${swapC > 0 ? "−" : "+"} ${Math.abs(swapC)}, neues y = altes x ${swapC > 0 ? "+" : "−"} ${Math.abs(swapC)}.`) : "");
    const intro = `Die Gerade g geht durch P(${P1.join("|")}) und Q(${P2.join("|")}).`;
    const showCoord: Content = { ...(coord(false) as Extract<Content, { t: "coord" }>), polygons: [{ points: pts }, { points: imgs }], points: [...pts.map((p, i) => ({ at: p, label: names[i] })), ...imgs.map((q, i) => ({ at: q, label: pr(names[i]) }))] };
    const mirrorText = (p: Pt, q: Pt, i: number): string => level === 1
      ? `${names[i]}(${p.join("|")}) liegt ${Math.abs(p[0] - P1[0])} Einheiten ${p[0] < P1[0] ? "links" : "rechts"} von g; ${pr(names[i])} liegt genauso weit auf der anderen Seite: ${pr(names[i])}(${q.join("|")}).`
      : level === 2
        ? `${names[i]}(${p.join("|")}) liegt ${Math.abs(p[1] - P1[1])} Einheiten ${p[1] < P1[1] ? "unter" : "über"} g; ${pr(names[i])} liegt genauso weit auf der anderen Seite: ${pr(names[i])}(${q.join("|")}).`
        : `${names[i]}(${p.join("|")}) → ${pr(names[i])}(${q.join("|")}): schräg über g gespiegelt${swapC === 0 ? "; dabei tauschen x- und y-Koordinate die Plätze" : `; neues y = altes x ${swapC > 0 ? "+" : "−"} ${Math.abs(swapC)}`}.`;
    const workedAll: WorkedLine[] = [
      { title: "Gerade g", text: `g verläuft ${kind}. Jeder Punkt wird senkrecht zu g gespiegelt.` },
      ...imgs.map((q, i) => ({ title: `${names[i]} → ${pr(names[i])}`, text: mirrorText(pts[i], q, i) })),
      { title: "Probe", text: level === 3 ? "Punkt und Bildpunkt sind gleich weit von g entfernt, und die Verbindungsstrecke steht senkrecht auf g." : `Punkt und Bildpunkt sind gleich weit von g entfernt; die ${level === 1 ? "y-Koordinate" : "x-Koordinate"} bleibt gleich.` },
      { title: "Skizze", text: "Ausgangsfigur, Gerade g und Bildfigur.", show: [showCoord] },
    ];
    if (level === 1) {
      const askChange = rng() < 0.5; // Frage zufällig drehen, damit nicht immer „y-Koordinate“ richtig ist
      const cmp = "Vergleiche die Koordinaten von " + names[0] + " und " + pr(names[0]) + ": Welche Zahl ";
      const worked2: WorkedLine[] = [
        { title: "Ablesen", text: `${names[0]}(${pts[0].join("|")}) und ${pr(names[0])}(${imgs[0].join("|")}) vergleichen.` },
        { title: "Vergleich", text: `Die y-Koordinate bleibt ${pts[0][1]}; die x-Koordinate ändert sich von ${pts[0][0]} zu ${imgs[0][0]}.` },
        { title: "Probe", text: "Beide Punkte sind gleich weit von g entfernt." },
      ];
      return {
        steps: [
          { ...step(`${intro} Spiegle das Dreieck ${names.join("")} an g. Setze die Bildpunkte.`, [coord(true)], hint, `g ist ${kind}. ` + expl), hintRetry: `Von ${names[0]}(${pts[0].join("|")}) bis g sind es ${Math.abs(pts[0][0] - P1[0])} ${Math.abs(pts[0][0] - P1[0]) === 1 ? "Einheit" : "Einheiten"} nach ${pts[0][0] < P1[0] ? "rechts" : "links"}. Auf der anderen Seite liegt ${pr(names[0])} genauso weit.`, worked: workedAll },
          { ...step("Vergleiche die Koordinaten von Punkt und Bildpunkt.", [{ ...(coord(false) as Extract<Content, { t: "coord" }>), polygons: [{ points: pts }, { points: imgs }], points: [...pts.map((p, i) => ({ at: p, label: names[i] })), ...imgs.map((q, i) => ({ at: q, label: pr(names[i]) }))] },
            text(`${names[0]}(${pts[0].join("|")}) wird auf ${pr(names[0])}(`, num(imgs[0][0], { mistakes: [mistakeD(pts[0][0], `Das ist die x-Koordinate von ${names[0]}.`, { why: "Beim Spiegeln an einer senkrechten Geraden ändert sich die x-Koordinate.", tag: "Kopie statt Spiegelung", next: "Zähle den x-Abstand von A bis g und gehe ihn auf der anderen Seite weiter.", row: 1 })] }), " | ", num(imgs[0][1]), ") abgebildet."),
            askChange
              ? text("Bei der Spiegelung an g ändert sich die ", { ...sel(["x-Koordinate", "y-Koordinate"], 0), mistakes: [{ option: 1, message: cmp + "hat sich verändert?", why: "Nur die Koordinate quer zur Geraden ändert sich, die andere bleibt gleich.", tag: "Koordinate verglichen", next: "Vergleiche die x-Werte und die y-Werte von Punkt und Bildpunkt.", row: 1 }] }, ".")
              : text("Bei der Spiegelung an g bleibt die ", { ...sel(["x-Koordinate", "y-Koordinate"], 1), mistakes: [{ option: 0, message: cmp + "ist gleich geblieben?", why: "Die Koordinate quer zur Geraden ändert sich; die andere bleibt gleich.", tag: "Koordinate verglichen", next: "Vergleiche die x-Werte und die y-Werte von Punkt und Bildpunkt.", row: 1 }] }, " gleich.")],
            `Lies bei ${names[0]}(${pts[0].join("|")}) den x-Wert und den y-Wert ab. Vergleiche dann beide mit ${pr(names[0])}.`, `${pr(names[0])}(${imgs[0].join("|")}). g ist senkrecht: Beim Spiegeln ändert sich nur die x-Koordinate, die y-Koordinate bleibt gleich.`), hintRetry: `Lies bei ${names[0]}(${pts[0].join("|")}) den x-Wert ab: Er ist ${pts[0][0]}. Vergleiche ihn mit dem x-Wert von ${pr(names[0])}.`, worked: worked2 },
        ],
      };
    }
    const figName = n === 3 ? "Dreieck" : n === 4 ? "Viereck" : "Fünfeck";
    return {
      steps: [{ ...step(`${intro} Spiegle das ${figName} ${names.join("")} an g. Setze die Bildpunkte und gib ihre Koordinaten an.`, [coord(true), text(...gaps())], hint, expl), hintRetry: level === 2
        ? `Von ${names[0]}(${pts[0].join("|")}) bis g sind es ${Math.abs(pts[0][1] - P1[1])} ${Math.abs(pts[0][1] - P1[1]) === 1 ? "Einheit" : "Einheiten"} nach ${pts[0][1] < P1[1] ? "oben" : "unten"}. Auf der anderen Seite liegt ${pr(names[0])} genauso weit.`
        : `Gehe von ${names[0]}(${pts[0].join("|")}) ${String(Math.abs(pts[0][1] - pts[0][0] - swapC) / 2).replace(".", ",")} Kästchen schräg bis g. Auf der anderen Seite geht es genauso weit weiter.`, worked: workedAll }],
    };
  }
  throw new Error("achsenspiegelung-koordinaten: keine Aufgabe");
}

// achsensym-ergaenzen -------------------------------------------------------------------

function allCells(cols: number, rows: number): Cell[] {
  const out: Cell[] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) out.push([x, y]);
  return out;
}

function shadeTask(cols: number, rows: number, given: Cell[], exact: Cell[], extra: Partial<Extract<Content, { t: "grid" }>>): Content {
  const g = cellSet(given);
  const cells = allCells(cols, rows).filter((c) => !g.has(cellKey(c)));
  return { t: "grid", cols, rows, filled: given, ...extra, shade: { gap: "shade", cells, answer: exact.length, exact } };
}

function achsensymErgaenzen(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 300; attempt++) {
    let cols: number, rows: number, ax: Axis, full: Cell[], name = "";
    if (level === 1) {
      const useMotif = rng() < 0.7;
      let cells: Cell[];
      if (useMotif) { const m = pick(rng, SMALL_MOTIFS); cells = motifCells(m); name = m.name; }
      else {
        const half = randomBlob(rng, randInt(rng, 3, 6), 3, 4, [2, randInt(rng, 0, 3)]);
        cells = uniqCells([...half, ...half.map(([x, y]) => [5 - x, y] as Cell)]);
      }
      const b = cellsBox(cells);
      cols = 12; rows = 7;
      const ox = randInt(rng, 2, cols - (b.x1 - b.x0) - 2), oy = randInt(rng, 1, rows - (b.y1 - b.y0) - 1);
      full = shiftCells2(normCells(cells), ox, oy);
      ax = { kind: "v", x: ox + (b.x1 - b.x0) / 2 };
    } else if (level === 2) {
      const m = pick(rng, [...BIG_MOTIFS, ...SMALL_MOTIFS.filter((s) => motifCells(s).length >= 10)]);
      const cells = turnCells(motifCells(m), rng() < 0.5 ? 1 : 3);
      const b = cellsBox(cells);
      cols = Math.max(12, b.x1 + 4); rows = b.y1 - b.y0 + 3;
      const ox = randInt(rng, 1, cols - b.x1 - 1), oy = randInt(rng, 1, rows - b.y1 - 1);
      full = shiftCells2(cells, ox, oy);
      ax = { kind: "h", y: oy + (b.y1 - b.y0) / 2 };
      name = "";
    } else {
      cols = 10; rows = 10;
      const c = randInt(rng, -1, 1);
      ax = rng() < 0.5 ? { kind: "d", c } : { kind: "a", c: 10 + c };
      const blob = randomBlob(rng, randInt(rng, 6, 9), cols, rows);
      const mapC = (cl: Cell): Cell => { const q = mirror([cl[0] + 0.5, cl[1] + 0.5], ax); return [Math.round(q[0] - 0.5), Math.round(q[1] - 0.5)]; };
      full = uniqCells([...blob, ...blob.map(mapC)]);
      if (!full.every(([x, y]) => x >= 0 && y >= 0 && x < cols && y < rows)) continue;
    }
    // gegebene Kästchen: eine Seite (Kästchen auf der Achse zählen dazu)
    const mapC = (cl: Cell): Cell => { const q = mirror([cl[0] + 0.5, cl[1] + 0.5], ax); return [Math.round(q[0] - 0.5), Math.round(q[1] - 0.5)]; };
    const s = rng() < 0.5 ? -1 : 1;
    const centerSide = (cl: Cell) => sideOf([cl[0] + 0.5, cl[1] + 0.5], ax);
    let given = full.filter((cl) => centerSide(cl) === s || centerSide(cl) === 0);
    // mittel/schwer: manchmal liegen schon einzelne Bildkästchen auf der anderen Seite
    if (level >= 2 && rng() < 0.4) {
      const other = full.filter((cl) => centerSide(cl) === -s);
      given = [...given, ...sample(rng, other, Math.min(2, Math.floor(other.length / 4)))];
    }
    const gSet = cellSet(given);
    const exact = uniqCells(given.map(mapC)).filter((cl) => !gSet.has(cellKey(cl)));
    const maxN = level === 1 ? 6 : level === 2 ? 12 : 10;
    if (exact.length < 3 || exact.length > maxN || given.length < 3) continue;
    if (!exact.every(([x, y]) => x >= 0 && y >= 0 && x < cols && y < rows)) continue;
    if (level === 3 && !connected(uniqCells([...given, ...exact]))) continue;
    const grid = shadeTask(cols, rows, given, exact, { lines: [axisLine(ax, cols, rows, "a")] });
    const hint = level === 3
      ? `Die Achse a ist schräg. Prüfe im Kästchenpapier mit ${cols} Spalten, welche gefärbten Kästchen gegenüber fehlen.`
      : "Suche ein gefärbtes Kästchen ohne Gegenstück an a: Welches Spiegelbild fehlt?";
    const expl = `Es fehlen ${exact.length} Kästchen: die Spiegelbilder der Kästchen, die noch kein Gegenstück haben${name ? `. Es entsteht ${articleFor(name)} ${name}` : ""}. Zähle zuerst die gefärbten Kästchen ohne Gegenstück; spiegle dann nur diese, nicht die ganze Figur.`;
    const finished = uniqCells([...given, ...exact]);
    const worked: WorkedLine[] = [
      { title: "Gegenstücke prüfen", text: "Zähle die gefärbten Kästchen, die auf der anderen Seite der Achse noch kein Spiegelbild haben." },
      { title: "Spiegeln", text: `Spiegle genau diese Kästchen an a: Es fehlen ${exact.length} Kästchen.` },
      { title: "Probe", text: "Jedes gefärbte Kästchen hat jetzt ein gleich weit entferntes Gegenstück auf der anderen Seite der Achse." },
      { title: "Skizze", text: "So sieht die fertige Figur aus.", show: [{ t: "grid", cols, rows, filled: finished, lines: [axisLine(ax, cols, rows, "a")] }] },
    ];
    const shadeStep: Step = { ...step("Färbe möglichst wenige Kästchen, sodass die Figur achsensymmetrisch zur Achse a wird.", [grid], hint, expl), hintRetry: level === 3
      ? `Gehe im ${cols}-Spalten-Papier von einem gefärbten Kästchen schräg zur Achse a. Fehlt dort das Spiegelbild?`
      : "Gehe von einem gefärbten Kästchen senkrecht zur Achse a und gleich weit weiter. Fehlt dort ein gefärbtes Kästchen?", worked };
    if (level === 1) return { steps: [shadeStep] };
    const right = "Jedes gefärbte Kästchen hat sein Spiegelbild auf der anderen Seite der Achse.";
    const wrong = ["Nur die Kästchen auf der einen Seite müssen ein Gegenstück haben.", "Es müssen genauso viele Kästchen auf beiden Seiten liegen, egal wo."];
    const opts = shuffle(rng, [right, ...wrong]);
    const checkStep: Step = { ...step("Woran erkennst du, dass die Figur fertig ist?", [
      text({ ...sel(opts, opts.indexOf(right)), mistakes: wrong.map((option) => ({ option: opts.indexOf(option), message: option === wrong[0] ? "Achsensymmetrie verlangt für jedes gefärbte Kästchen ein Gegenstück auf der anderen Seite." : "Die Kästchen müssen spiegelbildlich zueinander liegen, nicht nur gleich viele sein.", why: option === wrong[0] ? "Jedes gefärbte Kästchen braucht ein Spiegelbild auf der anderen Seite." : "Nicht die Anzahl, sondern die spiegelbildliche Lage entscheidet.", tag: "Kriterium geprüft", next: "Prüfe für jedes gefärbte Kästchen, ob es ein Gegenstück hat.", row: 1 })) }),
    ], `Prüfe im ${cols}-Spalten-Papier: Hat jedes gefärbte Kästchen an a ein Gegenstück?`, "Genau dann, wenn jedes gefärbte Kästchen sein Spiegelbild auf der anderen Seite der Achse hat."), worked: [
      { title: "Kriterium", text: "Achsensymmetrisch heißt: Beim Falten entlang a fällt jedes Kästchen auf ein anderes gefärbtes Kästchen." },
      { title: "Prüfen", text: "Gehe jedes gefärbte Kästchen durch und suche sein Gegenstück gleich weit auf der anderen Seite." },
      { title: "Probe", text: "Falte in Gedanken entlang a: Die gefärbte Figur fällt genau auf sich selbst." },
    ] };
    return { steps: [shadeStep, checkStep] };
  }
  throw new Error("achsensym-ergaenzen: keine Aufgabe");
}
const shiftCells2 = (cells: Cell[], dx: number, dy: number): Cell[] => cells.map(([x, y]) => [x + dx, y + dy]);
function articleFor(name: string): string {
  const f = ["Krone", "Rakete", "Brücke", "Tanne", "Katze", "Kirche", "Blume"];
  const n = ["Herz", "Haus", "Tor", "Flugzeug", "Männchen", "Schiff"];
  return f.includes(name) ? "eine" : n.includes(name) ? "ein" : "ein";
}

// achsenspiegelung-eigenschaften --------------------------------------------------------------

function claimsTable(claims: Claim[]): Content {
  return { t: "table", head: [["Aussage"], ["richtig oder falsch?"]], rows: claims.map((c, i) => [[`(${i + 1}) ${c.text}`], [rfSelect(c, i)]]) };
}
/** ausführlicher Lösungsweg: eine Zeile je Aussage (Begründung, Urteil) – Fehlerkarten zeigen nach dem 2. Versuch auf ihre Zeile */
const claimsWorked = (claims: Claim[]): WorkedLine[] => claims.map((c, i) => ({ title: `Aussage (${i + 1})`, text: (c.ok ? c.whyOk || c.why : c.why) || c.text, calc: [c.ok ? "→ richtig" : "→ falsch"] }));
/** Schritt „Richtig oder falsch?“ mit Lösungsweg je Aussage */
const rfStep = (instruction: string, content: Content[], hint: string, claims: Claim[]): Step => ({ ...step(instruction, content, hint, claimsExplanation(claims)), worked: claimsWorked(claims) });
/** Lösungsweg: jede Aussage mit Nummer und Begründung (falsche zuerst) – die Begründung hat immer ein eigenes Subjekt */
function claimsExplanation(claims: Claim[]): string {
  const nr = (c: Claim) => `(${claims.indexOf(c) + 1})`;
  const wrong = claims.filter((c) => !c.ok);
  const right = claims.filter((c) => c.ok);
  const part = (c: Claim) => `${nr(c)} ${c.ok ? c.whyOk || c.why : c.why}`.trim();
  return (wrong.length ? `Falsch ${wrong.length > 1 ? "sind" : "ist"} ${list(wrong.map(nr))}. ` + wrong.map(part).join(" ") : "Alle Aussagen sind richtig.") +
    (right.length ? ` Richtig ${right.length > 1 ? "sind" : "ist"} ${list(right.map(nr))}.${right.some((c) => c.whyOk || c.why) ? " " + right.filter((c) => c.whyOk || c.why).map(part).join(" ") : ""}` : "");
}

/** Prüffrage zur ersten Aussage, ohne die Lösung zu nennen */
function claimCheckAchse(c: Claim): string {
  const t = c.text;
  if (/Winkel/.test(t)) return "Bleibt ein rechter Winkel rechtwinklig?";
  if (/senkrecht/.test(t)) return "Steht PP′ senkrecht auf der Achse?";
  if (/halbiert/.test(t)) return "Teilt die Achse PP′ in der Mitte?";
  if (/auf der Achse/.test(t)) return "Bleibt ein Punkt auf der Achse liegen?";
  if (/gleich lang/.test(t)) return "Bleibt eine Strecke gleich lang?";
  if (/größer/.test(t)) return "Wird das Bild weiter weg größer?";
  if (/Umlaufsinn/.test(t)) return "Kehrt sich der Umlaufsinn um?";
  if (/Schneidet/.test(t)) return "Bleibt der Schnittpunkt mit der Achse liegen?";
  if (/Strecke parallel zur Achse/.test(t)) return "Bleibt eine Strecke parallel zur Achse?";
  if (/parallel/.test(t)) return "Ist PP′ parallel zur Achse?";
  return "Vergleiche Punkt und Bildpunkt zur Achse.";
}

function spiegelEigenschaften(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const pName = pick(rng, ["P", "Q", "R", "S", "T"]);
    const vertical = rng() < 0.5;
    const dd = vertical ? randInt(rng, 2, 6) : randInt(rng, 2, 4);
    const sgn = rng() < 0.5 ? -1 : 1;
    const ax: Axis = vertical ? { kind: "v", x: 7 } : { kind: "h", y: 5 };
    const p: Pt = vertical ? [7 + sgn * dd, randInt(rng, 2, 8)] : [randInt(rng, 2, 12), 5 + sgn * dd];
    const q = mirror(p, ax);
    const sides = vertical ? ["links", "rechts"] : ["oberhalb", "unterhalb"];
    const [sideP, sideQ] = sgn < 0 ? sides : [sides[1], sides[0]];
    const P1 = pr(pName);
    // je Aussagentyp eine Aussage (richtige oder falsche Fassung), damit sich keine zwei Aussagen gegenseitig verraten
    const types: Claim[][] = [
      [{ text: `${P1} ist ${dd} Kästchen von a entfernt.`, ok: true, why: "", whyOk: `Punkt und Bildpunkt sind gleich weit von a entfernt: ${dd} Kästchen.` },
        { text: `${P1} ist ${2 * dd} Kästchen von a entfernt.`, ok: false, why: `${P1} ist genauso weit von a entfernt wie ${pName}: ${dd} Kästchen.` }],
      [{ text: `${pName} und ${P1} sind ${2 * dd} Kästchen voneinander entfernt.`, ok: true, why: "", whyOk: `Von ${pName} bis a sind es ${dd} Kästchen und von a bis ${P1} noch einmal ${dd}: zusammen ${2 * dd}.` },
        { text: `${pName} und ${P1} sind ${dd} Kästchen voneinander entfernt.`, ok: false, why: `Zwischen ${pName} und ${P1} liegen zweimal ${dd}, also ${2 * dd} Kästchen.` }],
      [{ text: `${P1} liegt ${sideQ} von a.`, ok: true, why: "", whyOk: "Der Bildpunkt liegt immer auf der anderen Seite der Achse." },
        { text: `${P1} liegt wie ${pName} ${sideP} von a.`, ok: false, why: "Der Bildpunkt liegt auf der anderen Seite der Achse." }],
      [{ text: `Die Achse a liegt genau in der Mitte zwischen ${pName} und ${P1}.`, ok: true, why: "", whyOk: `Punkt und Bildpunkt sind gleich weit von a entfernt, die Achse halbiert die Strecke ${pName}${P1}.` },
        { text: `${P1} liegt näher an der Achse a als ${pName}.`, ok: false, why: `Punkt und Bildpunkt sind gleich weit von a entfernt.` }],
    ];
    let claims: Claim[] = [];
    for (let g = 0; g < 50; g++) {
      claims = sample(rng, types, 3).map((t) => pick(rng, t));
      if (claims.some((c) => c.ok) && claims.some((c) => !c.ok)) break;
    }
    const showImage = rng() < 0.5;
    const grid: Content = { t: "grid", cols: 14, rows: 10, lines: [axisLine(ax, 14, 10, "a")], points: [{ at: p, label: pName }, ...(showImage ? [{ at: q, label: P1 }] : [])] };
    return {
      steps: [{ ...rfStep(showImage ? `Richtig oder falsch? ${P1} ist der Bildpunkt von ${pName} bei der Spiegelung an a.` : `Richtig oder falsch? ${pName} wird an der Achse a gespiegelt. Der Bildpunkt heißt ${P1}.`, [grid, claimsTable(claims)],
        `Zähle von ${pName} die Kästchen bis zur Achse a. Auf den 2 Seiten liegt ${P1} gleich weit.`, claims), hintRetry: `Gehe von ${pName}(${p.join("|")}) senkrecht bis a: Das sind ${dd} Kästchen. Trage dieselbe Länge auf der anderen Seite ab.` }],
    };
  }
  const pool2: Claim[] = [
    { text: "Die Verbindungsstrecke von P und P′ steht senkrecht auf der Achse.", ok: true, why: "", whyOk: "Du gehst von P senkrecht auf die Achse zu und auf der anderen Seite gleich weit weiter." },
    { text: "Die Verbindungsstrecke von P und P′ ist parallel zur Achse.", ok: false, why: "PP′ steht senkrecht auf der Achse, sie ist nicht parallel." },
    { text: "Die Achse halbiert die Strecke von P nach P′.", ok: true, why: "", whyOk: "P und P′ sind gleich weit von der Achse entfernt, die Achse liegt genau in der Mitte." },
    { text: "Ein Punkt auf der Achse bleibt beim Spiegeln, wo er ist.", ok: true, why: "", whyOk: "Ein Punkt auf der Achse ist sein eigener Bildpunkt." },
    { text: "Ein Punkt auf der Achse hat keinen Bildpunkt.", ok: false, why: "Ein Punkt auf der Achse ist sein eigener Bildpunkt." },
    { text: "Eine Strecke und ihre Bildstrecke sind gleich lang.", ok: true, why: "", whyOk: "Beim Spiegeln bleiben alle Längen gleich." },
    { text: "Je weiter eine Figur von der Achse entfernt ist, desto größer wird ihr Bild.", ok: false, why: "Das Bild ist immer genauso groß wie die Figur." },
    { text: "Ein Winkel und sein Bildwinkel sind gleich groß.", ok: true, why: "", whyOk: "Beim Spiegeln bleiben alle Winkel gleich groß." },
    { text: "Beim Spiegeln wird ein rechter Winkel zu einem spitzen Winkel.", ok: false, why: "Winkel bleiben beim Spiegeln gleich groß." },
    { text: "Ist ABC gegen den Uhrzeigersinn beschriftet, so ist A′B′C′ im Uhrzeigersinn beschriftet.", ok: true, why: "", whyOk: "Beim Spiegeln wird die Figur umgeklappt: Der Umlaufsinn kehrt sich um." },
    { text: "Eine Strecke parallel zur Achse ist auch nach dem Spiegeln parallel zur Achse.", ok: true, why: "", whyOk: "Alle Punkte der Strecke haben denselben Abstand zur Achse. Ihre Bildpunkte haben diesen Abstand genauso." },
    { text: "Schneidet eine Gerade die Achse, schneidet ihr Bild die Achse an einer anderen Stelle.", ok: false, why: "Der Schnittpunkt liegt auf der Achse und bleibt deshalb liegen: Gerade und Bildgerade schneiden die Achse im selben Punkt." },
  ];
  const pool3: Claim[] = [
    { text: "Ein Kreis hat keine Symmetrieachse.", ok: false, why: "Jede Gerade durch den Mittelpunkt ist eine Symmetrieachse des Kreises: Er hat unendlich viele." },
    { text: "Bei jedem Parallelogramm sind die Diagonalen Symmetrieachsen.", ok: false, why: "Ein Parallelogramm, das weder Rechteck noch Raute ist, hat gar keine Symmetrieachse." },
    { text: "Bei jedem Rechteck sind die Diagonalen Symmetrieachsen.", ok: false, why: "Beim Rechteck sind die Mittellinien Achsen, die Diagonalen nur beim Quadrat." },
    { text: "Bei jedem Quadrat sind die Diagonalen Symmetrieachsen.", ok: true, why: "", whyOk: "Beim Quadrat liegen die Ecken beim Falten an einer Diagonalen genau aufeinander." },
    { text: "Bei jeder Raute sind die Diagonalen Symmetrieachsen.", ok: true, why: "", whyOk: "Bei der Raute liegen die Ecken beim Falten an einer Diagonalen genau aufeinander." },
    { text: "Jedes gleichseitige Dreieck hat genau drei Symmetrieachsen.", ok: true, why: "", whyOk: "Je eine Achse geht durch eine Ecke und die Mitte der gegenüberliegenden Seite." },
    { text: "Jedes Rechteck hat genau vier Symmetrieachsen.", ok: false, why: "Ein Rechteck, das kein Quadrat ist, hat nur zwei Achsen." },
    { text: "Jedes Quadrat hat genau vier Symmetrieachsen.", ok: true, why: "", whyOk: "Das Quadrat hat zwei Mittellinien und zwei Diagonalen als Achsen." },
    { text: "Eine Strecke hat genau eine Symmetrieachse.", ok: false, why: "Eine Strecke hat zwei Achsen: ihre Mittelsenkrechte und die Gerade, auf der sie liegt." },
    { text: "Jedes Drachenviereck hat mindestens zwei Symmetrieachsen.", ok: false, why: "Ein Drachenviereck, das keine Raute ist, hat genau eine Achse." },
    { text: "Jedes gleichschenklige Trapez hat mindestens eine Symmetrieachse.", ok: true, why: "", whyOk: "Die Mittelsenkrechte der beiden parallelen Seiten ist eine Symmetrieachse." },
    { text: "Ein Halbkreis hat genau eine Symmetrieachse.", ok: true, why: "", whyOk: "Nur die Gerade durch den Mittelpunkt, die senkrecht auf dem Durchmesser steht, ist eine Achse." },
  ];
  const claims = pickClaims(rng, level === 2 ? pool2 : pool3, 4);
  return {
    steps: [{ ...rfStep(level === 2 ? "Richtig oder falsch? P′ ist der Bildpunkt von P bei der Spiegelung an einer Achse; P liegt nicht auf der Achse." : "Richtig oder falsch?", [claimsTable(claims)],
      level === 2 ? `Zu Aussage 1: ${claimCheckAchse(claims[0])}` : "Prüfe Aussage 1 an einem Gegenbeispiel: Gibt es eine Figur, für die sie nicht stimmt?",
      claims), hintRetry: level === 2
        ? "Zeichne eine Achse, einen Punkt P und seinen Bildpunkt P′. Vergleiche deine Skizze mit Aussage 1."
        : "Zeichne die Figur aus Aussage 1 und falte sie in Gedanken. Welche Faltlinien legen beide Hälften genau aufeinander?" }],
  };
}

// achsenspiegelung-zweifach ------------------------------------------------------------------

function zweifach(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 300; attempt++) {
    if (level === 1) {
      const vertical = rng() < 0.6;
      const cols = vertical ? 18 : 12, rows = vertical ? 8 : 14;
      const along = vertical ? cols : rows;
      const a = randInt(rng, 3, 6), d = randInt(rng, 2, 4), b = a + d;
      const pos = randInt(rng, 1, a - 1);
      const other = randInt(rng, 1, (vertical ? rows : cols) - 1);
      let p: Pt = vertical ? [pos, other] : [other, pos];
      let ax1: Axis = vertical ? { kind: "v", x: a } : { kind: "h", y: a };
      let ax2: Axis = vertical ? { kind: "v", x: b } : { kind: "h", y: b };
      let p1 = mirror(p, ax1), p2 = mirror(p1, ax2);
      if (!inGrid(p2, cols, rows) || (vertical ? p2[0] : p2[1]) > along - 1) continue;
      // halbe Fälle gespiegelt: P rechts bzw. unten, Achsen links bzw. oben
      const flip = rng() < 0.5;
      const fl = (q: Pt): Pt => (flip ? (vertical ? [cols - q[0], q[1]] : [q[0], rows - q[1]]) : q);
      if (flip) {
        p = fl(p); p1 = fl(p1); p2 = fl(p2);
        ax1 = vertical ? { kind: "v", x: cols - a } : { kind: "h", y: rows - a };
        ax2 = vertical ? { kind: "v", x: cols - b } : { kind: "h", y: rows - b };
      }
      if (sideOf(p1, ax2) === 0) continue; // P′ läge genau auf b: dann fielen P′ und P″ zusammen
      const back: GpMistake = { at: p, message: "Das wäre wieder P. Spiegle P′ jetzt an der Achse b, nicht noch einmal an a.", why: "Die zweite Spiegelung muss an der anderen Achse b geschehen.", tag: "falsche Achse", next: "Nimm für den zweiten Schritt die Achse b.", row: 3 };
      const grid: Content = { t: "grid", cols, rows, lines: [axisLine(ax1, cols, rows, "a"), axisLine(ax2, cols, rows, "b")], points: [{ at: p, label: "P" }],
        place: [gp("P′", p1, undefined, mirrorMistakes(p, ax1, p1, cols, rows, 1)), gp("P″", p2, undefined, [...mirrorMistakes(p1, ax2, p2, cols, rows, 3), back].filter((m) => inGrid(m.at, cols, rows)))] };
      const dirWord = vertical ? (flip ? "links" : "rechts") : (flip ? "oberhalb" : "unterhalb");
      const workedFirst: WorkedLine[] = [
        { title: "Achse a", text: `P wird an a gespiegelt: ${mirrorWords("P", p, ax1)}.` },
        { title: "P′", text: `P′ liegt auf der anderen Seite von a: P′(${p1.join("|")}).` },
        { title: "Achse b", text: `Jetzt wird P′ an b gespiegelt: ${mirrorWords("P′", p1, ax2, "b", "P″")}.` },
        { title: "P″", text: `P″(${p2.join("|")}).` },
        { title: "Skizze", text: "P, beide Achsen, P′ und P″.", show: [{ t: "grid", cols, rows, lines: [axisLine(ax1, cols, rows, "a"), axisLine(ax2, cols, rows, "b")], points: [{ at: p, label: "P" }, { at: p1, label: "P′" }, { at: p2, label: "P″" }] }] },
      ];
      const workedSecond: WorkedLine[] = [
        { title: "Achsenabstand", text: `Die Achsen a und b sind ${d} Kästchen voneinander entfernt.` },
        { title: "Doppelter Weg", text: `Bei zwei Spiegelungen zählt man den Weg zwischen den Achsen zweimal: 2 · ${d} = ${2 * d} Kästchen.` },
        { title: "Ergebnis", text: `P″ liegt ${2 * d} Kästchen ${dirWord} von P.` },
      ];
      return {
        steps: [
          { ...step("Spiegle P an der Achse a. Spiegle dann P′ an der Achse b.", [grid], `Zähle von P(${p.join("|")}) bis a. Wie weit liegt P′ auf der anderen Seite?`,
            `${mirrorWords("P", p, ax1)}; ${mirrorWords("P′", p1, ax2, "b", "P″")}.`), hintRetry: `Von P(${p.join("|")}) bis a sind es ${ax1.kind === "v" ? Math.abs(p[0] - ax1.x) : Math.abs(p[1] - ax1.y)} Kästchen. Auf der anderen Seite liegt P′ genauso weit von a.`, worked: workedFirst },
          { ...step(`Wie weit liegt P″ ${dirWord} ${vertical ? "von" : "von"} P?`, [
            { t: "grid", cols, rows, lines: [axisLine(ax1, cols, rows, "a"), axisLine(ax2, cols, rows, "b")], points: [{ at: p, label: "P" }, { at: p1, label: "P′" }, { at: p2, label: "P″" }] },
            text(`P″ liegt `, num(2 * d, { mistakes: [mistakeD(d, "Das ist der Abstand der beiden Achsen. P″ liegt doppelt so weit von P entfernt.", { why: "Der Weg zwischen den Achsen wird bei zwei Spiegelungen zweimal durchlaufen.", tag: "einfacher Achsenabstand", next: "Zähle den Abstand der beiden Achsen und verdopple ihn.", row: 1 })] }), ` Kästchen ${dirWord} von P. Die Achsen sind ${d} Kästchen voneinander entfernt.`),
          ], `Die Achsen a und b sind ${d} Kästchen voneinander entfernt. Wie weit liegt P″ dann von P?`, `P″ liegt 2 · ${d} = ${2 * d} Kästchen ${dirWord} von P: doppelter Achsenabstand.`), worked: workedSecond },
        ],
      };
    }
    // Dreieck an zwei Achsen: parallel (Verschiebung), senkrecht (Punktspiegelung), unter 45° (Vierteldrehung)
    const cols = 16, rows = 12;
    const kind = level === 2 ? pick(rng, ["parallel", "parallel", "senkrecht"]) : pick(rng, ["senkrecht", "schraeg"]);
    let ax1: Axis, ax2: Axis;
    let d = 0;
    let transl = "";
    if (kind === "parallel") {
      d = randInt(rng, 2, 4) * (rng() < 0.5 ? 1 : -1);
      if (rng() < 0.6) { const a = d > 0 ? randInt(rng, 5, 7) : randInt(rng, 9, 11); ax1 = { kind: "v", x: a }; ax2 = { kind: "v", x: a + d }; transl = d > 0 ? "nach rechts" : "nach links"; }
      else { const a = d > 0 ? randInt(rng, 3, 4) : randInt(rng, 8, 9); ax1 = { kind: "h", y: a }; ax2 = { kind: "h", y: a + d }; transl = d > 0 ? "nach unten" : "nach oben"; }
    } else if (kind === "senkrecht") {
      if (rng() < 0.5) { ax1 = { kind: "v", x: randInt(rng, 6, 10) }; ax2 = { kind: "h", y: randInt(rng, 5, 7) }; }
      else { ax1 = { kind: "h", y: randInt(rng, 5, 7) }; ax2 = { kind: "v", x: randInt(rng, 6, 10) }; }
    } else {
      const x0 = randInt(rng, 6, 9), y0 = randInt(rng, 5, 7);
      ax1 = { kind: "v", x: x0 };
      ax2 = rng() < 0.5 ? { kind: "d", c: y0 - x0 } : { kind: "a", c: y0 + x0 };
    }
    const s1 = rng() < 0.5 ? -1 : 1;
    const tri = randomPolygon(rng, 3, 1, 1, cols - 1, rows - 1, (p) => {
      if (sideOf(p, ax1) !== s1) return false;
      if (kind !== "parallel" && sideOf(p, ax2) === 0) return false;
      const q1 = mirror(p, ax1), q = mirror(q1, ax2);
      return q1[0] >= 1 && q1[1] >= 1 && q1[0] <= cols - 1 && q1[1] <= rows - 1 && q[0] >= 1 && q[1] >= 1 && q[0] <= cols - 1 && q[1] <= rows - 1;
    }, 3);
    if (!tri) continue;
    if (kind !== "parallel" && new Set(tri.map((p) => sideOf(p, ax2))).size > 1) continue; // Figur liegt ganz auf einer Seite von b
    if (isAxisSym({ polys: [P(tri)] })) continue; // gleichschenklige Dreiecke: Ergebnis wäre auch als Spiegelbild deutbar
    const t1 = tri.map((p) => mirror(p, ax1));
    const t2 = t1.map((p) => mirror(p, ax2));
    if (t2.some((q, i) => q[0] === tri[i][0] && q[1] === tri[i][1])) continue;
    // Bilddreieck soll das Ausgangsdreieck nicht überdecken (nur bei Drehungen; Verschiebungen dürfen nah beieinander liegen)
    if (kind !== "parallel" && (level === 3 || kind === "senkrecht") && tri.some((p, i) => t2.some((q, j) => segmentsTouch(p, tri[(i + 1) % 3], q, t2[(j + 1) % 3])))) continue;
    const names = ["A", "B", "C"];
    const lines = [axisLine(ax1, cols, rows, "a"), axisLine(ax2, cols, rows, "b")];
    const base1: Extract<Content, { t: "grid" }> = { t: "grid", cols, rows, lines, polygons: [{ points: tri }], points: tri.map((p, i) => ({ at: p, label: names[i] })), connect: "closed" };
    const base2: Extract<Content, { t: "grid" }> = { t: "grid", cols, rows, lines, polygons: [{ points: tri }, { points: t1 }], points: [...tri.map((p, i) => ({ at: p, label: names[i] })), ...t1.map((p, i) => ({ at: p, label: pr(names[i]) }))], connect: "closed" };
    const backCard = (i: number): GpMistake => ({ at: tri[i], message: "Das wäre wieder das Ausgangsdreieck. Spiegle A′B′C′ jetzt an der Achse b, nicht noch einmal an a.", why: "Die zweite Spiegelung muss an der anderen Achse b geschehen.", tag: "falsche Achse", next: "Nimm für den zweiten Schritt die Achse b.", row: 1 + i });
    const g1: Content = { ...base1, place: t1.map((p, i) => gp(pr(names[i]), p, undefined, mirrorMistakes(tri[i], ax1, p, cols, rows, 1 + i))) };
    const g2: Content = { ...base2, place: t2.map((p, i) => gp(pr2(names[i]), p, undefined, [...mirrorMistakes(t1[i], ax2, p, cols, rows, 1 + i), backCard(i)].filter((m) => inGrid(m.at, cols, rows)))) };
    const g3: Content = { t: "grid", cols, rows, lines, polygons: [{ points: tri }, { points: t2 }], points: [...tri.map((p, i) => ({ at: p, label: names[i] })), ...t2.map((p, i) => ({ at: p, label: pr2(names[i]) }))] };
    const opts = ["verschoben", "an einer Achse gespiegelt", "punktgespiegelt (um 180° gedreht)", "um 90° gedreht"];
    const correct = kind === "parallel" ? opts[0] : kind === "senkrecht" ? opts[2] : opts[3];
    const expl3 = kind === "parallel" ? `A″B″C″ ist ABC um 2 · ${Math.abs(d)} = ${2 * Math.abs(d)} Kästchen ${transl} verschoben (doppelter Achsenabstand, von a in Richtung b).`
      : kind === "senkrecht" ? "Zwei Spiegelungen an senkrecht zueinander stehenden Achsen ergeben eine Punktspiegelung am Schnittpunkt der Achsen (eine halbe Drehung)."
        : "Die Achsen schneiden sich unter 45°. Zwei Spiegelungen ergeben dann eine Drehung um den Schnittpunkt um das Doppelte: 90°.";
    const worked1: WorkedLine[] = [
      { title: "Achse a", text: "Jeder Eckpunkt wird an a gespiegelt: gleich weit auf die andere Seite." },
      ...tri.map((p, i) => ({ title: `${names[i]} → ${pr(names[i])}`, text: `${mirrorWords(names[i], p, ax1)}: ${pr(names[i])}(${t1[i].join("|")}).` })),
      { title: "Skizze", text: "Ausgangsdreieck, Achse a und Bilddreieck.", show: [base1] },
    ];
    const worked2: WorkedLine[] = [
      { title: "Achse b", text: `Jetzt ist b die Spiegelachse${ax2.kind === "d" || ax2.kind === "a" ? " und verläuft schräg: Der Weg führt schräg durch die Kästchen" : ""}.` },
      ...t1.map((p, i) => ({ title: `${pr(names[i])} → ${pr2(names[i])}`, text: `${mirrorWords(pr(names[i]), p, ax2, "b", pr2(names[i]))}: ${pr2(names[i])}(${t2[i].join("|")}).` })),
      { title: "Skizze", text: "Beide Achsen mit Ausgangs- und Bilddreieck.", show: [base2] },
    ];
    const worked3: WorkedLine[] = [
      { title: "Vergleichen", text: kind === "parallel" ? "Alle Seiten von A″B″C″ zeigen in dieselbe Richtung wie bei ABC: Die Figur wurde nur verschoben." : kind === "senkrecht" ? "A″B″C″ steht auf dem Kopf: Jede Seite zeigt in die entgegengesetzte Richtung; der Umlaufsinn bleibt gleich." : "A″B″C″ ist um einen rechten Winkel gedreht, der Umlaufsinn bleibt gleich." },
      { title: "Ergebnis", text: expl3 },
    ];
    const cardExtra = (_o: string, _i: number, correct: boolean) => correct
      ? undefined
      : { why: `Bei dieser Abbildung stimmt die Lage von A″B″C″ nicht mit der Zeichnung überein.`, tag: "Abbildung geprüft", next: "Vergleiche Seitenrichtung und Umlaufsinn von ABC und A″B″C″.", row: 0 };
    const steps = [
      { ...step("Spiegle das Dreieck ABC an der Achse a. Setze A′, B′ und C′.", [g1], "Zähle bei den 3 Eckpunkten die Kästchen bis a: Wie weit geht es auf der anderen Seite weiter?", tri.map((p, i) => mirrorWords(names[i], p, ax1)).join(". ") + "."), worked: worked1 },
      { ...step("Spiegle jetzt A′B′C′ an der Achse b. Setze A″, B″ und C″.", [g2], ax2.kind === "d" || ax2.kind === "a" ? "Jetzt ist b schräg: Gehe von den 3 Punkten A′, B′ und C′ schräg bis b." : "Jetzt ist b die Achse: Zähle bei den 3 Punkten A′, B′ und C′ bis b.", t1.map((p, i) => mirrorWords(pr(names[i]), p, ax2, "b", pr2(names[i]))).join(". ") + "."), worked: worked2 },
      { ...step("Wie liegt das Dreieck A″B″C″ zum Dreieck ABC?", [g3, withCards(choice(rng, correct, opts.filter((o) => o !== correct)), (o) => o === opts[0]
        ? "Vergleiche eine Seite von ABC mit der entsprechenden Seite von A″B″C″: Zeigt sie noch in dieselbe Richtung?"
        : o === opts[1] ? "Vergleiche den Umlaufsinn von A→B→C und A″→B″→C″: Ist die Figur wirklich umgeklappt?"
          : o === opts[2] ? "Steht die Figur auf dem Kopf? Bei einer halben Drehung zeigt jede Seite in die entgegengesetzte Richtung."
            : "Bei einer Vierteldrehung ist jede Seite um einen rechten Winkel gedreht. Prüfe das an einer Seite.", cardExtra)],
        "Vergleiche die 3 Seiten von ABC mit den 3 Seiten von A″B″C″: Zeigen sie in dieselbe Richtung?", expl3), worked: worked3 },
    ];
    return { steps };
  }
  throw new Error("zweifach: keine Aufgabe");
}

// ===========================================================================
// Streifzug: Symmetrieachsen konstruieren

// mittelsenkrechte-punkte -----------------------------------------------------------

function mittelsenkrechte(level: Level, rng: Rng): Draft {
  const xMax = 10, yMax = 10;
  for (let attempt = 0; attempt < 300; attempt++) {
    let A: Pt, B: Pt;
    if (level === 1) {
      if (rng() < 0.5) { const x = randInt(rng, 3, 7); const y = randInt(rng, 0, 4); const len = pick(rng, [4, 6]); A = [x, y]; B = [x, y + len]; if (B[1] > yMax) continue; }
      else { const y = randInt(rng, 3, 7); const x = randInt(rng, 0, 4); const len = pick(rng, [4, 6, 8]); A = [x, y]; B = [x + len, y]; if (B[0] > xMax) continue; }
    }
    else if (level === 2) { const x = randInt(rng, 1, 9); const y = randInt(rng, 0, 4); const len = pick(rng, [4, 6]); A = [x, y]; B = [x, y + len]; if (B[1] > yMax) continue; }
    else {
      const v = pick(rng, [[2, 2], [4, 4], [4, 2], [2, 4], [6, 2], [4, -2], [2, -4], [6, -2], [4, -4]] as Pt[]);
      A = [randInt(rng, 0, 6), randInt(rng, 0, 9)]; B = [A[0] + v[0], A[1] + v[1]];
      if (!inGrid(B, xMax, yMax)) continue;
    }
    if (rng() < 0.5) [A, B] = [B, A];
    const M: Pt = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    const v: Pt = [B[0] - A[0], B[1] - A[1]];
    const sq = (p: Pt, q: Pt) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    // Gitterpunkte auf der Mittelsenkrechten
    const on: Pt[] = [];
    for (let x = 0; x <= xMax; x++) for (let y = 0; y <= yMax; y++) if ((x - M[0]) * v[0] + (y - M[1]) * v[1] === 0 && !(x === M[0] && y === M[1])) on.push([x, y]);
    // Seiten: oberhalb/unterhalb (bzw. links/rechts bei senkrechter Strecke)
    const vertical = Math.abs(v[1]) > Math.abs(v[0]); // steile Strecke: links/rechts statt oberhalb/unterhalb
    const isSideA = (p: Pt) => (vertical ? p[0] < M[0] + (v[0] / v[1]) * (p[1] - M[1]) : p[1] > M[1] + (v[1] / v[0]) * (p[0] - M[0]));
    const sideA = on.filter(isSideA);
    const sideB = on.filter((p) => !sideA.includes(p));
    if (sideA.length < 2 || sideB.length < 2) continue;
    const [nA, nB] = vertical ? ["links von AB", "rechts von AB"] : ["oberhalb von AB", "unterhalb von AB"];
    const coord = (place: GridPointGap[], extraPts: { at: Pt; label: string }[] = []): Content => ({
      t: "coord", xMax, yMax, points: [{ at: A, label: "A" }, { at: B, label: "B" }, ...extraPts], lines: [{ points: [A, B] }], place,
    });
    const ex = `z. B. ${pick(rng, sideA).join("|").replace(/^/, "(") + ")"} und ${pick(rng, sideB).join("|").replace(/^/, "(") + ")"}`;
    const hint = `Zeichne durch die Mitte von A(${A.join("|")}) und B(${B.join("|")}) die Senkrechte. Welche Gitterpunkte liegen darauf?`;
    const expl = `Die Mittelsenkrechte geht durch M(${M.join("|")}) und steht senkrecht auf AB. Passende Punkte: ${ex}.`;
    // typische falsche Lagen: der Mittelpunkt selbst, Punkte auf der Senkrechten durch A bzw. B
    const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
    const g0 = gcd(v[0], v[1]) || 1;
    const w: Pt = [-v[1] / g0, v[0] / g0];
    const wrongPts = (side: (p: Pt) => boolean, place: string): GpMistake[] => {
      const out: GpMistake[] = [{ at: M, message: `Der Mittelpunkt M liegt auf der Strecke AB, nicht ${place}.`, why: "Der Mittelpunkt liegt auf AB, die Mittelsenkrechte steht senkrecht dazu.", rule: "Die Mittelsenkrechte steht senkrecht auf AB und geht durch ihren Mittelpunkt.", next: "Gehe zuerst zur Mitte M und zeichne dort die Senkrechte zu AB.", tag: "Mitte statt Senkrechte", row: 0 }];
      for (const [E, name] of [[A, "A"], [B, "B"]] as [Pt, string][]) for (let k = -3; k <= 3; k++) {
        const q: Pt = [E[0] + k * w[0], E[1] + k * w[1]];
        if (k !== 0 && inGrid(q, xMax, yMax) && side(q) && !on.some((o) => o[0] === q[0] && o[1] === q[1])) out.push({ at: q, message: `Die Mittelsenkrechte geht durch die Mitte von AB, nicht durch ${name}.`, why: "Die Senkrechte durch einen Endpunkt trifft die Strecke nicht in der Mitte.", next: "Gehe in Gedanken zuerst zur Mitte M und zeichne dort die Senkrechte.", tag: "falscher Aufhängepunkt", row: 0 });
      }
      return out;
    };
    const workedMain: WorkedLine[] = [
      { title: "Mittelsenkrechte", text: `Sie steht senkrecht auf AB und geht durch die Mitte M(${M.join("|")}).` },
      { title: "Punkt P", text: `P(${sideA[0].join("|")}) liegt auf dieser Geraden: PA² = ${sq(sideA[0], A)} und PB² = ${sq(sideA[0], B)} – also von A und B gleich weit entfernt.` },
      { title: "Punkt Q", text: `Q(${sideB[0].join("|")}): QA² = ${sq(sideB[0], A)} und QB² = ${sq(sideB[0], B)} – ebenfalls gleich weit entfernt.` },
      { title: "Probe", text: "Probe: Beide Punkte liegen auf der Senkrechten durch M, und ihre Abstandsquadrate zu A und B stimmen überein." },
      { title: "Skizze", text: "Die Mittelsenkrechte verläuft durch M und steht senkrecht auf AB.", show: [{ t: "coord", xMax, yMax, points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: M, label: "M" }, { at: sideA[0], label: "P" }, { at: sideB[0], label: "Q" }], lines: [{ points: [A, B] }, { points: [sideA[0], sideB[0]], dashed: true, color: "coral" }] } as Content] },
    ];
    const mainStep: Step = { ...step(`Setze einen Punkt P ${nA} und einen Punkt Q ${nB}, die beide auf der Mittelsenkrechten von AB liegen.`,
      [coord([gp("P", sideA[0], sideA.slice(1), wrongPts(isSideA, nA)), gp("Q", sideB[0], sideB.slice(1), wrongPts((p) => !isSideA(p), nB))], level === 1 ? [{ at: M, label: "M" }] : [])], hint, expl), hintRetry: `Der Mittelpunkt von AB ist M(${M.join("|")}). Zeichne durch M die Senkrechte zu AB.`, worked: workedMain };
    if (level === 1) {
      const span = vertical ? Math.abs(v[1]) : Math.abs(v[0]);
      const workedM: WorkedLine[] = [
        { title: "Streckenlänge", text: `AB ist ${span} Kästchen lang.` },
        { title: "Mitte", text: `Die Mitte liegt nach der Hälfte der Kästchen: ${span} : 2 = ${span / 2}.` },
        { title: "Ergebnis", text: `M(${M.join("|")}).` },
      ];
      return {
        steps: [
          { ...step("Setze den Mittelpunkt M der Strecke AB.", [coord([gp("M", M, undefined, [
            { at: A, message: "A ist ein Endpunkt der Strecke. Der Mittelpunkt liegt genau in der Mitte.", why: "Ein Endpunkt der Strecke ist nicht ihre Mitte.", tag: "Endpunkt", next: "Zähle die Kästchen von A bis B und halbiere die Anzahl.", row: 1 }, { at: B, message: "B ist ein Endpunkt der Strecke. Der Mittelpunkt liegt genau in der Mitte.", why: "Ein Endpunkt der Strecke ist nicht ihre Mitte.", tag: "Endpunkt", next: "Zähle die Kästchen von A bis B und halbiere die Anzahl.", row: 1 },
            ...[1, -1].map((sgn): GpMistake => ({ at: [M[0] + sgn * (v[0] / g0), M[1] + sgn * (v[1] / g0)], message: "Zähle noch einmal: Der Mittelpunkt ist von A und B gleich weit entfernt.", why: "Die Mitte liegt genau in der Mitte zwischen A und B.", tag: "Mitte verfehlt", next: "Zähle von A aus die halbe Streckenlänge.", row: 2 }))])])], `Von A(${A.join("|")}) bis B(${B.join("|")}): Wie viele Kästchen liegen bis zur Mitte?`, `AB ist ${span} Kästchen lang, M liegt ${span / 2} Kästchen von A entfernt: M(${M.join("|")}).`), hintRetry: `Von A(${A.join("|")}) bis B(${B.join("|")}) sind es ${span} Kästchen, die Mitte liegt auf halbem Weg. Bei welchem Gitterpunkt liegt sie?`, worked: workedM },
          mainStep,
        ],
      };
    }
    // Ortslinie: Punkte der Mittelsenkrechten sind gleich weit von A und B entfernt
    const onPick = sample(rng, [...sideA, ...sideB], 2);
    const offCand: Pt[] = [];
    for (const p of [...sideA, ...sideB]) for (const d of [[1, 0], [0, 1], [-1, 0], [0, -1]] as Pt[]) {
      const q: Pt = [p[0] + d[0], p[1] + d[1]];
      if (q[0] >= 0 && q[1] >= 0 && q[0] <= xMax && q[1] <= yMax && !on.some((o) => o[0] === q[0] && o[1] === q[1]) && !(q[0] === M[0] && q[1] === M[1]) && !offCand.some((o) => o[0] === q[0] && o[1] === q[1])) offCand.push(q);
    }
    const offPick = sample(rng, offCand, 2);
    const fmtP = (p: Pt) => `(${p[0]}|${p[1]})`;
    const opts = [...onPick, ...offPick].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const d2 = (p: Pt, q: Pt) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    const rp = opts[opts.length - 1];
    const wayTo = (q: Pt) => movesMath(q[0] - rp[0], q[1] - rp[1]).replace(", ", " und ");
    const ortStep: Step = { ...step("Welche Punkte sind von A und B gleich weit entfernt? Wähle alle aus.", [
      { t: "coord", xMax, yMax, points: [{ at: A, label: "A" }, { at: B, label: "B" }], lines: [{ points: [A, B] }] },
      withCards(inOrder(opts.map(fmtP), onPick.map(fmtP)), (_o, i, correct) => correct
        ? "Es fehlt noch ein Punkt, der von A und B gleich weit entfernt ist. Prüfe die Punkte, die du nicht angekreuzt hast."
        : `Dieser Punkt liegt näher an ${d2(opts[i], A) < d2(opts[i], B) ? "A" : "B"} als am anderen Endpunkt.`,
        (_o, i, correct) => correct
          ? { why: "Auf der Mittelsenkrechten sind die Abstände zu A und B gleich groß.", tag: "gleich weit", next: "Prüfe noch die übrigen Punkte, ob sie auch auf der Mittelsenkrechten liegen.", row: 1 + opts.indexOf(opts[i]) }
          : { why: "Die Abstände dieses Punktes zu A und B sind verschieden groß.", tag: "Abstände verglichen", next: "Vergleiche die Abstände des Punktes zu A und zu B.", row: 1 + opts.indexOf(opts[i]) }),
    ], `Vergleiche beim Punkt ${fmtP(opts[0])} die Abstände zu A(${A.join("|")}) und B(${B.join("|")}): Sind sie gleich?`,
    `Auf der Mittelsenkrechten liegen ${list(onPick.map(fmtP))}; sie sind von A und B gleich weit entfernt. ${list(offPick.map(fmtP))} ${offPick.every((p) => d2(p, A) < d2(p, B)) ? "liegen näher an A" : offPick.every((p) => d2(p, A) > d2(p, B)) ? "liegen näher an B" : "liegen näher an A oder an B"}.`), hintRetry: `Bei ${fmtP(rp)}: zu A ${wayTo(A)}, zu B ${wayTo(B)}. Welcher Abstand ist größer?`, worked: [
      { title: "Ortslinie", text: "Gleich weit von A und B sind genau die Punkte auf der Mittelsenkrechten von AB." },
      ...opts.map((p) => ({ title: fmtP(p), text: onPick.includes(p) ? `PA² = ${d2(p, A)} und PB² = ${d2(p, B)}: gleich weit von A und B.` : `PA² = ${d2(p, A)}, PB² = ${d2(p, B)}: verschieden weit – der Punkt liegt näher an ${d2(p, A) < d2(p, B) ? "A" : "B"}.` })),
      { title: "Ergebnis", text: `Gleich weit entfernt: ${list(onPick.map(fmtP))}.` },
    ] };
    return { steps: [mainStep, ortStep] };
  }
  throw new Error("mittelsenkrechte: keine Aufgabe");
}

// konstruktion-schritte-ordnen ------------------------------------------------------

const SEG_NAMES: [string, string][] = [["A", "B"], ["P", "Q"], ["C", "D"], ["E", "F"], ["R", "S"], ["U", "V"], ["K", "L"], ["G", "H"]];
const ANG = ["α", "β", "γ", "δ"];

function msSteps(rng: Rng, X: string, Y: string): string[] {
  return [
    pick(rng, [`Zeichne um ${X} einen Kreis, dessen Radius größer als die halbe Strecke ${X}${Y} ist.`, `Stich mit dem Zirkel in ${X} ein und zeichne einen Kreis mit einem Radius, der größer als die Hälfte von ${X}${Y} ist.`]),
    pick(rng, [`Zeichne mit demselben Radius einen Kreis um ${Y}.`, `Stich in ${Y} ein und zeichne mit derselben Zirkelöffnung einen zweiten Kreis.`]),
    pick(rng, ["Zeichne die Gerade durch die beiden Schnittpunkte der Kreise.", "Verbinde die beiden Schnittpunkte der Kreise zu einer Geraden."]),
  ];
}
function whSteps(rng: Rng, S: string, a: string): string[] {
  return [
    pick(rng, [`Zeichne um den Scheitel ${S} einen Kreisbogen, der beide Schenkel von ${a} schneidet.`, `Stich in ${S} ein und zeichne einen Bogen, der beide Schenkel von ${a} trifft.`]),
    "Nenne die Schnittpunkte des Bogens mit den Schenkeln P und Q.",
    pick(rng, ["Zeichne um P und um Q Kreisbögen mit gleichem Radius, die sich im Innern des Winkels schneiden.", "Zeichne mit derselben Zirkelöffnung Bögen um P und um Q, bis sie sich im Innern des Winkels treffen."]),
    pick(rng, [`Zeichne den Strahl von ${S} durch den Schnittpunkt T der beiden Bögen.`, `Verbinde ${S} mit dem Schnittpunkt T der Bögen zu einem Strahl.`]),
  ];
}

// Zirkel-Skizzen der Teilschritte (constr): Punkte entstehen aus Schnitten, nichts ist geschätzt. Jede Sortierkarte zeigt nur
// ihren Schritt (constrCards, frühere Schritte nicht) – nie die fertige Konstruktion.
type CDef = Pick<ConstrContent, "steps" | "given">;
const cpt = (id: string, at: Pt, label?: string): ConstrElem => ({ k: "pt", id, at, label });

/** Mittelsenkrechte von XY: Kreis um X, Kreis um Y (gleicher Radius), [Schnittpunkte markieren,] Gerade durch die Schnittpunkte */
function msDef(X: string, Y: string, markStep: boolean): CDef {
  const cuts: ConstrElem[] = [{ k: "pt", id: "P", cut: ["kx", "ky"], pick: "up" }, { k: "pt", id: "Q", cut: ["kx", "ky"], pick: "down" }];
  const line: ConstrElem = { k: "line", through: ["P", "Q"] };
  return {
    given: [cpt("X", [0, 0], X), cpt("Y", [5, 0], Y), { k: "seg", from: "X", to: "Y" }],
    steps: [
      { text: `Kreis um ${X}`, add: [{ k: "circle", id: "kx", center: "X", r: 3.4, arc: { around: ["P", "Q"] } }] },
      { text: `Kreis um ${Y}, gleicher Radius`, add: [{ k: "circle", id: "ky", center: "Y", r: 3.4, arc: { around: ["P", "Q"] } }] },
      ...(markStep ? [{ text: "Schnittpunkte", add: cuts }, { text: "Gerade durch die Schnittpunkte", add: [line] }]
        : [{ text: "Gerade durch die Schnittpunkte", add: [...cuts, line] }]),
    ],
  };
}

/** Winkelhalbierende im Scheitel S (Winkel 70°): Bogen um S, P und Q, gleiche Bögen um P und Q, Strahl durch T */
function whDef(S: string): CDef {
  const w = 70, L = 5.2;
  return {
    given: [cpt("S", [0, 0], S), { k: "pt", id: "U", at: [L, 0], dot: false }, { k: "pt", id: "V", at: [L * Math.cos((w * Math.PI) / 180), L * Math.sin((w * Math.PI) / 180)], dot: false },
      { k: "seg", id: "s1", from: "S", to: "U" }, { k: "seg", id: "s2", from: "S", to: "V" }],
    steps: [
      { text: `Bogen um ${S}`, add: [{ k: "circle", id: "k0", center: "S", r: 3, arc: { from: -4, to: w + 4 } }] },
      { text: "Schnittpunkte P und Q", add: [{ k: "pt", id: "P", cut: ["k0", "s1"], label: "P", labelAt: "s" }, { k: "pt", id: "Q", cut: ["k0", "s2"], label: "Q", labelAt: "nw" }] },
      { text: "Bögen um P und Q, gleicher Radius", add: [{ k: "circle", id: "k1", center: "P", r: 2.4, arc: { around: "T", span: 110 } }, { k: "circle", id: "k2", center: "Q", r: 2.4, arc: { around: "T", span: 110 } }] },
      // T als fester Punkt (der Schnitt der Bögen um P und Q, nachgerechnet): die Strahl-Karte zeigt sonst das Bogenkreuz
      // mit – also die fertige Konstruktion
      { text: "Strahl durch T", add: [{ k: "pt", id: "T", at: whT(w, 3, 2.4), label: "T", labelAt: "se" }, { k: "ray", from: "S", to: "T", len: 4.45 }] },
    ],
  };
}
/** Schnittpunkt der Bögen (Radius r) um P = (p, 0) und Q (Abstand p unter w Grad) auf der Winkelhalbierenden, außen */
function whT(w: number, p: number, r: number): Pt {
  const h = (w * Math.PI) / 360, half = p * Math.sin(h);
  const d = p * Math.cos(h) + Math.sqrt(r * r - half * half);
  return [d * Math.cos(h), d * Math.sin(h)];
}

/** Sortierkarten mit Bild: cards[i] zeigt den Schritt, dessen Text auf Karte i steht (Fingerabdruck wie ohne Bilder) */
function withStepCards(node: Extract<Content, { t: "sort" }>, steps: string[], def: CDef): Content {
  return keyLike({ ...node, cards: constrCards(def, node.items.map((item) => steps.indexOf(item))) }, node);
}

function schritteOrdnen(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const kid = pick(rng, ["Lina", "Ben", "Aylin", "Jonas", "Mira", "Tom", "Lea", "Emil"]);
    let items: string[], what: string, def: CDef, first = "";
    if (level === 1) { const [X, Y] = pick(rng, SEG_NAMES); first = X; items = msSteps(rng, X, Y); what = `die Mittelsenkrechte der Strecke ${X}${Y}`; def = msDef(X, Y, false); }
    else { const S = pick(rng, ["A", "B", "C", "S"]); first = S; const a = S === "S" ? pick(rng, ANG) : ({ A: "α", B: "β", C: "γ" } as Record<string, string>)[S]; items = whSteps(rng, S, a); what = `die Winkelhalbierende des Winkels ${a} mit dem Scheitel ${S}`; def = whDef(S); }
    const sorted = sortContent(rng, items.map((t, i) => ({ text: t, key: i })), true) as Extract<Content, { t: "sort" }>;
    sorted.direction = "der erste Schritt zuerst";
    // gezielte Karten für falsche Reihenfolgen: bei Konstruktionen gilt „was braucht was?“, nicht eine Größenrichtung
    const perms = (a: number[]): number[][] => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])));
    const last = items.length - 1;
    sorted.mistakes = perms(items.map((_, i) => i)).filter((perm) => perm.some((k, i) => k !== i)).map((perm) => ({
      order: perm.map((k) => sorted.answer[k]),
      message: perm[perm.length - 1] !== last
        ? (level === 1 ? "Die Gerade kannst du erst zeichnen, wenn beide Kreise da sind und sich schneiden." : "Den Strahl kannst du erst zeichnen, wenn der Schnittpunkt T der beiden Bögen da ist.")
        : level === 1 ? "Der zweite Kreis hat „denselben Radius“: Der erste Kreis muss dafür schon da sein."
          : perm[0] !== 0 ? "P und Q entstehen erst dort, wo der Bogen um den Scheitel die Schenkel schneidet: Der Bogen kommt zuerst."
            : "Die Bögen um P und Q kannst du erst zeichnen, wenn P und Q benannt sind.",
      why: "Beim Konstruieren muss jeder Schritt auf dem vorherigen aufbauen: Was noch nicht gezeichnet ist, kann nicht benutzt werden.",
      tag: "Reihenfolge",
      next: "Frage bei jedem Schritt: Welche Punkte oder Kreise muss es dafür schon geben?",
      row: 0,
    }));
    const workedSort: WorkedLine[] = [
      { title: "Was braucht was?", text: level === 1 ? "Jeder Schritt braucht den vorherigen: Ohne die beiden Kreise gibt es keine Schnittpunkte und ohne Schnittpunkte keine Gerade." : "Die Punkte P, Q und T müssen erst entstehen, bevor man sie benutzen kann." },
      ...items.map((t, i) => ({ title: `Schritt ${i + 1}`, text: t })),
      { title: "Begründung", text: level === 1 ? "Weil beide Kreise denselben Radius haben, sind ihre Schnittpunkte von beiden Endpunkten der Strecke gleich weit entfernt – die Gerade durch sie ist die Mittelsenkrechte." : "Weil P und Q gleich weit vom Scheitel liegen und die Bögen um P und Q gleich groß sind, ist T von beiden Schenkeln gleich weit entfernt; der Strahl durch T halbiert den Winkel." },
    ];
    return {
      intro: [text(`${kid} will ${what} mit dem Zirkel konstruieren.`)],
      steps: [{ ...step("Bringe die Schritte in die richtige Reihenfolge.", [withStepCards(sorted, items, def)],
        level === 1 ? `Welcher Schritt braucht den Kreis um ${first}?` : `Welcher Schritt braucht den Bogen um ${first}? Erst danach entstehen P und Q.`,
        level === 1 ? "Erst Kreis um den einen Endpunkt, dann mit demselben Radius um den anderen, dann die Schnittpunkte verbinden." : "Bogen um den Scheitel → Schnittpunkte P, Q benennen → gleich große Bögen um P und Q → Strahl vom Scheitel durch T."), hintRetry: level === 1
        ? `Der erste Schritt ist der Kreis um ${first}. Der zweite Kreis braucht denselben Radius.`
        : `Der erste Schritt ist der Bogen um den Scheitel ${first}. Ohne ihn gibt es keine Schnittpunkte P und Q.`, worked: workedSort }],
    };
  }
  // schwer: Fehler finden (Folgen als Begründung, Ablenker aus derselben Konstruktion)
  const isMS = rng() < 0.5;
  let stepsText: string[];
  let errors: { index: number; wrong: string; reason: string; also?: { index: number; text: string } }[];
  let reasons: string[];
  let reasonStep: string[]; // zu welchem Schritt der jeweilige Grund gehört (für die Rückmeldung bei falschem Grund)
  let strip: CDef;
  if (isMS) {
    const [X, Y] = pick(rng, SEG_NAMES);
    strip = msDef(X, Y, true);
    stepsText = [
      `Zeichne um ${X} einen Kreis, dessen Radius größer als die halbe Strecke ${X}${Y} ist.`,
      `Zeichne mit demselben Radius einen Kreis um ${Y}.`,
      "Markiere die beiden Schnittpunkte der Kreise.",
      "Zeichne die Gerade durch die beiden Schnittpunkte.",
    ];
    reasons = [
      "Die Kreise schneiden sich dann nicht, es gibt keine Schnittpunkte.",
      "Die Schnittpunkte sind dann nicht gleich weit von beiden Endpunkten entfernt.",
      "Die Gerade geht dann nicht durch die Mitte der Strecke.",
      "Durch einen einzigen Punkt ist die Gerade noch nicht festgelegt.",
    ];
    errors = [
      { index: 0, wrong: `Zeichne um ${X} einen Kreis, dessen Radius kleiner als die halbe Strecke ${X}${Y} ist.`, reason: reasons[0] },
      { index: 1, wrong: `Zeichne mit einem anderen Radius einen Kreis um ${Y}.`, reason: reasons[1] },
      { index: 3, wrong: `Zeichne die Gerade durch ${X} und einen der Schnittpunkte.`, reason: reasons[2] },
      // Folgeschritt passt sich an, sonst ließe sich die Konstruktion trotzdem beenden
      { index: 2, wrong: "Markiere einen der beiden Schnittpunkte der Kreise.", reason: reasons[3], also: { index: 3, text: "Zeichne eine Gerade durch diesen Schnittpunkt." } },
    ];
    reasonStep = ["Schritt 1", "Schritt 2", "Schritt 4", "Schritt 3"];
  } else {
    const S = pick(rng, ["S", "A", "B"]);
    strip = whDef(S);
    stepsText = [
      `Zeichne um den Scheitel ${S} einen Kreisbogen, der beide Schenkel schneidet.`,
      "Nenne die Schnittpunkte mit den Schenkeln P und Q.",
      "Zeichne um P und um Q Bögen mit gleichem Radius, die sich im Innern des Winkels in T schneiden.",
      `Zeichne den Strahl von ${S} durch T.`,
    ];
    reasons = [
      "Dann entsteht nur ein Schnittpunkt, der zweite Punkt Q fehlt.",
      "Dann ist T nicht gleich weit von P und Q entfernt, der Strahl teilt den Winkel nicht in zwei gleiche Teile.",
      "Der Strahl muss am Scheitel beginnen, sonst halbiert er den Winkel nicht.",
      "Mit nur einem Bogen entsteht kein Schnittpunkt T.",
    ];
    errors = [
      { index: 0, wrong: `Zeichne um den Scheitel ${S} einen Kreisbogen, der nur einen Schenkel schneidet.`, reason: reasons[0] },
      { index: 2, wrong: "Zeichne um P und um Q Bögen mit verschiedenen Radien, die sich im Innern des Winkels in T schneiden.", reason: reasons[1] },
      { index: 3, wrong: "Zeichne den Strahl von P durch T.", reason: reasons[2] },
      { index: 1, wrong: "Nenne den Schnittpunkt des Bogens mit dem einen Schenkel P.", reason: reasons[0] },
    ];
    reasonStep = ["Schritt 1 oder 2", "Schritt 3", "Schritt 4", "Schritt 3"];
  }
  const err = pick(rng, errors);
  const shown = stepsText.map((t, i) => (i === err.index ? err.wrong : i === err.also?.index ? err.also.text : t));
  const kid = pick(rng, ["Nele", "Paul", "Sophie", "Can", "Ida", "Luca", "Maja", "Felix"]);
  const labels = shown.map((_, i) => `Schritt ${i + 1}`);
  return {
    intro: [text(`${kid} beschreibt, wie man die ${isMS ? "Mittelsenkrechte einer Strecke" : "Winkelhalbierende eines Winkels"} konstruiert:`),
      ...shown.map((t, i) => text({ bold: `${i + 1}.` }, " " + t))],
    steps: [
      { ...step("Welcher Schritt ist falsch?", [withCards(inOrder(labels, [labels[err.index]], false), (o) => o === labels[err.index]
        ? "Prüfe, was dieser Schritt in der Zeichnung bewirkt."
        : "Dieser Schritt gehört genau so zur Konstruktion. Stell dir alle Schritte mit Zirkel und Lineal vor.",
        (o, i) => o === labels[err.index]
          ? { why: "Dieser Schritt passt nicht zu dem, was die Konstruktion liefert.", tag: "Fehler gefunden", next: "Prüfe, was in der Zeichnung passiert, wenn man den Schritt so ausführt.", row: i }
          : { why: "Dieser Schritt folgt aus dem vorherigen und ist richtig.", tag: "Schritt geprüft", next: "Prüfe Schritt für Schritt, was jeder Schritt bewirkt.", row: i })],
        "Stell dir die 4 Schritte mit Zirkel und Lineal vor. Was zeichnest du in Schritt 1, was in Schritt 2?", `Schritt ${err.index + 1} ist falsch. Richtig: „${stepsText[err.index]}“`), hintRetry: `Prüfe bei jedem Schritt: Wo steht die Zirkelspitze, wie groß ist der Radius, wie viele Punkte werden benutzt?`, worked: [
        ...shown.map((t, i) => ({ title: `Schritt ${i + 1}`, text: i === err.index ? `Hier steckt der Fehler: ${t}` : t })),
        // richtige Konstruktion als Bildfolge – erst im Lösungsweg, in der Aufgabe würde ein Bild den falschen Schritt zeigen
        { title: "Ergebnis", text: `Falsch ist Schritt ${err.index + 1}. Richtig: „${stepsText[err.index]}“`, show: [{ t: "constr", ...strip, show: "strip" }] },
      ] },
      { ...step("Warum ist dieser Schritt falsch?", [withCards(choice(rng, err.reason, reasons.filter((r) => r !== err.reason)), (o) => reasonStep[reasons.indexOf(o)].includes(String(err.index + 1))
        ? "Dieser Grund gehört zu einem anderen Fehler. Überlege genau, was in der Zeichnung passiert, wenn du den Schritt so ausführst, wie er hier steht."
        : `Dieser Grund würde zu ${reasonStep[reasons.indexOf(o)]} passen. Überlege, was in Schritt ${err.index + 1} in der Zeichnung passiert.`,
        (o, _i, correct) => correct
          ? { why: "Genau das passiert in der Zeichnung, wenn der Schritt so ausgeführt wird.", tag: "Ursache erkannt", next: "Vergleiche mit dem richtigen Schritt.", row: 0 }
          : { why: `Dieser Grund beschreibt einen anderen Schritt (${reasonStep[reasons.indexOf(o)]}).`, tag: "falsche Ursache", next: `Prüfe, was in Schritt ${err.index + 1} in der Zeichnung passiert.`, row: 0 })],
        "Achte auf die 2 Kreise: Wo fehlt ein Schnittpunkt oder ein Strahl?", `${err.reason} Richtig wäre: „${stepsText[err.index]}“`), hintRetry: `Gehe Schritt ${err.index + 1} mit Zirkel und Lineal in Gedanken durch. Welche Linie fehlt danach in der Zeichnung?`, worked: [
        { title: "Ursache", text: err.reason },
        { title: "Korrektur", text: `Richtig wäre: „${stepsText[err.index]}“` },
      ] },
    ],
  };
}

/** Zeichnung eng um die Punkte (Rand 1 Kästchen) */
function tightFig(items: FigureItem[]): Content {
  const pts = items.flatMap((it) => (it.k === "segment" ? [it.from, it.to] : it.k === "point" || it.k === "text" ? [it.at] : []));
  const x0 = Math.min(...pts.map((p) => p[0])) - 1, y0 = Math.min(...pts.map((p) => p[1])) - 1;
  const x1 = Math.max(...pts.map((p) => p[0])) + 1, y1 = Math.max(...pts.map((p) => p[1])) + 1;
  return fig(x1 - x0, y1 - y0, items.map((it) => shiftItemXY(it, -x0, -y0)), false);
}

// winkelhalbierende-bestimmen ---------------------------------------------------------

const L5: Pt[] = [[5, 0], [4, 3], [3, 4], [0, 5], [-3, 4], [-4, 3], [-5, 0], [-4, -3], [-3, -4], [0, -5], [3, -4], [4, -3]];
const angDeg = (v: Pt) => (Math.atan2(-v[1], v[0]) * 180) / Math.PI;
const angBetween = (u: Pt, v: Pt) => { let d = Math.abs(angDeg(u) - angDeg(v)); if (d > 180) d = 360 - d; return d; };

function winkelhalbierende(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const a = rng() < 0.85 ? randInt(rng, 10, 85) * 2 : randInt(rng, 95, 170) * 2;
    const b = randInt(rng, 8, 85) * 2;
    const [n1] = sample(rng, ANG, 2);
    const S: Pt = [7, 7];
    const len = 6;
    const dir = (deg: number): Pt => rpt([S[0] + len * Math.cos((deg * Math.PI) / 180), S[1] - len * Math.sin((deg * Math.PI) / 180)]);
    const rot = randInt(rng, 0, 5) * 10;
    const F = dir(rot), G = dir(rot + a);
    const items: FigureItem[] = [
      { k: "segment", from: S, to: F }, { k: "segment", from: S, to: G },
      { k: "segment", from: S, to: dir(rot + a / 2), dashed: true, color: "coral" },
      { k: "angle", at: S, a: F, b: G, reflex: a > 180, r: 1.6 },
      { k: "point", at: S },
    ];
    const tight = tightFig(items);
    const worked: WorkedLine[] = [
      { title: "Halbieren", text: `Die Winkelhalbierende teilt ${n1} in zwei gleich große Winkel: ${a}° : 2 = ${a / 2}°.`, calc: [`${a}° : 2 = ${a / 2}°`] },
      { title: "Verdoppeln", text: `Beim zweiten Winkel ist der halbe Winkel ${b / 2}° gegeben. Der ganze Winkel ist doppelt so groß: ${b / 2}° · 2 = ${b}°.`, calc: [`${b / 2}° · 2 = ${b}°`] },
      { title: "Probe", text: `Probe: ${b / 2}° + ${b / 2}° = ${b}°, und ${a / 2}° + ${a / 2}° = ${a}°.` },
    ];
    return {
      steps: [{ ...step(`Die gestrichelte Linie halbiert den markierten Winkel ${n1}. Berechne die fehlenden Winkel.`, [
        tight,
        text(`${n1} = ${a}°: Die Winkelhalbierende teilt ${n1} in zwei Winkel von je `, num(a / 2, { unit: "°", mistakes: [mistakeD(2 * a, "Halbieren heißt durch 2 teilen.", { why: "Das Doppelte ist nicht die Hälfte.", rule: "Die Winkelhalbierende halbiert den Winkel.", next: "Teile den gegebenen Winkel durch 2.", tag: "nicht halbiert", row: 0 }), ...(a < 180 ? [mistakeD(180 - a, "Das ist der Nebenwinkel, nicht die Hälfte.", { why: "Der Nebenwinkel ergänzt zu 180°, er ist nicht die Hälfte.", tag: "Nebenwinkel", next: "Halbiere den markierten Winkel.", row: 0 })] : [mistakeD((360 - a) / 2, "Du hast den anderen Winkel halbiert. Gesucht ist die Hälfte des überstumpfen Winkels.", { why: "Der überstumpfe Winkel ist markiert; seine Hälfte ist gesucht.", tag: "falscher Winkel", next: "Halbiere den markierten überstumpfen Winkel.", row: 0 })])] }), "."),
        text(`Bei einem weiteren Winkel bildet die Winkelhalbierende mit jedem Schenkel einen Winkel von ${b / 2}°. Also ist dieser Winkel `, num(b, { unit: "°", mistakes: [mistakeD(b / 2, "Das ist der halbe Winkel. Gesucht ist der ganze Winkel.", { why: "Gegeben ist die Hälfte; gesucht ist der volle Winkel.", tag: "halber Winkel", next: "Verdopple den gegebenen halben Winkel.", row: 1 }), ...(Number.isInteger(b / 4) ? [mistakeD(b / 4, "Hier ist die Hälfte gegeben. Der ganze Winkel ist doppelt so groß.", { why: "Der gegebene Winkel muss verdoppelt werden, nicht noch einmal halbiert.", tag: "doppelt halbiert", next: "Verdopple den halben Winkel.", row: 1 })] : [])] }), "."),
      ], `Der markierte Winkel ist ${a}° groß. Was bedeutet „halbieren“ für die beiden Teilwinkel?`, `${a}° : 2 = ${a / 2}°; ${b / 2}° · 2 = ${b}°.`), hintRetry: `Teile ${a}° in zwei gleich große Teile. Beim zweiten Winkel ist ${b / 2}° nur die Hälfte des gesuchten Winkels.`, worked }],
    };
  }
  if (level === 2) {
    for (let attempt = 0; attempt < 300; attempt++) {
      const u = pick(rng, L5), v = pick(rng, L5);
      const ang = angBetween(u, v);
      if (ang < 35 || ang > 150) continue;
      const bis: Pt = [u[0] + v[0], u[1] + v[1]];
      const cands = ([[u[0] + 2 * v[0], u[1] + 2 * v[1]], [2 * u[0] + v[0], 2 * u[1] + v[1]], [u[0] + 3 * v[0], u[1] + 3 * v[1]], [3 * u[0] + v[0], 3 * u[1] + v[1]]] as Pt[])
        .filter((c) => angBetween(c, bis) >= 7 && angBetween(c, u) >= 6 && angBetween(c, v) >= 6);
      if (cands.length < 2) continue;
      const picked = sample(rng, cands, 2);
      // die drei Linien und die Schenkel liegen paarweise mindestens 10° auseinander (sonst überdecken sie sich im Bild)
      const three = [bis, ...picked];
      if (!three.every((x, i) => three.every((y, j) => j <= i || angBetween(x, y) >= 10)) || !picked.every((c) => angBetween(c, u) >= 10 && angBetween(c, v) >= 10)) continue;
      const rays = shuffle(rng, three);
      const names = ["a", "b", "c"];
      const S: Pt = [7, 7];
      const unit = (w: Pt, L: number): Pt => { const l = Math.hypot(w[0], w[1]); return rpt([S[0] + (w[0] / l) * L, S[1] + (w[1] / l) * L]); };
      const items: FigureItem[] = [
        { k: "segment", from: S, to: unit(u, 7) }, { k: "segment", from: S, to: unit(v, 7) },
        { k: "angle", at: S, a: unit(u, 7), b: unit(v, 7), r: 1.3 },
        { k: "point", at: S, label: "S" },
      ];
      rays.forEach((r, i) => { items.push({ k: "segment", from: S, to: unit(r, 6), dashed: true, color: "coral" }); items.push({ k: "text", at: unit(r, 6.8), text: names[i] }); });
      const right = names[rays.indexOf(bis)];
      const ue = unit(u, 7), ve = unit(v, 7);
      const firstSide = ue[1] === ve[1] ? (ue[0] < ve[0] ? "linken" : "rechten") : ue[1] > ve[1] ? "unteren" : "oberen";
      const secondSide = firstSide === "unteren" ? "oberen" : firstSide === "oberen" ? "unteren" : firstSide === "linken" ? "rechten" : "linken";
      const worked: WorkedLine[] = [
        { title: "Winkelhalbierende", text: "Die Winkelhalbierende teilt α in zwei gleich große Winkel." },
        ...rays.map((r, i) => ({ title: `Linie ${names[i]}`, text: r === bis ? `Sie teilt α in zwei gleich große Winkel von je etwa ${Math.round(ang / 2)}°.` : `Sie teilt α in etwa ${Math.round(angBetween(r, u))}° und ${Math.round(angBetween(r, v))}° – die beiden Teile sind nicht gleich groß.` })),
        { title: "Ergebnis", text: `Die Winkelhalbierende ist ${right}.` },
      ];
      return {
        steps: [{ ...step("Welche Linie ist die Winkelhalbierende des markierten Winkels α?", [{ t: "figure", width: 14, height: 14, grid: true, tool: "geodreieck", items },
          withCards(inOrder(names, [right], false), (_o, i) => `Diese Linie teilt α in etwa ${Math.round(angBetween(rays[i], u))}° und ${Math.round(angBetween(rays[i], v))}°: Die beiden Teile sind nicht gleich groß.`,
            (_o, i) => ({ why: `Die beiden Teilwinkel sind etwa ${Math.round(angBetween(rays[i], u))}° und ${Math.round(angBetween(rays[i], v))}° groß.`, tag: "Winkel verglichen", next: "Miss die beiden Teilwinkel mit dem Geodreieck und vergleiche sie.", row: i + 1 }))],
          "Miss an einer Linie die 2 Teilwinkel: Sind sie gleich groß?",
          `${right} teilt α in zwei gleich große Winkel von je etwa ${Math.round(ang / 2)}°.`), hintRetry: `Miss bei Linie ${names[0]} zuerst den Winkel zum ${firstSide} Schenkel. Wie groß müsste dann der Winkel zum ${secondSide} Schenkel sein, wenn ${names[0]} die Winkelhalbierende wäre?`, worked }],
      };
    }
    throw new Error("winkelhalbierende L2");
  }
  // schwer: gleichschenkliges Dreieck mit Koordinaten
  for (let attempt = 0; attempt < 300; attempt++) {
    const w = pick(rng, [[2, 0], [3, 0], [0, 2], [0, 3], [2, 1], [1, 2], [2, -1], [1, -2]] as Pt[]);
    const k = pick(rng, [2, 3, 4]);
    const perp: Pt = [-w[1], w[0]];
    const M: Pt = [randInt(rng, 3, 7), randInt(rng, 3, 7)];
    // schräge Basis nur mit s = ±1: dann sind die gleich langen Seiten am gleichen Kästchenmuster erkennbar
    const oblique = w[0] !== 0 && w[1] !== 0;
    const s = (rng() < 0.5 ? 1 : -1) * (oblique ? 1 : Math.abs(w[0]) + Math.abs(w[1]) === 2 ? k : Math.ceil(k / 2));
    const apex: Pt = [M[0] + s * perp[0], M[1] + s * perp[1]];
    const P1: Pt = [M[0] + w[0], M[1] + w[1]], P2: Pt = [M[0] - w[0], M[1] - w[1]];
    const pts = [apex, P1, P2];
    if (!pts.every((p) => inGrid(p, 10, 10))) continue;
    const legs = dist(apex, P1);
    if (Math.abs(legs - dist(P1, P2)) < 1e-6) continue; // gleichseitig ausgeschlossen
    const order = shuffle(rng, [0, 1, 2]);
    const tri = order.map((i) => pts[i]);
    const names = ["A", "B", "C"];
    const apexName = names[order.indexOf(0)];
    const greek: Record<string, string> = { A: "α", B: "β", C: "γ" };
    const opts = names.map((n) => `die Winkelhalbierende von ${greek[n]} (bei ${n})`);
    const right = opts[names.indexOf(apexName)];
    const others = names.filter((n) => n !== apexName);
    const legSq = (p: Pt, q: Pt) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    const worked: WorkedLine[] = [
      { title: "Gleich lange Seiten", text: `${apexName}${others[0]} und ${apexName}${others[1]} sind gleich lang (${legSq(tri[names.indexOf(apexName)], tri[names.indexOf(others[0])])} und ${legSq(tri[names.indexOf(apexName)], tri[names.indexOf(others[1])])} Kästchenquadrate), die dritte Seite ist anders.` },
      { title: "Symmetrieachse", text: `Beim Falten entlang der Winkelhalbierenden bei ${apexName} fallen die beiden gleich langen Seiten genau aufeinander: Sie ist die Symmetrieachse.` },
      { title: "Probe", text: `Probe: Die beiden Winkel an den Ecken ${others[0]} und ${others[1]} sind gleich groß, weil ihre gegenüberliegenden Seiten gleich lang sind.` },
    ];
    return {
      steps: [{ ...step(`Das Dreieck hat die Ecken A(${tri[0].join("|")}), B(${tri[1].join("|")}) und C(${tri[2].join("|")}). Welche Winkelhalbierende ist Symmetrieachse des Dreiecks?`, [
        { t: "coord", xMax: 10, yMax: 10, points: tri.map((p, i) => ({ at: p, label: names[i] })), polygons: [{ points: tri }] },
        withCards(inOrder(opts, [right], false), (_o, i) => `Bei ${names[i]} sind die beiden anliegenden Seiten verschieden lang. Suche die Ecke, an der zwei gleich lange Seiten zusammenstoßen.`,
          (_o, i) => ({ why: `Bei ${names[i]} stoßen zwei verschieden lange Seiten zusammen.`, tag: "Seitenlängen verglichen", next: "Suche die Ecke, an der zwei gleich lange Seiten zusammenstoßen.", row: 0 })),
      ], "Vergleiche die 3 Seiten AB, BC und CA im Koordinatensystem. Welche 2 sind gleich lang?",
      `${apexName}${others[0]} und ${apexName}${others[1]} sind gleich lang (gleiche Kästchenmuster). Die Winkelhalbierende bei ${apexName} ist Symmetrieachse.`), hintRetry: "Prüfe zuerst bei Ecke A: Sind die Seiten AB und AC gleich lang? Wenn nicht, prüfe B und dann C.", worked }],
    };
  }
  throw new Error("winkelhalbierende L3");
}

// ===========================================================================
// 5.2 Punktsymmetrie

/** punktsymmetrische Kästchenfigur: Hälfte + Bild bei halber Drehung um (4|2) bzw. um die Mitte des Kästchens (3|1) */
function pointBlob(rng: Rng, n: number, cellCenter = false): Cell[] {
  for (let guard = 0; guard < 200; guard++) {
    const half = randomBlob(rng, n, 4, 3);
    const img = half.map(([x, y]) => (cellCenter ? [6 - x, 2 - y] : [7 - x, 3 - y]) as Cell);
    const full = normCells(uniqCells([...half, ...img]));
    if (connected(full) && full.length >= n + 2) return full;
  }
  return normCells(pix(["XX..", ".XX.", "..XX"]));
}

const CAT = ["nur Achse", "nur Punkt", "beides", "keine"];
const sameShape = (a: Shape, b: Shape) => JSON.stringify(normShape(a)) === JSON.stringify(normShape(b));
/** Zuordnung „nur Achse / nur Punkt / beides / keine“: bei falscher Wahl gezielt die Abbildung prüfen lassen, die nicht passt (ohne die Lösung zu nennen) */
function catSelect(cat: number): SelectGapT {
  const has = (c: number): [boolean, boolean] => [c === 0 || c === 2, c === 1 || c === 2]; // [Achse, Punkt]
  const [ax, pt] = has(cat);
  const mistakes = [0, 1, 2, 3].filter((o) => o !== cat).map((option) => {
    const [cAx, cPt] = has(option);
    const parts = [ax !== cAx ? "Falte die Figur: Passen die Hälften genau aufeinander?" : "", pt !== cPt ? "Dreh die Figur halb (180°): Sieht sie danach genauso aus?" : ""].filter(Boolean);
    const why = [ax !== cAx ? "Beim Falten passen die Hälften nicht genau aufeinander." : "", pt !== cPt ? "Nach einer halben Drehung sieht die Figur anders aus." : ""].filter(Boolean).join(" ");
    return { option, message: parts.join(" "), why, tag: "Symmetrie geprüft", next: "Prüfe die Figur erneut durch Falten und durch eine halbe Drehung." };
  });
  return { ...sel(CAT, cat), mistakes };
}
const catOf = (s: Shape) => (isAxisSym(s) ? (isPointSym(s) ? 2 : 0) : isPointSym(s) ? 1 : 3);
const windmill = (n: number, r = 3): Shape => normShape(rotated({ polys: [P([[0, 0], [r, 0], [r, -r * 0.42]], true)] }, n));

function punktsymErkennen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const yesPool = ["N", "S", "Z", "H", "I", "O", "0", "8"];
    const noPool = ["A", "B", "E", "F", "K", "M", "T", "U", "V", "W", "Y", "L", "P", "R", "G", "J", "6", "9", "3", "4", "7", "1", "C", "D"];
    const nYes = randInt(rng, 1, 3);
    let chars: string[];
    do chars = shuffle(rng, [...sample(rng, yesPool, nYes), ...sample(rng, noPool, 5 - nYes)]); while (chars.includes("O") && chars.includes("0"));
    const yes = chars.filter((c) => isPointSym(letterShape(c)));
    const no = chars.filter((c) => !isPointSym(letterShape(c)));
    const axisOnly = no.filter((c) => isAxisSym(letterShape(c)));
    const { width, height, items } = layout(chars.map((c) => ({ shape: letterShape(c) })), 5, 2);
    const worked: WorkedLine[] = [
      { title: "Drehen", text: "Drehe jedes Zeichen in Gedanken um eine halbe Drehung (180°) um seine Mitte: Sieht es danach genau gleich aus?" },
      ...chars.map((c) => ({ title: c, text: isPointSym(letterShape(c)) ? `${c} ist punktsymmetrisch: Nach einer halben Drehung sieht er gleich aus.` : `${c} ist nicht punktsymmetrisch: Nach einer halben Drehung sieht er anders aus.` + (isAxisSym(letterShape(c)) ? " Er ist nur achsensymmetrisch." : "") })),
      { title: "Ergebnis", text: `Punktsymmetrisch: ${list(yes)}.` },
    ];
    return {
      steps: [{ ...step("Welche Zeichen sind punktsymmetrisch? Wähle alle aus.", [fig(width, height, items), withCards(inOrder(chars, yes), (c, _i, correct) => correct
        ? "Es fehlt noch ein punktsymmetrisches Zeichen. Dreh jedes Zeichen, das du nicht angekreuzt hast, in Gedanken um 180°."
        : "Dreh das Zeichen in Gedanken um eine halbe Drehung: Es sieht danach anders aus." + (isAxisSym(letterShape(c)) ? " Achsensymmetrisch reicht nicht." : ""),
        (_c, i, correct) => correct
          ? { why: "Bei einer halben Drehung fällt das Zeichen genau auf sich.", tag: "punktsymmetrisch", next: "Prüfe noch die übrigen Zeichen auf eine halbe Drehung.", row: i + 1 }
          : { why: "Nach einer halben Drehung sieht das Zeichen anders aus.", tag: "keine halbe Drehung", next: "Drehe es in Gedanken halb und vergleiche.", row: i + 1 })], "Drehe die Zeichen der Reihe nach um 180°. Bei welchen sieht sie danach gleich aus?",
        `Punktsymmetrisch: ${list(yes)}.` + (axisOnly.length ? ` ${list(axisOnly)} ${axisOnly.length > 1 ? "sind" : "ist"} nur achsensymmetrisch.` : "") +
        (no.length > axisOnly.length ? ` ${list(no.filter((c) => !axisOnly.includes(c)))} ${no.length - axisOnly.length > 1 ? "sind" : "ist"} weder achsen- noch punktsymmetrisch.` : "")), hintRetry: `Drehe ${chars[0]} in Gedanken um 180°. Sieht es danach genau gleich aus?`, worked }],
    };
  }
  if (level === 2) {
    const nYes = randInt(rng, 1, 3);
    const yesMakers: (() => Named)[] = [
      () => ({ name: "Kästchen", shape: { cells: pointBlob(rng, randInt(rng, 3, 5), rng() < 0.4) } }),
      () => ({ name: "Kästchen", shape: { cells: pointBlob(rng, randInt(rng, 3, 5)) } }),
      () => signShape(pick(rng, ["Vorfahrtstraße", "Einfahrt verboten", "Halteverbot", "Durchfahrt verboten", "Andreaskreuz"])),
      () => quadShape(rng, "Parallelogramm"),
    ];
    const noMakers: (() => Named)[] = [
      () => { const m = pick(rng, SMALL_MOTIFS.filter((mm) => !isPointSym({ cells: motifCells(mm) }))); return { name: m.name, shape: { cells: turnCells(motifCells(m), randInt(rng, 0, 3)) } }; },
      () => { const c = pointBlob(rng, randInt(rng, 3, 5)); const d = deviate(rng, c, (x) => !isPointSym({ cells: x })); return { name: "Kästchen", shape: { cells: d ?? c } }; },
      () => signShape(pick(rng, ["Vorfahrt gewähren", "Einbahnstraße", "Gefahrenstelle"])),
      () => ({ name: "Kästchen", shape: { cells: normCells(randomBlob(rng, randInt(rng, 5, 7), 4, 4)) } }),
    ];
    let named: Named[] = [];
    for (let i = 0; i < 4; i++) {
      for (let guard = 0; guard < 50; guard++) {
        const cand = i < nYes ? pick(rng, yesMakers)() : pick(rng, noMakers)();
        const dup = named.some((x) => sameShape(x.shape, cand.shape));
        if (!dup && isPointSym(cand.shape) === i < nYes && named.filter((x) => SIGNS.includes(x.name)).length + (SIGNS.includes(cand.name) ? 1 : 0) <= 2) { named.push(cand); break; }
      }
    }
    named = shuffle(rng, named);
    const labels = ABC.slice(0, named.length);
    const { width, height, items } = layout(named.map((n, i) => ({ shape: n.shape, label: labels[i] })), 4, 2);
    const yes = labels.filter((_, i) => isPointSym(named[i].shape));
    const axisOnly = labels.filter((_, i) => !isPointSym(named[i].shape) && isAxisSym(named[i].shape));
    const neither = labels.filter((_, i) => !isPointSym(named[i].shape) && !isAxisSym(named[i].shape));
    const worked: WorkedLine[] = [
      { title: "Drehen", text: "Drehe jede Figur in Gedanken um 180° um ihre Mitte: Sieht sie danach genau gleich aus?" },
      ...named.map((n, i) => ({ title: `Figur ${labels[i]}`, text: isPointSym(n.shape) ? `${labels[i]} ist punktsymmetrisch: Nach einer halben Drehung sieht sie gleich aus.` : `${labels[i]} ist nicht punktsymmetrisch: Nach einer halben Drehung sieht sie anders aus.` + (isAxisSym(n.shape) ? " Sie ist nur achsensymmetrisch." : "") })),
      { title: "Ergebnis", text: `Punktsymmetrisch: ${list(yes)}.` },
    ];
    const expl = `Punktsymmetrisch: ${list(yes)}.` +
      (axisOnly.length ? ` ${list(axisOnly)} ${axisOnly.length > 1 ? "sind" : "ist"} nur achsensymmetrisch.` : "") +
      (neither.length ? ` ${list(neither)} ${neither.length > 1 ? "sind" : "ist"} weder achsen- noch punktsymmetrisch.` : "");
    return {
      steps: [{ ...step("Welche Figuren sind punktsymmetrisch? Wähle alle aus.", [fig(width, height, items), withCards(inOrder(labels, yes), (_l, i, correct) => correct
        ? "Es fehlt noch eine punktsymmetrische Figur. Dreh jede Figur, die du nicht angekreuzt hast, in Gedanken um 180°."
        : "Nach einer halben Drehung sieht diese Figur anders aus." + (isAxisSym(named[i].shape) ? " Achsensymmetrisch reicht nicht." : ""),
        (_l, i, correct) => correct
          ? { why: "Bei einer halben Drehung fällt die Figur genau auf sich.", tag: "punktsymmetrisch", next: "Prüfe noch die übrigen Figuren auf eine halbe Drehung.", row: i + 1 }
          : { why: "Nach einer halben Drehung sieht die Figur anders aus." + (isAxisSym(named[i].shape) ? " Sie ist nur achsensymmetrisch." : ""), tag: "keine halbe Drehung", next: "Drehe sie in Gedanken halb und vergleiche.", row: i + 1 })], `Drehe die 4 Figuren nacheinander um 180°: Sieht Figur A (${named[0].name}) danach gleich aus?`, expl), hintRetry: `Prüfe bei Figur ${labels[0]} (${named[0].name}) zuerst einen Punkt am Rand: Gibt es gegenüber der Mitte genau denselben Punkt?`, worked }],
    };
  }
  // schwer: einteilen
  const makers: Record<number, (() => Named)[]> = {
    2: [() => flagShape(rng, pick(rng, ["3 Streifen quer", "3 Streifen längs", "Kreuz mittig", "Kreis mittig"])), () => ({ name: "H", shape: letterShape(pick(rng, ["H", "I", "O", "X"])) }), () => quadShape(rng, pick(rng, ["Rechteck", "Raute"])), () => signShape("Andreaskreuz")],
    0: [() => ({ name: "Buchstabe", shape: letterShape(pick(rng, ["A", "T", "U", "M", "V", "W", "Y", "B", "C", "D", "E", "K"])) }), () => simpleForm(rng, pick(rng, ["Haus", "Pfeil", "Dreieck", "Drachen"])), () => flagShape(rng, pick(rng, ["2 Streifen quer", "Keil", "Kreuz versetzt", "Kreis versetzt"])), () => signShape("Vorfahrt gewähren")],
    1: [() => ({ name: "Buchstabe", shape: letterShape(pick(rng, ["N", "S", "Z"])) }), () => quadShape(rng, "Parallelogramm"), () => flagShape(rng, "Ecken"), () => ({ name: "Windrad", shape: windmill(pick(rng, [2, 4])) }), () => ({ name: "Kästchen", shape: { cells: pointBlob(rng, 4) } })],
    3: [() => ({ name: "Buchstabe", shape: letterShape(pick(rng, ["F", "L", "P", "R", "G", "J"])) }), () => flagShape(rng, "Diagonale"), () => simpleForm(rng, pick(rng, ["Dreieck schief", "Blitz", "Fahne"])), () => ({ name: "Windrad", shape: windmill(3) })],
  };
  for (let attempt = 0; attempt < 100; attempt++) {
    const cats = [randInt(rng, 0, 3), randInt(rng, 0, 3), randInt(rng, 0, 3), randInt(rng, 0, 3)];
    if (new Set(cats).size < 3) continue;
    const named = cats.map((c) => pick(rng, makers[c])());
    if (named.some((n, i) => catOf(n.shape) !== cats[i])) continue;
    if (named.some((n, i) => named.some((m, j) => j < i && sameShape(n.shape, m.shape)))) continue;
    const labels = ABC.slice(0, 4);
    const { width, height, items } = layout(named.map((n, i) => ({ shape: n.shape, label: labels[i] })), 4, 2);
    const catReason = (c: number) => c === 2 ? "Sie lässt sich falten und kommt nach einer halben Drehung mit sich zur Deckung."
      : c === 0 ? "Sie lässt sich falten, kommt aber nach einer halben Drehung nicht mit sich zur Deckung."
        : c === 1 ? "Nach einer halben Drehung kommt sie mit sich zur Deckung, beim Falten passt sie nicht."
          : "Weder Falten noch eine halbe Drehung führen die Figur in sich über.";
    const worked: WorkedLine[] = [
      { title: "Zweimal prüfen", text: "Prüfe jede Figur zweimal: Lässt sie sich falten (Achse)? Sieht sie nach einer halben Drehung gleich aus (Punkt)?" },
      ...labels.map((l, i) => ({ title: `Figur ${l}`, text: `${l} ist ${CAT[cats[i]]}: ${catReason(cats[i])}` })),
      { title: "Ergebnis", text: labels.map((l, i) => `${l}: ${CAT[cats[i]]}`).join(", ") + "." },
    ];
    return {
      steps: [{ ...step("Ist die Figur nur achsensymmetrisch, nur punktsymmetrisch, beides oder keine der beiden Symmetrien?", [
        fig(width, height, items),
        { t: "table", head: [["Figur"], ["Symmetrie"]], rows: labels.map((l, i) => [[l], [catSelect(cats[i])]]) },
      ], `Falte Figur ${labels[0]} (${named[0].name}) und drehe sie um 180°: Welche Symmetrie erkennst du?`,
      labels.map((l, i) => `${l}: ${CAT[cats[i]]}`).join(", ") + "."), hintRetry: `Prüfe Figur ${labels[0]} zuerst durch Falten, dann durch Drehen um 180°. Notiere beide Ergebnisse getrennt.`, worked }],
    };
  }
  throw new Error("punktsym-erkennen L3");
}

// punktsym-zentrum --------------------------------------------------------------

function punktsymZentrum(level: Level, rng: Rng): Draft {
  const cols = 12, rows = 10;
  for (let attempt = 0; attempt < 300; attempt++) {
    let grid: Content, Z: Pt, expl: string, worked: WorkedLine[], instr = "Setze das Symmetriezentrum Z der Figur.", hintText: string, retry = "";
    if (level === 1) {
      const w = randInt(rng, 3, 8), h = randInt(rng, 2, 6), k = rng() < 0.5 ? 0 : randInt(rng, 1, 3);
      const x0 = randInt(rng, 1, cols - w - k - 1), y0 = randInt(rng, 1, rows - h - 1);
      const pts: Pt[] = k ? [[x0 + k, y0], [x0 + k + w, y0], [x0 + w, y0 + h], [x0, y0 + h]] : rectPts(x0, y0, w, h);
      Z = [x0 + (w + k) / 2, y0 + h / 2];
      hintText = `Verbinde A(${pts[0].join("|")}) mit C(${pts[2].join("|")}): Wo schneiden sich die Diagonalen?`;
      retry = `Von A(${pts[0].join("|")}) bis C(${pts[2].join("|")}): Zähle die Kästchen und halbiere sie.`;
      grid = { t: "grid", cols, rows, polygons: [{ points: pts }], points: pts.map((p, i) => ({ at: p, label: ABC[i] })), place: [gp("Z", Z, undefined, [
        ...pts.map((p): GpMistake => ({ at: p, message: "Das Symmetriezentrum liegt nicht in einer Ecke.", why: "Das Zentrum liegt in der Mitte der Figur, nicht auf einem Eckpunkt.", rule: "Das Symmetriezentrum ist der Schnittpunkt der Diagonalen.", next: "Verbinde zwei gegenüberliegende Ecken und nimm die Mitte dieser Strecke.", tag: "Ecke statt Mitte", row: 1 })),
        ...pts.map((p, i): GpMistake => ({ at: [(p[0] + pts[(i + 1) % 4][0]) / 2, (p[1] + pts[(i + 1) % 4][1]) / 2], message: "Die Mitte einer Seite ist nicht das Zentrum. Z ist der Schnittpunkt der Diagonalen.", why: "Die Seitenmitte liegt nicht in der Mitte der ganzen Figur.", next: "Nimm den Schnittpunkt der beiden Diagonalen.", tag: "Seitenmitte statt Mitte", row: 1 }))])], snap: 0.5 };
      expl = `Z ist der Schnittpunkt der Diagonalen AC und BD, also die Mitte von A und C: von A aus ${moves(Z[0] - pts[0][0], Z[1] - pts[0][1])}.`;
      worked = [
        { title: "Diagonalen", text: "Die Diagonalen AC und BD schneiden sich in der Mitte der Figur." },
        { title: "Mitte", text: `Z liegt genau in der Mitte von A und C: von A aus ${moves(Z[0] - pts[0][0], Z[1] - pts[0][1])}, also Z(${Z.join("|")}).` },
        { title: "Probe", text: "Probe: Dreht man die Figur um 180° um Z, fällt jede Ecke auf die gegenüberliegende Ecke." },
      ];
    } else if (level === 2 || rng() < 0.5) {
      const cc = level === 3;
      const cells = pointBlob(rng, randInt(rng, 3, 5), cc);
      const b = cellsBox(cells);
      const ox = randInt(rng, 1, cols - b.x1 - 1), oy = randInt(rng, 1, rows - b.y1 - 1);
      const placed = shiftCells2(cells, ox, oy);
      const all = featureCenter(placed);
      Z = all;
      hintText = "Suche zwei gefärbte Kästchen, die bei 180° aufeinander fallen. Wo liegt ihre Mitte?";
      retry = "Nimm ein gefärbtes Kästchen am Rand und drehe es in Gedanken um 180°. Wo müsste sein Gegenstück liegen?";
      if (!Number.isInteger(Z[0] * 2) || !Number.isInteger(Z[1] * 2)) continue;
      if (!cc && (!Number.isInteger(Z[0]) || !Number.isInteger(Z[1]))) continue;
      grid = { t: "grid", cols, rows, filled: placed, place: [gp("Z", Z, undefined, ([[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]] as Pt[]).map((d): GpMistake => ({ at: [Z[0] + d[0], Z[1] + d[1]], message: "Prüfe mit zwei Kästchen, die zusammengehören: Ist Z von beiden genau gleich weit entfernt?", why: "Z muss genau in der Mitte zwischen zwei zusammengehörigen Kästchen liegen.", next: "Suche zwei Kästchen, die bei der halben Drehung aufeinander fallen, und nimm ihre Mitte.", tag: "Mitte verfehlt", row: 1 })))], snap: 0.5 };
      const zCell = cellSet(placed).has(`${Math.floor(Z[0])},${Math.floor(Z[1])}`);
      expl = cc ? (zCell ? "Z liegt in der Mitte eines Kästchens: Dieses Kästchen wird bei der halben Drehung auf sich selbst abgebildet." : "Z liegt in der Mitte eines Kästchens, genau in der Mitte der Figur: Jedes Kästchen hat ein Gegenstück gleich weit auf der anderen Seite von Z.") : "Z liegt auf einem Gitterpunkt genau in der Mitte der Figur: Jedes Kästchen hat ein Gegenstück gleich weit auf der anderen Seite von Z.";
      worked = [
        { title: "Gegenstücke", text: "Suche zwei gefärbte Kästchen, die bei einer halben Drehung aufeinander fallen." },
        { title: "Mitte", text: `${cc ? "Z liegt in der Mitte eines Kästchens" : "Z liegt auf einem Gitterpunkt"} genau in der Mitte der Figur: Z(${Z.join("|")}).` },
        { title: "Probe", text: "Probe: Dreht man die Figur um 180° um Z, hat jedes gefärbte Kästchen wieder ein gefärbtes Gegenstück." },
      ];
    } else {
      // Zentrum aus Figur und Bildfigur
      Z = [randInt(rng, 9, 15) / 2, randInt(rng, 7, 13) / 2];
      hintText = "Verbinde A mit A′ und nimm die Mitte der Strecke. Wo liegt sie?";
      const tri = randomPolygon(rng, 3, 1, 1, cols - 1, rows - 1, (p) => { const q: Pt = [2 * Z[0] - p[0], 2 * Z[1] - p[1]]; return p[0] < Z[0] - 0.5 && inGrid(q, cols, rows) && q[0] >= 1 && q[1] >= 1 && q[0] <= cols - 1 && q[1] <= rows - 1; }, 3);
      if (!tri) continue;
      const img = tri.map((p) => [2 * Z[0] - p[0], 2 * Z[1] - p[1]] as Pt);
      retry = `Zähle von A(${tri[0].join("|")}) bis A′(${img[0].join("|")}) die Kästchen und halbiere sie.`;
      grid = { t: "grid", cols, rows, polygons: [{ points: tri }, { points: img }], points: [...tri.map((p, i) => ({ at: p, label: ABC[i] })), ...img.map((p, i) => ({ at: p, label: pr(ABC[i]) }))], place: [gp("Z", Z, undefined, [...tri, ...img].map((p): GpMistake => ({ at: p, message: "Z ist keine der Ecken. Suche die Mitte der Strecke von A nach A′.", why: "Das Zentrum liegt zwischen einem Punkt und seinem Bildpunkt, nicht auf einem Eckpunkt.", rule: "Das Zentrum ist der Mittelpunkt jeder Strecke PP′.", next: "Verbinde A mit A′ und nimm die Mitte dieser Strecke.", tag: "Ecke statt Mitte", row: 1 })))], snap: 0.5 };
      instr = "Das Dreieck A′B′C′ ist das Bild von ABC bei einer Punktspiegelung. Setze das Zentrum Z.";
      expl = `Z ist die Mitte der Strecke AA′: von A aus ${moves(Z[0] - tri[0][0], Z[1] - tri[0][1])}.`;
      worked = [
        { title: "Punkt und Bild", text: `A und A′ liegen gleich weit auf verschiedenen Seiten von Z.` },
        { title: "Mitte", text: `Z ist die Mitte der Strecke AA′: von A aus ${moves(Z[0] - tri[0][0], Z[1] - tri[0][1])}, also Z(${Z.join("|")}).` },
        { title: "Probe", text: "Probe: Auch B und B′ sowie C und C′ sind gleich weit von Z entfernt." },
      ];
    }
    return {
      steps: [{ ...step(instr + " Z kann auf einem Gitterpunkt oder in der Mitte eines Kästchens bzw. einer Kante liegen.", [grid], hintText, expl), hintRetry: retry, worked }],
    };
  }
  throw new Error("punktsym-zentrum");
}
const featureCenter = (cells: Cell[]): Pt => { const b = cellsBox(cells); return [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]; };

// punktspiegelung-punkt --------------------------------------------------------------

function punktspiegelungPunkt(level: Level, rng: Rng): Draft {
  const cols = 14, rows = 10;
  for (let attempt = 0; attempt < 300; attempt++) {
    const Z: Pt = [randInt(rng, 5, 9), randInt(rng, 3, 7)];
    const img = (p: Pt): Pt => [2 * Z[0] - p[0], 2 * Z[1] - p[1]];
    const ok = (p: Pt) => { const q = img(p); return !(p[0] === Z[0] && p[1] === Z[1]) && q[0] >= 1 && q[1] >= 1 && q[0] <= cols - 1 && q[1] <= rows - 1 && p[0] >= 1 && p[1] >= 1; };
    let pts: Pt[] | null;
    if (level === 1) { const p: Pt = [randInt(rng, 1, cols - 1), randInt(rng, 1, rows - 1)]; pts = ok(p) && dist(p, Z) >= 2 ? [p] : null; }
    else if (level === 2) {
      pts = randomPolygon(rng, 3, 1, 1, cols - 1, rows - 1, (p) => ok(p), 3);
      // Z nicht in der Figur, Figur und Bild überlappen nicht
      if (pts && (insideConvex(pts, Z) || pts.some((p, i) => pts!.some((q, j) => segmentsTouch(p, pts![(i + 1) % 3], [2 * Z[0] - q[0], 2 * Z[1] - q[1]], [2 * Z[0] - pts![(j + 1) % 3][0], 2 * Z[1] - pts![(j + 1) % 3][1]]))))) pts = null;
    }
    else if (rng() < 0.5) {
      // Z ist eine Ecke
      const q = randomPolygon(rng, 3, 1, 1, cols - 1, rows - 1, (p) => ok(p) && p[0] <= Z[0], 3);
      pts = q ? orderAround([...q, Z]) : null;
      if (pts && (!convex(pts) || collinear3(pts))) pts = null;
    } else {
      pts = randomPolygon(rng, 4, 1, 1, cols - 1, rows - 1, (p) => ok(p), 6);
      if (pts && !insideConvex(pts, Z)) pts = null;
    }
    if (!pts) continue;
    const images = pts.map((p) => (p[0] === Z[0] && p[1] === Z[1] ? p : img(p)));
    if (level === 3 && images.some((q) => q[0] < 0 || q[1] < 0 || q[0] > cols || q[1] > rows)) continue;
    const names = ABC.slice(0, pts.length);
    const baseGrid: Extract<Content, { t: "grid" }> = {
      t: "grid", cols, rows,
      ...(pts.length >= 3 ? { polygons: [{ points: pts }], connect: "closed" as const } : {}),
      points: [{ at: Z, label: "Z", center: true }, ...pts.map((p, i) => ({ at: p, label: names[i] }))],
    };
    const grid: Content = { ...baseGrid, place: images.map((q, i) => gp(pr(names[i]), q, undefined, pointMirrorMistakes(pts![i], Z, cols, rows, 1 + i))) };
    const showGrid: Content = { ...baseGrid, points: [...(baseGrid.points ?? []), ...images.map((q, i) => ({ at: q, label: pr(names[i]) }))] };
    const what = pts.length === 1 ? `den Punkt ${names[0]}` : `das ${pts.length === 3 ? "Dreieck" : "Viereck"} ${names.join("")}`;
    const expl = pts.map((p, i) => (p[0] === Z[0] && p[1] === Z[1] ? `${names[i]} = Z bleibt liegen` : `${names[i]} → Z: ${moves(Z[0] - p[0], Z[1] - p[1])}, von Z aus noch einmal so weit`)).join("; ") + `. Z ist jeweils der Mittelpunkt der Strecke vom Punkt zum Bildpunkt.`;
    const worked: WorkedLine[] = [
      { title: "Weg bis Z", text: "Gehe von jedem Punkt bis Z und dann in derselben Richtung noch einmal genauso weit." },
      ...pts.map((p, i) => p[0] === Z[0] && p[1] === Z[1]
        ? { title: `${names[i]} auf Z`, text: `${names[i]} liegt auf Z und bleibt beim Drehen liegen.` }
        : { title: `${names[i]} → ${pr(names[i])}`, text: `${names[i]} → Z: ${moves(Z[0] - p[0], Z[1] - p[1])}; von Z aus noch einmal so weit: ${pr(names[i])}(${images[i].join("|")}).` }),
      { title: "Probe", text: `Z ist Mittelpunkt jeder Strecke ${names[0]}${pr(names[0])}${pts.length > 1 ? " (und ebenso der übrigen)" : ""}: Punkt und Bildpunkt sind gleich weit von Z entfernt.` },
      { title: "Skizze", text: "Figur, Zentrum Z und Bildfigur.", show: [showGrid] },
    ];
    const mainStep: Step = { ...step(`Spiegle ${what} am Punkt Z. Setze ${list(names.map(pr))}.`, [grid],
      `Gehe von ${names[0]}(${pts[0].join("|")}) bis Z(${Z.join("|")}) und noch einmal so weit.`, expl), hintRetry: samePt(pts[0], Z)
      ? `${names[0]} liegt auf Z und bleibt liegen. Von ${names[1]}(${pts[1].join("|")}) bis Z gehst du ${moves(Z[0] - pts[1][0], Z[1] - pts[1][1])}, von Z aus noch einmal so weit.`
      : `Von ${names[0]}(${pts[0].join("|")}) bis Z(${Z.join("|")}) gehst du ${moves(Z[0] - pts[0][0], Z[1] - pts[0][1])}. Von Z aus noch einmal so weit.`, worked };
    if (level === 1) return { steps: [mainStep] };
    const right = "Z ist der Mittelpunkt der Strecke von einem Punkt zu seinem Bildpunkt.";
    const wrong = ["Z liegt näher am Punkt als am Bildpunkt.", "Punkt und Bildpunkt liegen auf derselben Seite von Z."];
    const opts = shuffle(rng, [right, ...wrong]);
    const checkStep: Step = { ...step("Was gilt bei der Punktspiegelung für einen Punkt und seinen Bildpunkt?", [
      text({ ...sel(opts, opts.indexOf(right)), mistakes: wrong.map((option) => ({ option: opts.indexOf(option), message: option === wrong[0] ? "Punkt und Bildpunkt sind gleich weit von Z entfernt." : "Der Bildpunkt liegt auf der anderen Seite von Z.", why: option === wrong[0] ? "Z ist von Punkt und Bildpunkt gleich weit entfernt." : "Beim Punktspiegeln wechselt der Punkt die Seite von Z.", tag: "Eigenschaft geprüft", next: "Vergleiche Abstand und Seite von Punkt und Bildpunkt.", row: 1 })) }),
    ], `Vergleiche die 2 Abstände von ${names[0]} und ${pr(names[0])} zu Z. Was fällt dir auf?`, "Z liegt genau in der Mitte: Punkt und Bildpunkt sind gleich weit von Z entfernt und liegen auf verschiedenen Seiten."), worked: [
      { title: "Beobachtung", text: `Im Bild liegen ${names[0]} und ${pr(names[0])} einander gegenüber, dazwischen liegt Z.` },
      { title: "Eigenschaft", text: "Z ist der Mittelpunkt der Strecke vom Punkt zum Bildpunkt." },
      { title: "Probe", text: "Beide Punkte sind gleich weit von Z entfernt; der Umlaufsinn bleibt beim Drehen erhalten." },
    ] };
    return { steps: [mainStep, checkStep] };
  }
  throw new Error("punktspiegelung-punkt");
}
/** typische falsche Lagen bei der Punktspiegelung: nur bis Z gegangen, nicht gespiegelt, nur waagerecht bzw. nur senkrecht gespiegelt */
function pointMirrorMistakes(p: Pt, Z: Pt, cols?: number, rows?: number, row?: number): GpMistake[] {
  if (samePt(p, Z)) return [];
  const out: GpMistake[] = [
    { at: Z, message: "Du bist nur bis Z gegangen. Von Z aus geht es noch einmal genauso weit weiter.", why: "Der halbe Weg wurde als ganzer genommen.", rule: "Z ist der Mittelpunkt der Strecke PP′.", next: "Gehe von Z aus in dieselbe Richtung noch einmal so weit.", tag: "nur bis Z", row },
    { at: p, message: "Das ist der Ausgangspunkt. Der Bildpunkt liegt auf der anderen Seite von Z.", why: "Der Bildpunkt entsteht durch die Punktspiegelung, nicht durch Abschreiben.", tag: "nicht gespiegelt", next: "Gehe vom Punkt durch Z hindurch gleich weit weiter.", row },
    { at: [2 * Z[0] - p[0], p[1]], message: "Das wäre eine Spiegelung an einer senkrechten Geraden. Bei der Punktspiegelung gehst du waagerecht und senkrecht durch Z.", why: "Nur der waagerechte Weg wurde gespiegelt, der senkrechte fehlt.", tag: "nur waagerecht", next: "Gehe in beiden Richtungen durch Z.", row },
    { at: [p[0], 2 * Z[1] - p[1]], message: "Das wäre eine Spiegelung an einer waagerechten Geraden. Bei der Punktspiegelung gehst du waagerecht und senkrecht durch Z.", why: "Nur der senkrechte Weg wurde gespiegelt, der waagerechte fehlt.", tag: "nur senkrecht", next: "Gehe in beiden Richtungen durch Z.", row },
  ];
  return cols === undefined || rows === undefined ? out : out.filter((m) => inGrid(m.at, cols, rows));
}
function insideConvex(pts: Pt[], p: Pt): boolean {
  let sign = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const c = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    if (c === 0) return false;
    if (!sign) sign = Math.sign(c); else if (Math.sign(c) !== sign) return false;
  }
  return true;
}

// punktspiegelung-koordinaten -----------------------------------------------------------

function punktspiegelungKoord(level: Level, rng: Rng): Draft {
  const xMax = 12, yMax = 10;
  for (let attempt = 0; attempt < 300; attempt++) {
    const Z: Pt = [randInt(rng, 4, 8), randInt(rng, 3, 7)];
    const img = (p: Pt): Pt => [2 * Z[0] - p[0], 2 * Z[1] - p[1]];
    const inside = (p: Pt) => p[0] >= 0 && p[1] >= 0 && p[0] <= xMax && p[1] <= yMax;
    const coordGaps = (name: string, p: Pt, q: Pt, row: number): Inline[] => [`${name}(`,
      num(q[0], { mistakes: [mistakeD(p[0], `Das ist die x-Koordinate des Ausgangspunkts.`, { why: "Die x-Koordinate des Bildpunkts liegt auf der anderen Seite von Z.", tag: "x nicht gespiegelt", next: "Gehe den x-Abstand bis Z und noch einmal so weit.", row }), mistakeD(Z[0], "Du bist nur bis Z gegangen. Geh von Z aus genauso weit weiter.", { why: "Der halbe Weg wurde als ganzer genommen.", rule: "Z ist der Mittelpunkt der Strecke PP′.", next: "Gehe von Z aus genauso weit weiter.", tag: "nur bis Z", row })] }), " | ",
      num(q[1], { mistakes: [mistakeD(p[1], `Das ist die y-Koordinate des Ausgangspunkts.`, { why: "Die y-Koordinate des Bildpunkts liegt auf der anderen Seite von Z.", tag: "y nicht gespiegelt", next: "Gehe den y-Abstand bis Z und noch einmal so weit.", row }), mistakeD(Z[1], "Du bist nur bis Z gegangen. Geh von Z aus genauso weit weiter.", { why: "Der halbe Weg wurde als ganzer genommen.", rule: "Z ist der Mittelpunkt der Strecke PP′.", next: "Gehe von Z aus genauso weit weiter.", tag: "nur bis Z", row })] }), ")   "];
    if (level === 3) {
      const P1: Pt = [randInt(rng, 0, 6), randInt(rng, 0, yMax)];
      const d: Pt = [2 * randInt(rng, 1, 3), 2 * randInt(rng, -2, 2)];
      const P2: Pt = [P1[0] + d[0], P1[1] + d[1]];
      const Zm: Pt = [(P1[0] + P2[0]) / 2, (P1[1] + P2[1]) / 2];
      const Q: Pt = [randInt(rng, 0, xMax), randInt(rng, 0, yMax)];
      const Q2: Pt = [2 * Zm[0] - Q[0], 2 * Zm[1] - Q[1]];
      if (!inside(P2) || !inside(Q2) || dist(Q, Zm) < 2 || dist(Q, P1) < 2 || dist(Q2, P2) < 2 || dist(Q, P2) < 2) continue;
      const worked: WorkedLine[] = [
        { title: "Mitte von PP′", text: `Z liegt genau in der Mitte von P und P′: von P nach P′ ${movesMath(d[0], d[1])}, die Hälfte führt zu Z(${Zm.join("|")}).` },
        { title: "Q spiegeln", text: `Q(${Q.join("|")}) → Z: ${movesMath(Zm[0] - Q[0], Zm[1] - Q[1])}, von Z aus noch einmal so weit: Q′(${Q2.join("|")}).` },
        { title: "Probe", text: "Z ist Mittelpunkt der Strecken PP′ und QQ′: Beide Punktepaare sind gleich weit von Z entfernt." },
      ];
      return {
        steps: [{ ...step(`P(${P1.join("|")}) wird am Punkt Z auf P′(${P2.join("|")}) gespiegelt. Setze Z. Spiegle dann Q an Z.`, [
          { t: "coord", xMax, yMax, points: [{ at: P1, label: "P" }, { at: P2, label: "P′" }, { at: Q, label: "Q" }], place: [gp("Z", Zm, undefined, [
            { at: P1, message: "P ist ein Punkt der Figur. Das Zentrum liegt genau in der Mitte zwischen P und P′.", why: "P ist ein Eckpunkt, nicht die Mitte.", next: "Verbinde P mit P′ und nimm die Mitte.", tag: "Punkt statt Mitte", row: 0 }, { at: P2, message: "P′ ist der Bildpunkt von P. Das Zentrum liegt genau in der Mitte zwischen P und P′.", why: "P′ ist ein Bildpunkt, nicht die Mitte.", next: "Verbinde P mit P′ und nimm die Mitte.", tag: "Punkt statt Mitte", row: 0 }]),
            gp("Q′", Q2, undefined, pointMirrorMistakes(Q, Zm, xMax, yMax, 1))] },
          text("Z(", num(Zm[0], { mistakes: [mistakeD(Math.abs(d[0]) / 2, "Das ist nur der halbe Weg von P nach P′. Gehe diesen halben Weg von P aus.", { why: "Der halbe Weg ist der Abstand, nicht die Koordinate.", tag: "Weg statt Koordinate", next: "Gehe den halben Weg von P aus und lies die Koordinate ab.", row: 0 }), mistakeD(P1[0] + P2[0], "Du hast addiert, aber nicht halbiert.", { why: "Für die Mitte muss die Summe halbiert werden.", tag: "nicht halbiert", next: "Teile die Summe der x-Werte durch 2.", row: 0 })] }), " | ",
            num(Zm[1], { mistakes: [mistakeD(Math.abs(d[1]) / 2, "Das ist nur der halbe Weg von P nach P′. Gehe diesen halben Weg von P aus.", { why: "Der halbe Weg ist der Abstand, nicht die Koordinate.", tag: "Weg statt Koordinate", next: "Gehe den halben Weg von P aus und lies die Koordinate ab.", row: 0 }), mistakeD(P1[1] + P2[1], "Du hast addiert, aber nicht halbiert.", { why: "Für die Mitte muss die Summe halbiert werden.", tag: "nicht halbiert", next: "Teile die Summe der y-Werte durch 2.", row: 0 })] }), ")   Q′(", num(Q2[0], { mistakes: [mistakeD(Q[0], "Das ist die x-Koordinate von Q.", { why: "Der Bildpunkt liegt auf der anderen Seite von Z.", tag: "x nicht gespiegelt", next: "Gehe den x-Abstand bis Z und noch einmal so weit.", row: 1 })] }), " | ", num(Q2[1], { mistakes: [mistakeD(Q[1], "Das ist die y-Koordinate von Q.", { why: "Der Bildpunkt liegt auf der anderen Seite von Z.", tag: "y nicht gespiegelt", next: "Gehe den y-Abstand bis Z und noch einmal so weit.", row: 1 })] }), ")"),
        ], `Vergleiche die Koordinaten von P(${P1.join("|")}) und P′(${P2.join("|")}): Wo liegt die Mitte?`, `Von P nach P′: ${movesMath(d[0], d[1])}. Die Hälfte davon führt zu Z(${Zm.join("|")}). Q(${Q.join("|")}) → Q′(${Q2.join("|")}).`), hintRetry: `Addiere die x-Werte von P(${P1.join("|")}) und P′(${P2.join("|")}) und halbiere die Summe. Mit den y-Werten machst du es genauso.`, worked }],
      };
    }
    let pts: Pt[] | null;
    if (level === 1) {
      const xs = sample(rng, [0, 1, 2, 3, Z[0] + 1, Z[0] + 2, Z[0] + 3].filter((x) => x !== Z[0] && x >= 0 && x <= xMax && inside(img([x, Z[1]])) && Math.abs(x - Z[0]) >= 1), 2);
      if (xs.length < 2) continue;
      pts = xs.map((x) => [x, Z[1]] as Pt);
    } else {
      const n = randInt(rng, 3, 4);
      pts = randomPolygon(rng, n, 0, 0, xMax, yMax, (p) => inside(img(p)) && dist(p, Z) >= 1.5, 3);
      if (pts && (insideConvex(pts, Z) || pts.some((p, i) => pts!.some((q, j) => segmentsTouch(p, pts![(i + 1) % n], img(q), img(pts![(j + 1) % n])))))) pts = null;
    }
    if (!pts) continue;
    const names = ABC.slice(0, pts.length);
    const imgs = pts.map(img);
    const hint = `Gehe von ${names[0]}(${pts[0].join("|")}) bis Z(${Z.join("|")}) und von Z aus gleich weit weiter.`;
    const base = { t: "coord" as const, xMax, yMax };
    const expl = pts.map((p, i) => `${names[i]}(${p.join("|")}) → ${pr(names[i])}(${imgs[i].join("|")})`).join(", ") + ".";
    const worked: WorkedLine[] = [
      { title: "Weg durch Z", text: "Gehe von jedem Punkt bis Z und von Z aus in derselben Richtung noch einmal so weit." },
      ...pts.map((p, i) => ({ title: `${names[i]} → ${pr(names[i])}`, text: `${names[i]}(${p.join("|")}) → Z: ${movesMath(Z[0] - p[0], Z[1] - p[1])}, von Z aus noch einmal so weit: ${pr(names[i])}(${imgs[i].join("|")}).` })),
      { title: "Probe", text: `Probe: Z ist Mittelpunkt jeder Strecke von einem Punkt zu seinem Bildpunkt; die Punkte sind gleich weit von Z entfernt.` },
      ...(level === 1 ? [] : [{ title: "Skizze", text: "Figur, Zentrum Z und Bildfigur.", show: [{ ...base, points: [{ at: Z, label: "Z" }, ...pts.map((p, i) => ({ at: p, label: names[i] })), ...imgs.map((q, i) => ({ at: q, label: pr(names[i]) }))], polygons: [{ points: pts }, { points: imgs }] } as Content] }]),
    ];
    if (level === 1) {
      const worked1: WorkedLine[] = [
        { title: "x-Richtung", text: pts.map((p, i) => `${names[i]} liegt ${Math.abs(p[0] - Z[0])} ${Math.abs(p[0] - Z[0]) === 1 ? "Einheit" : "Einheiten"} ${p[0] < Z[0] ? "links" : "rechts"} von Z, ${pr(names[i])} genauso weit ${p[0] < Z[0] ? "rechts" : "links"} von Z`).join("; ") + "." },
        { title: "Probe", text: "Z liegt genau in der Mitte jeder Verbindungsstrecke von Punkt und Bildpunkt." },
      ];
      const worked2: WorkedLine[] = [
        { title: "Koordinaten", text: pts.map((p, i) => `${names[i]}(${p.join("|")}) → ${pr(names[i])}(${imgs[i].join("|")}).`).join(" ") },
        { title: "Probe", text: "Die Bildpunkte liegen zu Z punktsymmetrisch: gleicher Abstand, andere Seite." },
      ];
      return {
        steps: [
          { ...step(`Spiegle die Punkte ${list(names)} am Punkt Z. Setze die Bildpunkte.`, [{ ...base, points: [{ at: Z, label: "Z" }, ...pts.map((p, i) => ({ at: p, label: names[i] }))], place: imgs.map((q, i) => gp(pr(names[i]), q, undefined, pointMirrorMistakes(pts![i], Z, xMax, yMax, 0))) }],
            hint, pts.map((p, i) => `${names[i]} liegt ${Math.abs(p[0] - Z[0])} ${Math.abs(p[0] - Z[0]) === 1 ? "Einheit" : "Einheiten"} ${p[0] < Z[0] ? "links" : "rechts"} von Z, ${pr(names[i])} genauso weit ${p[0] < Z[0] ? "rechts" : "links"} von Z`).join("; ") + "."), hintRetry: `Von ${names[0]}(${pts[0].join("|")}) bis Z(${Z.join("|")}) gehst du ${moves(Z[0] - pts[0][0], Z[1] - pts[0][1])}. Von Z aus noch einmal so weit.`, worked: worked1 },
          { ...step("Gib die Koordinaten der Bildpunkte an.", [{ ...base, points: [{ at: Z, label: "Z" }, ...pts.map((p, i) => ({ at: p, label: names[i] })), ...imgs.map((q, i) => ({ at: q, label: pr(names[i]) }))] }, text(...pts.flatMap((p, i) => coordGaps(pr(names[i]), p, imgs[i], 0)))],
            `Lies bei ${pr(names[0])}(${imgs[0].join("|")}) zuerst den x-Wert ab, dann den y-Wert.`, expl), hintRetry: `Z(${Z.join("|")}) liegt in der Mitte. Von ${names[0]}(${pts[0].join("|")}) bis Z sind es ${Math.abs(pts[0][0] - Z[0])} ${Math.abs(pts[0][0] - Z[0]) === 1 ? "Einheit" : "Einheiten"} nach ${pts[0][0] < Z[0] ? "rechts" : "links"}.`, worked: worked2 },
        ],
      };
    }
    return {
      steps: [{ ...step(`Spiegle das ${pts.length === 3 ? "Dreieck" : "Viereck"} ${names.join("")} am Punkt Z(${Z.join("|")}). Setze die Bildpunkte und gib ihre Koordinaten an.`, [
        { ...base, points: [{ at: Z, label: "Z" }, ...pts.map((p, i) => ({ at: p, label: names[i] }))], polygons: [{ points: pts }], place: imgs.map((q, i) => gp(pr(names[i]), q, undefined, pointMirrorMistakes(pts![i], Z, xMax, yMax, 1 + i))), connect: "closed" as const },
        text(...pts.flatMap((p, i) => coordGaps(pr(names[i]), p, imgs[i], 1 + i))),
      ], hint, expl), hintRetry: `Von ${names[0]}(${pts[0].join("|")}) bis Z(${Z.join("|")}) gehst du ${moves(Z[0] - pts[0][0], Z[1] - pts[0][1])}. Von Z aus noch einmal so weit.`, worked }],
    };
  }
  throw new Error("punktspiegelung-koordinaten");
}

// punktsym-ergaenzen --------------------------------------------------------------

const rot180Cell = (c: Pt) => (cl: Cell): Cell => [2 * c[0] - cl[0] - 1, 2 * c[1] - cl[1] - 1];

function punktsymErgaenzen(level: Level, rng: Rng): Draft {
  const cols = 12, rows = 8;
  const kWanted = rng() < 0.2 ? 1 : randInt(rng, 2, 3); // Zahl fehlender Kästchen vorab festlegen (sonst gewinnt meist 1)
  const inG = ([x, y]: Cell) => x >= 0 && y >= 0 && x < cols && y < rows;
  for (let attempt = 0; attempt < 4000; attempt++) {
    if (level < 3) {
      const Z: Pt = [randInt(rng, 4, 8), randInt(rng, 3, 5)];
      const n = level === 1 ? randInt(rng, 3, 4) : randInt(rng, 5, 8);
      const blob = shiftCells2(randomBlob(rng, n, 4, 4), Z[0] - randInt(rng, 2, 4), Z[1] - randInt(rng, 2, 4));
      if (!blob.every(inG)) continue;
      const g = cellSet(blob);
      const exact = uniqCells(blob.map(rot180Cell(Z))).filter((c) => !g.has(cellKey(c)));
      const maxN = level === 1 ? 4 : 8;
      if (exact.length < 2 || exact.length > maxN || !exact.every(inG)) continue;
      const grid = shadeTask(cols, rows, blob, exact, { points: [{ at: Z, label: "Z", center: true }] });
      const worked: WorkedLine[] = [
        { title: "Gegenstücke", text: "Jedes gefärbte Kästchen braucht ein Gegenstück: Gehe durch Z hindurch und genauso weit weiter." },
        { title: "Fehlende Kästchen", text: `Die gefärbten Kästchen, die noch kein Gegenstück haben, werden gespiegelt: Es fehlen ${exact.length} Kästchen.` },
        { title: "Skizze", text: "So sieht die fertige Figur aus.", show: [{ t: "grid", cols, rows, filled: uniqCells([...blob, ...exact]), points: [{ at: Z, label: "Z", center: true }] }] },
      ];
      const shadeStep: Step = { ...step("Färbe möglichst wenige Kästchen, sodass die Figur punktsymmetrisch zum Zentrum Z wird.", [grid],
        `Gehe vom ersten gefärbten Kästchen durch Z(${Z.join("|")}): Welches Gegenstück fehlt?`, `Es fehlen ${exact.length} Kästchen: die Bilder der gefärbten Kästchen bei einer halben Drehung um Z.`), hintRetry: `Nimm ein gefärbtes Kästchen am Rand der Figur. Sein Gegenstück liegt gegenüber von Z(${Z.join("|")}), gleich weit entfernt.`, worked };
      if (level === 1) return { steps: [shadeStep] };
      const right = "Jedes Kästchen hat bei einer halben Drehung um Z ein gefärbtes Gegenstück.";
      const wrong = ["Die Figur hat genauso viele gefärbte Kästchen wie vorher.", "Alle Kästchen einer Seite sind gefärbt."];
      const opts = shuffle(rng, [right, ...wrong]);
      const checkStep: Step = { ...step("Woran erkennst du, dass die Figur fertig ist?", [
        text({ ...sel(opts, opts.indexOf(right)), mistakes: wrong.map((option) => ({ option: opts.indexOf(option), message: option === wrong[0] ? "Nicht die Anzahl, sondern die Lage der Kästchen entscheidet." : "Auf beiden Seiten müssen sich die Kästchen bei der halben Drehung entsprechen.", why: option === wrong[0] ? "Bei der halben Drehung zählt die Lage der Kästchen, nicht ihre Anzahl." : "Jedes Kästchen braucht bei der halben Drehung um Z ein Gegenstück.", tag: "Kriterium geprüft", next: "Prüfe zwei Kästchen, die aufeinander fallen.", row: 1 })) }),
      ], "Prüfe 2 Kästchen, die bei einer halben Drehung aufeinander fallen: Sind beide gefärbt?", "Genau dann, wenn jedes gefärbte Kästchen bei einer halben Drehung um Z auf ein gefärbtes Kästchen fällt."), worked: [
        { title: "Kriterium", text: "Punktsymmetrisch heißt: Bei einer halben Drehung um Z fällt jedes Kästchen auf ein gefärbtes Kästchen." },
        { title: "Prüfen", text: "Gehe jedes gefärbte Kästchen durch und suche sein Gegenstück auf der anderen Seite von Z." },
        { title: "Probe", text: "Drehe in Gedanken die ganze Figur um 180° um Z: Die gefärbte Figur fällt auf sich selbst." },
      ] };
      return { steps: [shadeStep, checkStep] };
    }
    // schwer: Zentrum selbst finden
    const full = pointBlob(rng, randInt(rng, 5, 7), rng() < 0.4);
    const b = cellsBox(full);
    if (b.x1 > cols - 2 || b.y1 > rows - 2) continue;
    const placed = shiftCells2(full, randInt(rng, 1, cols - b.x1 - 1), randInt(rng, 1, rows - b.y1 - 1));
    const k = kWanted;
    const removed = sample(rng, placed, k);
    const given = placed.filter((c) => !removed.some((r) => cellKey(r) === cellKey(c)));
    if (!connected(given) || isPointSym({ cells: given })) continue;
    const g = cellSet(given);
    let best: { c: Pt; add: Cell[] }[] = [];
    // Minimum über ALLE möglichen Zentren (auch am Rand und außerhalb): nur so gilt „jedes andere Zentrum braucht mehr“
    for (let x2 = -2 * cols; x2 <= 4 * cols; x2++) for (let y2 = -2 * rows; y2 <= 4 * rows; y2++) {
      const c: Pt = [x2 / 2, y2 / 2];
      const add = uniqCells(given.map(rot180Cell(c))).filter((cl) => !g.has(cellKey(cl)));
      if (!best.length || add.length < best[0].add.length) best = [{ c, add }];
      else if (add.length === best[0].add.length) best.push({ c, add });
    }
    if (best.length !== 1 || best[0].add.length !== k || !best[0].add.every(inG)) continue; // eindeutig und im Gitter
    const exact = best[0].add;
    const grid = shadeTask(cols, rows, given, exact, {});
    const centerWord = Number.isInteger(best[0].c[0]) && Number.isInteger(best[0].c[1]) ? "auf einem Gitterpunkt" : Number.isInteger(best[0].c[0] - 0.5) && Number.isInteger(best[0].c[1] - 0.5) ? "in der Mitte eines Kästchens" : "in der Mitte einer Kästchenkante";
    const expl = `Das beste Zentrum liegt ${centerWord} genau in der Mitte der fertigen Figur. Dort ${exact.length > 1 ? "fehlen" : "fehlt"} nur ${exact.length} Kästchen; jedes andere Zentrum braucht mehr.`;
    const shadeStep: Step = { ...step("Die Figur soll punktsymmetrisch werden. Das Zentrum wählst du selbst. Wie viele Kästchen musst du mindestens färben? Färbe sie.", [
      text("Mindestens ", num(exact.length), " Kästchen"), grid,
    ], `Wähle ein mögliches Zentrum im ${cols} × ${rows}-Kästchenpapier. Wie viele gefärbte Kästchen haben dann kein gefärbtes Gegenstück?`, expl), hintRetry: "Lege Z in die Mitte der fertigen Figur und drehe jedes gefärbte Kästchen um 180°. Zähle die fehlenden Gegenstücke.", worked: [
      { title: "Zentrum", text: `Gesucht ist ein Punkt, um den sich die Figur fast halb drehen lässt: Das beste Zentrum liegt ${centerWord} in der Mitte der fertigen Figur.` },
      { title: "Fehlende Kästchen", text: `Für dieses Zentrum haben ${exact.length} gefärbte Kästchen noch kein Gegenstück; sie müssen gespiegelt werden.` },
      { title: "Skizze", text: "So sieht die fertige Figur aus.", show: [{ t: "grid", cols, rows, filled: uniqCells([...given, ...exact]) }] },
    ] };
    const right = "Ein anderes Zentrum braucht mindestens so viele oder mehr Kästchen.";
    const wrong = ["Jedes Zentrum braucht gleich viele Kästchen.", "Das Zentrum darf nicht in der Mitte liegen."];
    const opts = shuffle(rng, [right, ...wrong]);
    const checkStep: Step = { ...step("Woran erkennst du, dass du möglichst wenige Kästchen gefärbt hast?", [
      text({ ...sel(opts, opts.indexOf(right)), mistakes: wrong.map((option) => ({ option: opts.indexOf(option), message: option === wrong[0] ? "Die Lage des Zentrums entscheidet, wie viele Kästchen fehlen." : "Das Zentrum liegt genau in der Mitte der fertigen Figur.", why: option === wrong[0] ? "Je nach Zentrum fehlen unterschiedlich viele Kästchen." : "Das gefundene Zentrum liegt in der Mitte der fertigen Figur.", tag: "Zentrum geprüft", next: "Probiere ein anderes Zentrum und vergleiche die fehlenden Kästchen.", row: 1 })) }),
    ], "Probiere im Kästchenpapier ein anderes von 2 Zentren aus: Wie viele Kästchen fehlen dort?", "Das gefundene Zentrum liegt in der Mitte der fertigen Figur; jedes andere Zentrum braucht mindestens genauso viele Kästchen."), worked: [
      { title: "Kriterium", text: "Ein Zentrum ist besser, wenn mit ihm weniger Kästchen fehlen." },
      { title: "Prüfen", text: "Probiere ein anderes Zentrum und vergleiche die Zahl der fehlenden Kästchen." },
      { title: "Probe", text: "Das gewählte Zentrum liegt in der Mitte der fertigen Figur; dort fehlen so wenige Kästchen wie bei keinem anderen Zentrum." },
    ] };
    return { steps: [shadeStep, checkStep] };
  }
  throw new Error("punktsym-ergaenzen");
}

// punktsym-aussagen --------------------------------------------------------------

/** Prüffrage zur ersten Aussage, ohne die Lösung zu nennen */
function claimCheckPunkt(c: Claim, xy: string): string {
  const t = c.text;
  if (/genau ein Symmetriezentrum/.test(t)) return t.includes("Gerade")
    ? "Gibt es auf der Geraden noch einen Punkt? Fällt sie auch darum auf sich?"
    : "Gibt es außer dem Mittelpunkt noch einen Punkt? Fällt die Strecke auch darum auf sich?";
  if (/^Der Punkt/.test(t)) return `Drehe ${xy} um ${t.match(/^Der Punkt (\w+)/)?.[1] ?? "diesen Punkt"}: Fällt sie dabei auf sich?`;
  if (/Strahl/.test(t)) return "Drehe den Strahl um seinen Anfangspunkt: Zeigt er danach in dieselbe Richtung?";
  if (/Gerade/.test(t)) return "Drehe die Gerade um einen ihrer Punkte: Bleibt sie dabei auf sich?";
  if (/Symmetriezentrum der Strecke/.test(t)) return `Ist der Mittelpunkt von ${xy} von beiden Enden gleich weit entfernt?`;
  return `Drehe die Strecke ${xy} um ihren Mittelpunkt: Fällt sie danach auf sich?`;
}

function punktsymAussagen(level: Level, rng: Rng): Draft {
  const [X, Y] = pick(rng, SEG_NAMES);
  const pools: Record<number, Claim[]> = {
    1: [
      { text: `Die Strecke ${X}${Y} ist punktsymmetrisch.`, ok: true, why: "", whyOk: `Nach einer halben Drehung um den Mittelpunkt liegt die Strecke ${X}${Y} wieder auf sich, ${X} und ${Y} tauschen die Plätze.` },
      { text: `Das Symmetriezentrum der Strecke ${X}${Y} ist ihr Mittelpunkt.`, ok: true, why: "", whyOk: `Nur beim Mittelpunkt sind ${X} und ${Y} gleich weit entfernt, sodass sie bei der halben Drehung die Plätze tauschen.` },
      { text: `Der Punkt ${X} ist das Symmetriezentrum der Strecke ${X}${Y}.`, ok: false, why: `Das Zentrum der Strecke ${X}${Y} ist ihr Mittelpunkt, nicht ein Endpunkt.` },
      { text: "Ein Strahl ist punktsymmetrisch.", ok: false, why: "Ein Strahl hat nur auf einer Seite einen Anfangspunkt. Nach einer halben Drehung zeigt er in die andere Richtung." },
      { text: "Eine Gerade ist punktsymmetrisch.", ok: true, why: "", whyOk: "Dreht man eine Gerade um einen ihrer Punkte um 180°, liegt sie wieder auf sich." },
      { text: "Eine Gerade hat genau ein Symmetriezentrum.", ok: false, why: "Jeder Punkt der Geraden ist ein Symmetriezentrum." },
      { text: `Die Strecke ${X}${Y} hat genau ein Symmetriezentrum.`, ok: true, why: "", whyOk: `Nur der Mittelpunkt kommt in Frage: Jeder andere Punkt bildet ${X} nicht auf ${Y} ab.` },
      { text: "Der Anfangspunkt eines Strahls ist sein Symmetriezentrum.", ok: false, why: "Ein Strahl ist gar nicht punktsymmetrisch." },
    ],
    2: [
      { text: "Jede Figur lässt sich durch eine Punktspiegelung zu einer punktsymmetrischen Figur ergänzen.", ok: true, why: "", whyOk: "Figur und Bildfigur zusammen kommen bei einer halben Drehung um Z mit sich zur Deckung." },
      { text: "Figur und Bildfigur zusammen sind punktsymmetrisch zum Zentrum Z.", ok: true, why: "", whyOk: "Bei einer halben Drehung um Z vertauschen Figur und Bildfigur nur ihre Plätze." },
      { text: "Bei der Punktspiegelung liegen P, Z und P′ auf einer Geraden.", ok: true, why: "", whyOk: "Du gehst von P bis Z und von Z aus geradeaus genauso weit weiter." },
      { text: "Z ist der Mittelpunkt der Strecke PP′.", ok: true, why: "", whyOk: "P und P′ sind gleich weit von Z entfernt und liegen auf verschiedenen Seiten." },
      { text: "P′ ist doppelt so weit von Z entfernt wie P.", ok: false, why: "P und P′ sind gleich weit von Z entfernt." },
      { text: "Eine Strecke und ihre Bildstrecke sind parallel oder liegen auf einer Geraden.", ok: true, why: "", whyOk: "Eine halbe Drehung dreht jede Strecke um 180°: Sie zeigt danach in die entgegengesetzte Richtung." },
      { text: "Eine Strecke und ihre Bildstrecke stehen senkrecht aufeinander.", ok: false, why: "Bei der Punktspiegelung ist die Bildstrecke parallel zur Strecke." },
      { text: "Das Zentrum Z bleibt bei der Punktspiegelung liegen.", ok: true, why: "", whyOk: "Z ist null Kästchen von sich selbst entfernt, es ist sein eigener Bildpunkt." },
      { text: "Die Bildfigur ist größer als die Figur.", ok: false, why: "Figur und Bildfigur sind gleich groß." },
      { text: "Die Punktspiegelung ändert den Umlaufsinn: Ist ABC gegen den Uhrzeigersinn beschriftet, so ist A′B′C′ im Uhrzeigersinn beschriftet.", ok: false, why: "Die Punktspiegelung ist eine halbe Drehung, der Umlaufsinn bleibt gleich." },
    ],
    3: [
      { text: "Hat eine Figur zwei zueinander senkrechte Symmetrieachsen, so ist sie punktsymmetrisch.", ok: true, why: "", whyOk: "Zwei Spiegelungen an senkrechten Achsen ergeben zusammen eine halbe Drehung um ihren Schnittpunkt." },
      { text: "Ein gleichseitiges Dreieck hat drei Symmetrieachsen, also ist es auch punktsymmetrisch.", ok: false, why: "Das gleichseitige Dreieck steht nach einer halben Drehung auf der Spitze. Seine Achsen stehen nicht senkrecht aufeinander." },
      { text: "Jede punktsymmetrische Figur ist auch achsensymmetrisch.", ok: false, why: "Gegenbeispiel: Ein Parallelogramm, das weder Rechteck noch Raute ist, ist punktsymmetrisch, hat aber keine Achse." },
      { text: "Jedes Parallelogramm ist punktsymmetrisch.", ok: true, why: "", whyOk: "Der Schnittpunkt der Diagonalen ist das Symmetriezentrum." },
      { text: "Jedes Rechteck ist punktsymmetrisch.", ok: true, why: "", whyOk: "Der Schnittpunkt der Diagonalen ist das Symmetriezentrum." },
      { text: "Ein regelmäßiges Fünfeck ist punktsymmetrisch.", ok: false, why: "Beim regelmäßigen Fünfeck liegt nach einer halben Drehung einer Ecke eine Seite gegenüber." },
      { text: "Ein regelmäßiges Sechseck ist punktsymmetrisch.", ok: true, why: "", whyOk: "Gegenüberliegende Ecken liegen gleich weit vom Mittelpunkt auf verschiedenen Seiten." },
      { text: "Jedes Drachenviereck ist punktsymmetrisch.", ok: false, why: "Ein Drachenviereck, das keine Raute ist, sieht nach einer halben Drehung anders aus." },
      { text: "Jedes gleichschenklige Trapez ist punktsymmetrisch.", ok: false, why: "Nach einer halben Drehung liegt die lange Seite oben: Das Trapez passt nicht auf sich selbst." },
      { text: "Der Schnittpunkt der beiden Symmetrieachsen eines Rechtecks ist sein Symmetriezentrum.", ok: true, why: "", whyOk: "Er liegt in der Mitte des Rechtecks, genau dort, wo sich die Diagonalen schneiden." },
    ],
  };
  const claims = pickClaims(rng, pools[level], level === 1 ? 3 : 4);
  return {
    steps: [{ ...rfStep("Richtig oder falsch?", [claimsTable(claims)],
      level === 1 ? `Zu Aussage 1: ${claimCheckPunkt(claims[0], `${X}${Y}`)}` : level === 2 ? "Prüfe Aussage 1: Zeichne P, Z und P′ mit Z als Mitte der Strecke." : "Zeichne die Figur aus Aussage 1 und drehe sie in Gedanken um 180°. Fällt sie dabei auf sich?",
      claims), hintRetry: level === 1
        ? "Drehe die Figur aus Aussage 1 in Gedanken um 180°: Bleibt sie dabei auf sich?"
        : level === 2
          ? "Zeichne zu Aussage 1 Figur, Bildfigur und Z und prüfe daran die Aussage."
          : "Suche zu Aussage 1 ein Beispiel oder Gegenbeispiel, das genau diese Figur betrifft." }],
  };
}

// ===========================================================================
// 5.3 Drehsymmetrie

/** drehsymmetrische Figuren aus n gleichen Teilen */
function rotFigure(rng: Rng, n: number, kind = pick(rng, ["windrad", "fluegel", "stern", "blume", "vieleck"])): Shape {
  const r = pick(rng, [2.6, 3, 3.4]);
  const w = pick(rng, [0.35, 0.45, 0.55]);
  const phase = randInt(rng, 0, 11) * 15;
  const turn = (s: Shape) => normShape(mapShape(s, rotateAt([0, 0], phase)));
  switch (kind) {
    case "windrad": return turn(rotated({ polys: [P([[0, 0], [r, 0], [r, -r * w]], true)] }, n));
    case "fluegel": return turn(rotated({ polys: [P([[0, 0], [r, -0.3], [r - 0.6, -r * w - 0.3]], true)] }, n));
    case "stern": return turn({ polys: [P(starPoly(n, r, n === 3 ? r * 0.3 : n <= 4 ? r * w * 0.9 : r * w), true)] });
    case "blume": return turn(rotated({ polys: [P([[0, 0], [r / 2, -r * w * 0.5], [r, 0], [r / 2, r * w * 0.5]], true)] }, n));
    default: return turn({ polys: [P(regularPoly(Math.max(3, n), r), true)] });
  }
}

function drehsymErkennen(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 100; attempt++) {
    const nYes = randInt(rng, 1, 3);
    const named: Named[] = [];
    for (let i = 0; i < 4; i++) {
      let s: Shape;
      if (i < nYes) {
        if (level === 2 && rng() < 0.3) s = quadShape(rng, pick(rng, ["Parallelogramm", "Rechteck"])).shape;
        else s = rotFigure(rng, randInt(rng, 3, 6), pick(rng, ["windrad", "fluegel", "stern", "blume", ...(level === 1 ? ["vieleck"] : [])]));
      } else if (level === 1) {
        s = rng() < 0.5 ? simpleForm(rng, pick(rng, ["Dreieck schief", "Blitz", "Fahne", "Trapez schief", "Winkel"])).shape
          : normShape({ polys: [P(randomPolygon(rng, 5, 0, 0, 6, 6, () => true, 8) ?? [[0, 0], [5, 1], [4, 5], [1, 4]], true)] });
      } else if (level === 2) {
        s = rng() < 0.7 ? simpleForm(rng, pick(rng, ["Haus", "Pfeil", "Dreieck", "Drachen", "Trapez"])).shape : letterShape(pick(rng, ["A", "T", "U", "M", "V", "Y", "W"]));
      } else {
        // fast drehsymmetrisch: ein Teil weicht ab
        const n = randInt(rng, 3, 6);
        const kind = pick(rng, ["windrad", "fluegel", "blume"]);
        const base = kind === "windrad" ? [[0, 0], [3, 0], [3, -1.26]] : kind === "fluegel" ? [[0, 0], [3, -0.3], [2.4, -1.6]] : [[0, 0], [1.6, -0.7], [3, 0], [1.6, 0.7]];
        const odd = base.map(([x, y]) => [x * (rng() < 0.5 ? 0.65 : 1.35), y] as Pt);
        const oddK = randInt(rng, 0, n - 1);
        const phase = randInt(rng, 0, 11) * 15;
        const polys = Array.from({ length: n }, (_, k) => P(((k === oddK ? odd : base) as Pt[]).map(rotateAt([0, 0], (360 * k) / n + phase)), true));
        s = normShape({ polys });
      }
      named.push({ shape: s, name: String(i) });
    }
    if (named.some((nd, i) => isRotSym(nd.shape) !== i < nYes)) continue;
    const shuffled = shuffle(rng, named);
    const labels = ABC.slice(0, 4);
    const { width, height, items } = layout(shuffled.map((n, i) => ({ shape: n.shape, label: labels[i] })), 4, 2);
    const yes = labels.filter((_, i) => isRotSym(shuffled[i].shape));
    const no = labels.filter((_, i) => !isRotSym(shuffled[i].shape));
    const smallest = (s: Shape) => rotationAngles(s)[0];
    const noReason = (i: number) => level === 3 ? "Ein Teil weicht von den anderen ab: Bei keiner Teildrehung kommen alle Teile aufeinander." : level === 2 ? "Bei keiner Drehung unter 360° kommt die Figur mit sich zur Deckung." + (isAxisSym(shuffled[i].shape) ? " Sie ist höchstens achsensymmetrisch." : "") : "Bei keiner Drehung unter 360° sieht sie wieder gleich aus.";
    const worked: WorkedLine[] = [
      { title: "Drehen", text: level === 3 ? "Drehe in Gedanken um die Mitte und prüfe, ob alle Teile gleich groß und gleich gedreht sind." : "Drehe jede Figur in Gedanken um ihre Mitte: Sieht sie vor einer ganzen Umdrehung wieder gleich aus?" },
      ...shuffled.map((n, i) => ({ title: `Figur ${labels[i]}`, text: isRotSym(n.shape) ? `${labels[i]} ist drehsymmetrisch: Der kleinste Drehwinkel beträgt ${smallest(n.shape)}°.` : `${labels[i]} ist nicht drehsymmetrisch: ${noReason(i)}` })),
      { title: "Ergebnis", text: `Drehsymmetrisch: ${yes.map((l) => `${l} (${smallest(shuffled[labels.indexOf(l)].shape)}°)`).join(", ")}.` },
    ];
    return {
      steps: [{ ...step("Welche Figuren sind drehsymmetrisch? Wähle alle aus.", [fig(width, height, items, false), withCards(inOrder(labels, yes), (_l, i, correct) => correct
        ? (level === 3 ? "Es fehlt noch eine drehsymmetrische Figur. Vergleiche bei jeder Figur alle Teile: Sind sie gleich groß und gleich gedreht?" : "Es fehlt noch eine drehsymmetrische Figur. Dreh jede Figur, die du nicht angekreuzt hast, in Gedanken um ihre Mitte.")
        : level === 3 ? "Ein Teil weicht von den anderen ab: Bei keiner Teildrehung kommen alle Teile aufeinander."
          : level === 2 ? "Diese Figur kommt bei keiner Drehung unter 360° mit sich zur Deckung." + (isAxisSym(shuffled[i].shape) ? " Achsensymmetrisch reicht nicht." : "")
            : "Dreh die Figur in Gedanken um ihre Mitte: Vor einer ganzen Umdrehung sieht sie nicht wieder gleich aus.",
        (_l, i, correct) => correct
          ? { why: "Bei einer Drehung unter 360° fällt die Figur wieder auf sich.", tag: "drehsymmetrisch", next: "Prüfe die übrigen Figuren auf eine Teildrehung.", row: i + 1 }
          : { why: noReason(i), tag: "keine Drehung", next: "Drehe die Figur in Gedanken um ihre Mitte.", row: i + 1 })],
        level === 3 ? `Vergleiche bei Figur ${labels[0]} alle Teile: Kommen sie bei einer Drehung unter 360° zur Deckung?` : level === 2 ? `Drehe Figur ${labels[0]} um weniger als 360° um ihre Mitte: Liegt sie dann wieder auf sich?` : "Drehe die Figuren der Reihe nach um ihre Mitte. Bei welchen sieht sie vor 360° wieder gleich aus?",
        `Drehsymmetrisch: ${yes.map((l) => `${l} (${smallest(shuffled[labels.indexOf(l)].shape)}°)`).join(", ")}. ` + (level === 3 ? `Bei ${list(no)} weicht ein Teil ab.` : level === 2 ? `${list(no)} ${no.length > 1 ? "sind" : "ist"} höchstens achsensymmetrisch.` : `${list(no)} nicht.`)), hintRetry: level === 3
          ? `Vergleiche bei Figur ${labels[0]} ein Teil mit seinem Nachbarn. Sind beide gleich groß und gleich gedreht?`
          : `Zähle bei Figur ${labels[0]} die gleichen Teile um die Mitte. Sind alle gleich groß?`, worked }],
    };
  }
  throw new Error("drehsym-erkennen");
}

function drehwinkel(level: Level, rng: Rng): Draft {
  const n = level === 1 ? pick(rng, [2, 3, 4]) : pick(rng, [5, 6, 8, 12, level === 3 ? 3 : 5, level === 3 ? 4 : 6]);
  const kinds = n === 2 ? ["windrad", "fluegel", "blume"] : n === 12 ? ["stern", "blume", "fluegel"] : ["windrad", "fluegel", "stern", "blume"];
  const shape = rotFigure(rng, n, pick(rng, kinds));
  const b = shapeBox(shape);
  const figC = fig(b.x1 + 2, b.y1 + 2, shapeItems(shiftShape2(shape, 1, 1)), false);
  const a = 360 / n;
  const mis = [
    mistakeD(360, "Nach einer ganzen Drehung sieht jede Figur gleich aus. Gesucht ist der kleinste Winkel unter 360°.", { why: "Eine volle Drehung ist immer möglich, zählt aber nicht.", rule: "Der kleinste Drehwinkel liegt zwischen 0° und 360°.", next: "Teile 360° durch die Anzahl der gleichen Teile.", tag: "volle Drehung", row: 1 }),
    ...(Number.isInteger(360 / (2 * n)) ? [mistakeD(360 / (2 * n), "Hast du doppelt so viele Teile gezählt?", { why: "Es wurde mit der doppelten Anzahl der Teile gerechnet.", tag: "doppelt gezählt", next: "Zähle die gleichen Teile noch einmal.", row: 1 })] : []),
    mistakeD(n, "Das ist die Anzahl der Teile. Teile 360° durch diese Anzahl.", { why: "Das ist die Anzahl der Teile, nicht der Winkel.", tag: "Teile-Anzahl", next: "Rechne 360° geteilt durch die Anzahl der Teile.", row: 1 }),
  ];
  const workedBasic: WorkedLine[] = [
    { title: "Teile zählen", text: `Die Figur besteht aus ${n} gleichen Teilen.` },
    { title: "Rechnen", text: `Eine volle Drehung von 360° wird gleichmäßig auf die ${n} Teile verteilt: 360° : ${n} = ${a}°.`, calc: [`360° : ${n} = ${a}°`] },
    { title: "Probe", text: `Probe: ${n} · ${a}° = 360°; nach ${n} Teildrehungen ist die Figur wieder in der Ausgangslage.`, calc: [`${n} · ${a}° = 360°`] },
  ];
  if (level === 1) {
    return {
      steps: [{ ...step("Die Figur besteht aus gleichen Teilen. Bestimme den kleinsten Drehwinkel.", [figC,
        text("Anzahl der gleichen Teile: ", num(n)), text("Kleinster Drehwinkel: ", num(a, { unit: "°", mistakes: mis }))],
      `Zähle die gleichen Teile der Figur. Wie oft passt ein Teil in die volle Drehung von 360°?`, `${n} gleiche Teile: 360° : ${n} = ${a}°.`), worked: workedBasic }],
    };
  }
  if (level === 2) {
    return {
      steps: [{ ...step("Um welchen Winkel musst du die Figur mindestens drehen, damit sie wieder mit sich zur Deckung kommt?", [figC,
        text("Kleinster Drehwinkel: ", num(a, { unit: "°", mistakes: mis }))],
      "Zähle die gleichen Teile der Figur: Wie oft passt ein Teil in 360°?", `${n} gleiche Teile: 360° : ${n} = ${a}°.`), hintRetry: `Die Figur hat ${n} gleiche Teile. Rechne 360° : ${n}.`, worked: workedBasic }],
    };
  }
  const correct = Array.from({ length: n - 1 }, (_, k) => (k + 1) * a);
  const wrongPool = [30, 45, 60, 72, 90, 120, 135, 144, 150, 180, 210, 216, 225, 240, 270, 288, 300, 315].filter((v) => !correct.includes(v));
  const shownCorrect = sample(rng, correct, Math.min(correct.length, randInt(rng, 2, 4)));
  const shownWrong = sample(rng, wrongPool, 6 - shownCorrect.length);
  const options = [...shownCorrect, ...shownWrong].sort((x, y) => x - y);
  const worked3: WorkedLine[] = [
    { title: "Kleinster Drehwinkel", text: `Die Figur besteht aus ${n} gleichen Teilen: 360° : ${n} = ${a}°.`, calc: [`360° : ${n} = ${a}°`] },
    { title: "Vielfache prüfen", text: `Passt die Figur nach ${a}°, dann auch nach jedem Vielfachen: ${list(correct.map((v) => v + "°"))}.`, calc: correct.map((v) => `${v}° = ${v / a} · ${a}°`) },
    { title: "Angebotene Winkel", text: `Von den angebotenen Winkeln passen ${list([...shownCorrect].sort((x, y) => x - y).map((v) => v + "°"))}; die übrigen sind keine Vielfachen von ${a}°.` },
  ];
  return {
    steps: [{ ...step("Bei welchen Drehwinkeln zwischen 0° und 360° kommt die Figur mit sich zur Deckung? Wähle alle aus.", [figC,
      withCards({ t: "choice", options: options.map((v) => v + "°"), answer: shownCorrect.map((v) => options.indexOf(v)), multiple: true }, (_o, _i, correct) => correct
        ? "Es fehlt noch ein Drehwinkel. Überlege, welche Winkel du erreichst, wenn du den kleinsten Drehwinkel mehrmals hintereinander drehst."
        : "Nach dieser Drehung liegen die gleichen Teile nicht wieder genau aufeinander.",
        (_o, _i, correct) => correct
          ? { why: `Dieser Winkel ist ein Vielfaches des kleinsten Drehwinkels ${a}°.`, tag: "Vielfaches", next: "Prüfe noch die übrigen angebotenen Winkel.", row: 1 }
          : { why: `Dieser Winkel ist kein Vielfaches des kleinsten Drehwinkels ${a}°.`, tag: "kein Vielfaches", next: "Prüfe, ob der Winkel ein Vielfaches des kleinsten Drehwinkels ist.", row: 2 })],
    "Bestimme zuerst den kleinsten Drehwinkel. Alle Vielfachen davon unter 360° passen auch.",
    `Kleinster Drehwinkel 360° : ${n} = ${a}°. Von den angebotenen Winkeln passen ${list([...shownCorrect].sort((x, y) => x - y).map((v) => v + "°"))}; jedes Vielfache von ${a}° passt.`), hintRetry: `Die Figur hat ${n} gleiche Teile. Rechne 360° : ${n}.`, worked: worked3 }],
  };
}

// drehung-gitter --------------------------------------------------------------

function drehungGitter(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 300; attempt++) {
    if (level < 3) {
      const cols = 12, rows = 12;
      const Z: Pt = [randInt(rng, 4, 8), randInt(rng, 4, 8)];
      const half = level === 1 && rng() < 0.5;
      const rot = (p: Pt): Pt => (half ? [2 * Z[0] - p[0], 2 * Z[1] - p[1]] : [Z[0] + (p[1] - Z[1]), Z[1] - (p[0] - Z[0])]);
      const ok = (p: Pt) => { const q = rot(p); return q[0] >= 1 && q[1] >= 1 && q[0] <= cols - 1 && q[1] <= rows - 1 && dist(p, Z) >= 2; };
      // typische falsche Lagen: falsche Drehrichtung, falscher Winkel, nicht gedreht (y nach unten)
      const ccw = (p: Pt): Pt => [Z[0] + (p[1] - Z[1]), Z[1] - (p[0] - Z[0])];
      const cw = (p: Pt): Pt => [Z[0] - (p[1] - Z[1]), Z[1] + (p[0] - Z[0])];
      const turnMistakes = (p: Pt, q: Pt, row: number): GpMistake[] => (half
        ? [{ at: ccw(p), message: "Das wäre eine Vierteldrehung. Bei 180° gehst du von Z aus genau in die Gegenrichtung.", why: "Bei 180° liegt der Bildpunkt Z gegenüber, nicht daneben.", tag: "viertel statt halb", next: "Gehe von Z aus genau in die Gegenrichtung.", row }, { at: cw(p), message: "Das wäre eine Vierteldrehung. Bei 180° gehst du von Z aus genau in die Gegenrichtung.", why: "Bei 180° liegt der Bildpunkt Z gegenüber, nicht daneben.", tag: "viertel statt halb", next: "Gehe von Z aus genau in die Gegenrichtung.", row }, { at: p, message: "Das ist der Ausgangspunkt. Der Bildpunkt liegt auf der anderen Seite von Z.", why: "Der Bildpunkt entsteht durch die Drehung.", tag: "nicht gedreht", next: "Gehe von Z aus genau in die Gegenrichtung.", row }]
        : [{ at: cw(p), message: "Du hast im Uhrzeigersinn gedreht. Gesucht ist eine Drehung gegen den Uhrzeigersinn.", why: "Die Drehrichtung ist vertauscht.", tag: "falsche Drehrichtung", next: "Drehe gegen den Uhrzeigersinn: aus rechts wird oben.", row }, { at: [2 * Z[0] - p[0], 2 * Z[1] - p[1]] as Pt, message: "Das wäre eine halbe Drehung (180°). Gesucht ist eine Vierteldrehung.", why: "180° ist die halbe Drehung, gesucht ist die Vierteldrehung.", tag: "halbe statt viertel", next: "Drehe nur um einen rechten Winkel.", row }, { at: p, message: "Das ist der Ausgangspunkt. Der Bildpunkt entsteht durch die Drehung um Z.", why: "Der Bildpunkt entsteht durch die Drehung.", tag: "nicht gedreht", next: "Drehe den Weg Z→P um 90° gegen den Uhrzeigersinn.", row }]).filter((m) => !samePt(m.at, q)).filter((m) => inGrid(m.at, cols, rows));
      let pts: Pt[] | null;
      if (level === 1) { const p: Pt = [randInt(rng, 1, cols - 1), randInt(rng, 1, rows - 1)]; pts = ok(p) && dist(p, Z) >= 2 ? [p] : null; }
      else {
        pts = randomPolygon(rng, 3, 1, 1, cols - 1, rows - 1, (p) => ok(p), 3);
        if (pts && insideConvex(pts, Z)) pts = null;
      }
      if (!pts) continue;
      const names = ABC.slice(0, pts.length);
      const imgs = pts.map(rot);
      const baseGrid: Extract<Content, { t: "grid" }> = {
        t: "grid", cols, rows, points: [{ at: Z, label: "Z", center: true }, ...pts.map((p, i) => ({ at: p, label: names[i] }))],
        ...(pts.length > 1 ? { polygons: [{ points: pts }], connect: "closed" as const } : {}),
      };
      const grid: Content = { ...baseGrid, place: imgs.map((q, i) => gp(pr(names[i]), q, undefined, turnMistakes(pts![i], q, 1 + i))) };
      const showGrid: Content = { ...baseGrid, points: [...(baseGrid.points ?? []), ...imgs.map((q, i) => ({ at: q, label: pr(names[i]) }))], ...(pts.length > 1 ? { polygons: [{ points: pts }, { points: imgs }] } : {}) };
      const expl = pts.map((p, i) => {
        const d: Pt = [p[0] - Z[0], p[1] - Z[1]];
        const e: Pt = [imgs[i][0] - Z[0], imgs[i][1] - Z[1]];
        return `Z → ${names[i]}: ${moves(d[0], d[1])}, also Z → ${pr(names[i])}: ${moves(e[0], e[1])}`;
      }).join("; ") + ".";
      const worked: WorkedLine[] = [
        { title: "Drehung um Z", text: half ? "Bei 180° geht der Weg von Z zum Punkt in die genau entgegengesetzte Richtung." : "Drehe den Weg von Z zum Punkt um 90° gegen den Uhrzeigersinn: Aus „nach rechts“ wird „nach oben“, aus „nach oben“ wird „nach links“." },
        ...pts.map((p, i) => ({ title: `${names[i]} → ${pr(names[i])}`, text: `Z → ${names[i]}: ${moves(p[0] - Z[0], p[1] - Z[1])}; Z → ${pr(names[i])}: ${moves(imgs[i][0] - Z[0], imgs[i][1] - Z[1])} – also ${pr(names[i])}(${imgs[i].join("|")}).` })),
        { title: "Probe", text: "Die Abstände von Z zu jedem Punkt und zu seinem Bildpunkt sind gleich groß; die Drehwinkel sind alle gleich." },
        { title: "Skizze", text: "Figur, Zentrum Z und Bildfigur.", show: [showGrid] },
      ];
      const mainStep: Step = { ...step(level === 1 ? (half ? "Drehe den Punkt A um Z um 180°. Setze A′." : "Drehe den Punkt A um Z um 90° gegen den Uhrzeigersinn. Setze A′.") : "Drehe das Dreieck ABC um Z um 90° gegen den Uhrzeigersinn. Setze A′, B′ und C′.", [grid],
        half ? `Gehe von ${names[0]}(${pts[0].join("|")}) bis Z(${Z.join("|")}) und dann in die Gegenrichtung.` : `Drehe den Weg von Z(${Z.join("|")}) zu ${names[0]}(${pts[0].join("|")}) um 90° gegen den Uhrzeigersinn.`, expl), hintRetry: `Z(${Z.join("|")}) → ${names[0]}(${pts[0].join("|")}): ${moves(pts[0][0] - Z[0], pts[0][1] - Z[1])}. ${half ? "Bei 180° gehst du von Z aus genau in die Gegenrichtung." : "Drehe diesen Weg um 90° gegen den Uhrzeigersinn."}`, worked };
      if (level === 1) return { steps: [mainStep] };
      const right = "Die Drehung lässt den Abstand von Z unverändert.";
      const wrong = ["Die Drehung vergrößert den Abstand von Z.", "Der Abstand von Z ändert sich bei jeder Drehung."];
      const opts = shuffle(rng, [right, ...wrong]);
      const checkStep: Step = { ...step("Warum liegt A′ auf dem Kreis um Z durch A?", [
        text({ ...sel(opts, opts.indexOf(right)), mistakes: wrong.map((option) => ({ option: opts.indexOf(option), message: option === wrong[0] ? "Bei einer Drehung bleibt der Abstand zum Zentrum gleich." : "Der Abstand zum Zentrum bleibt bei jeder Drehung gleich groß.", why: "Eine Drehung verändert keine Abstände zum Zentrum.", tag: "Abstand geprüft", next: "Vergleiche die Abstände von A und A′ zu Z.", row: 1 })) }),
      ], `Vergleiche die 2 Abstände von ${names[0]} und ${pr(names[0])} zu Z: Sind sie gleich?`, "Jeder Punkt bleibt beim Drehen gleich weit vom Zentrum entfernt: A′ liegt auf dem Kreis um Z durch A."), worked: [
        { title: "Beobachtung", text: `Im Bild ist Z${names[0]} genauso lang wie Z${pr(names[0])}.` },
        { title: "Eigenschaft", text: "Eine Drehung lässt jeden Abstand zum Zentrum unverändert." },
        { title: "Probe", text: "Alle Punkte wandern auf Kreisen um Z; die Figur bleibt deckungsgleich." },
      ] };
      return { steps: [mainStep, checkStep] };
    }
    // schwer: 270° im Koordinatensystem
    const xMax = 12, yMax = 10;
    const Z: Pt = [randInt(rng, 4, 8), randInt(rng, 3, 7)];
    const rot = (p: Pt): Pt => [Z[0] + (p[1] - Z[1]), Z[1] - (p[0] - Z[0])]; // 270° gegen den Uhrzeigersinn (y nach oben)
    const rot90 = (p: Pt): Pt => [Z[0] - (p[1] - Z[1]), Z[1] + (p[0] - Z[0])];
    const tri = randomPolygon(rng, 3, 0, 0, xMax, yMax, (p) => { const q = rot(p); return q[0] >= 0 && q[1] >= 0 && q[0] <= xMax && q[1] <= yMax && !(p[0] === Z[0] && p[1] === Z[1]); }, 3);
    if (!tri) continue;
    const names = ["A", "B", "C"];
    const imgs = tri.map(rot);
    const wrong = tri.map(rot90);
    const msg = "Das wäre eine Drehung um 90° gegen den Uhrzeigersinn. 270° gegen den Uhrzeigersinn ist dasselbe wie 90° im Uhrzeigersinn.";
    const half180 = tri.map((p) => [2 * Z[0] - p[0], 2 * Z[1] - p[1]] as Pt);
    const msg180 = "Das wäre eine halbe Drehung (180°). Gesucht ist eine Dreivierteldrehung.";
    const card = (p: Pt, message: string, tag: string, next: string, row: number): GpMistake => ({ at: p, message, why: message, tag, next, row });
    const showCoord: Content = { t: "coord", xMax, yMax, points: [{ at: Z, label: "Z" }, ...tri.map((p, i) => ({ at: p, label: names[i] })), ...imgs.map((q, i) => ({ at: q, label: pr(names[i]) }))], polygons: [{ points: tri }] };
    const worked: WorkedLine[] = [
      { title: "270° = 90° im Uhrzeigersinn", text: "Eine Drehung um 270° gegen den Uhrzeigersinn entspricht einer Vierteldrehung im Uhrzeigersinn: Aus „nach rechts“ wird „nach unten“, aus „nach oben“ wird „nach rechts“." },
      ...tri.map((p, i) => ({ title: `${names[i]} → ${pr(names[i])}`, text: `Z → ${names[i]}: ${movesMath(p[0] - Z[0], p[1] - Z[1])}; Z → ${pr(names[i])}: ${movesMath(imgs[i][0] - Z[0], imgs[i][1] - Z[1])} – also ${pr(names[i])}(${imgs[i].join("|")}).` })),
      { title: "Probe", text: "Die Abstände von Z bleiben gleich; jede Ecke ist um denselben Winkel gedreht." },
      { title: "Skizze", text: "Figur, Zentrum Z und Bildfigur.", show: [showCoord] },
    ];
    return {
      steps: [{ ...step(`Drehe das Dreieck ABC um Z(${Z.join("|")}) um 270° gegen den Uhrzeigersinn. Setze die Bildpunkte und gib ihre Koordinaten an.`, [
        { t: "coord", xMax, yMax, points: [{ at: Z, label: "Z" }, ...tri.map((p, i) => ({ at: p, label: names[i] }))], polygons: [{ points: tri }], place: imgs.map((q, i) => gp(pr(names[i]), q, undefined, [card(wrong[i], msg, "90° statt 270°", "Drehe im Uhrzeigersinn um einen rechten Winkel.", 1 + i), card(half180[i], msg180, "180° statt 270°", "Drehe noch ein Viertel weiter.", 1 + i), card(tri[i], "Das ist der Ausgangspunkt. Der Bildpunkt entsteht durch die Drehung um Z.", "nicht gedreht", "Drehe den Weg Z→P im Uhrzeigersinn um 90°.", 1 + i)])), connect: "closed" },
        text(...imgs.flatMap((q, i): Inline[] => [`${pr(names[i])}(`, num(q[0], { mistakes: [mistakeD(wrong[i][0], msg, { why: "Die Drehrichtung ist vertauscht.", tag: "90° statt 270°", next: "Drehe im Uhrzeigersinn um einen rechten Winkel.", row: 1 + i }), mistakeD(half180[i][0], msg180, { why: "Es wurde nur die halbe Drehung ausgeführt.", tag: "180° statt 270°", next: "Drehe noch ein Viertel weiter.", row: 1 + i })] }), " | ", num(q[1], { mistakes: [mistakeD(wrong[i][1], msg, { why: "Die Drehrichtung ist vertauscht.", tag: "90° statt 270°", next: "Drehe im Uhrzeigersinn um einen rechten Winkel.", row: 1 + i }), mistakeD(half180[i][1], msg180, { why: "Es wurde nur die halbe Drehung ausgeführt.", tag: "180° statt 270°", next: "Drehe noch ein Viertel weiter.", row: 1 + i })] }), ")   "])),
      ], `Drehe den Weg von Z(${Z.join("|")}) zu A(${tri[0].join("|")}) im Uhrzeigersinn um 90°.`,
      tri.map((p, i) => `Z → ${names[i]}: ${movesMath(p[0] - Z[0], p[1] - Z[1])}, Z → ${pr(names[i])}: ${movesMath(imgs[i][0] - Z[0], imgs[i][1] - Z[1])}, also ${pr(names[i])}(${imgs[i].join("|")})`).join("; ") + "."), hintRetry: "Zeichne durch Z eine Senkrechte zu ZA. A′ liegt darauf im Uhrzeigersinn, gleich weit von Z entfernt.", worked }],
    };
  }
  throw new Error("drehung-gitter");
}

// abbildung-erkennen --------------------------------------------------------------

function abbildungErkennen(level: Level, rng: Rng): Draft {
  const cols = 16, rows = 10;
  // Art zuerst festlegen, damit alle Arten gleich oft vorkommen
  const kinds = level === 1 ? ["achse", "punkt"] : level === 2 ? ["achse", "punkt", "dreh"] : ["dreh"];
  const kind = pick(rng, kinds);
  for (let attempt = 0; attempt < 600; attempt++) {
    let map: (p: Pt) => Pt;
    let Z: Pt = [0, 0];
    let ang = 0;
    if (kind === "achse") {
      const ax: Axis = level === 2 && rng() < 0.3 ? { kind: "d", c: randInt(rng, -6, 2) } : rng() < 0.6 ? { kind: "v", x: randInt(rng, 5, 11) } : { kind: "h", y: randInt(rng, 4, 6) };
      map = (p) => mirror(p, ax);
    } else if (kind === "punkt") {
      Z = [randInt(rng, 11, 21) / 2, randInt(rng, 7, 13) / 2];
      map = (p) => [2 * Z[0] - p[0], 2 * Z[1] - p[1]];
    } else if (kind === "schub") {
      const v: Pt = [randInt(rng, -9, 9), randInt(rng, -5, 5)];
      if (Math.hypot(v[0], v[1]) < 5) continue;
      map = (p) => [p[0] + v[0], p[1] + v[1]];
    } else {
      const half = rng() < 0.3;
      Z = half ? [randInt(rng, 5, 10) + 0.5, randInt(rng, 3, 6) + 0.5] : [randInt(rng, 5, 11), randInt(rng, 3, 7)];
      ang = level === 3 ? pick(rng, [90, 270, 90, 270, 180]) : pick(rng, [90, 270]);
      map = (p) => { const r = rotateAt(Z, ang)(p); return [Math.round(r[0] * 2) / 2 + 0, Math.round(r[1] * 2) / 2 + 0]; };
    }
    const tri = randomPolygon(rng, 3, 1, 1, cols - 1, rows - 1, (p) => { const q = map(p); return q[0] >= 1 && q[1] >= 1 && q[0] <= cols - 1 && q[1] <= rows - 1 && Number.isInteger(q[0]) && Number.isInteger(q[1]); }, 3);
    if (!tri) continue;
    const img = tri.map(map);
    if (isAxisSym({ polys: [P(tri)] })) continue;
    // Figur und Bild sollen sich kaum überdecken
    const all = [...tri, ...img];
    if (new Set(all.map((p) => p.join(","))).size < 6) continue;
    const cx = (ps: Pt[]) => [ps.reduce((a, p) => a + p[0], 0) / 3, ps.reduce((a, p) => a + p[1], 0) / 3] as Pt;
    if (dist(cx(tri), cx(img)) < 3.5) continue;
    if (tri.some((p, i) => img.some((q, j) => segmentsTouch(p, tri[(i + 1) % 3], q, img[(j + 1) % 3])))) continue;
    const names = ["A", "B", "C"];
    const grid = (place?: GridPointGap[]): Content => ({
      t: "grid", cols, rows, polygons: [{ points: tri }, { points: img }],
      points: [...tri.map((p, i) => ({ at: p, label: names[i] })), ...img.map((p, i) => ({ at: p, label: pr(names[i]) }))],
      ...(place ? { place, snap: 0.5 as const } : {}),
    });
    if (level < 3) {
      const opts = level === 1 ? ["Achsenspiegelung", "Punktspiegelung"] : ["Achsenspiegelung", "Punktspiegelung", "Drehung um 90°"];
      const correct = kind === "achse" ? "Achsenspiegelung" : kind === "punkt" ? "Punktspiegelung" : kind === "schub" ? "Verschiebung" : "Drehung um 90°";
      const expl = kind === "achse" ? "Die Figur ist umgeklappt: A → B → C läuft andersherum als A′ → B′ → C′. Das ist eine Achsenspiegelung."
        : kind === "punkt" ? "Die Figur steht auf dem Kopf (halbe Drehung), der Umlaufsinn bleibt gleich: Punktspiegelung."
          : kind === "schub" ? "Alle Seiten zeigen in dieselbe Richtung wie vorher, jeder Punkt ist um denselben Weg gewandert: Verschiebung."
            : `Die Figur ist um eine Vierteldrehung gedreht (hier ${ang === 90 ? "gegen den" : "im"} Uhrzeigersinn), der Umlaufsinn bleibt gleich: Drehung um 90°.`;
      const worked: WorkedLine[] = [
        { title: "Umlaufsinn", text: "Prüfe, ob A → B → C genauso herum läuft wie A′ → B′ → C′." },
        { title: "Seitenrichtung", text: kind === "achse" ? "Die Figur ist umgeklappt: Eine Seite zeigt in die entgegengesetzte Richtung wie vorher." : kind === "punkt" ? "Jede Seite zeigt in die entgegengesetzte Richtung: Die Figur steht auf dem Kopf." : "Jede Seite ist um einen rechten Winkel gedreht." },
        { title: "Ergebnis", text: expl },
      ];
      return {
        steps: [{ ...step("Durch welche Abbildung ist A′B′C′ aus ABC entstanden?", [grid(), withCards(inOrder(opts, [correct], false), (o) => o === "Achsenspiegelung"
          ? "Vergleiche den Umlaufsinn: Läuft A → B → C genauso herum wie A′ → B′ → C′? Ist die Figur wirklich umgeklappt?"
          : o === "Punktspiegelung" ? "Steht die Figur wirklich auf dem Kopf? Bei einer halben Drehung zeigt jede Seite in die entgegengesetzte Richtung."
            : o === "Verschiebung" ? "Zeigen alle Seiten noch in dieselbe Richtung wie vorher?"
              : "Bei einer Vierteldrehung ist jede Seite um einen rechten Winkel gedreht. Prüfe das an einer Seite.",
          (o) => ({ why: o === "Achsenspiegelung" ? "Beim Spiegeln kehrt sich der Umlaufsinn um; das ist hier nicht der Fall." : o === "Punktspiegelung" ? "Bei einer halben Drehung zeigt jede Seite in die entgegengesetzte Richtung; das ist hier nicht der Fall." : o === "Verschiebung" ? "Bei einer Verschiebung zeigen alle Seiten in dieselbe Richtung; hier ist die Figur gedreht." : "Bei einer Drehung ist jede Seite um einen Winkel gedreht; hier ist die Figur umgeklappt bzw. auf den Kopf gestellt.", tag: "Abbildung geprüft", next: "Vergleiche Umlaufsinn und Seitenrichtung von ABC und A′B′C′.", row: 0 }))],
          level === 1 ? "Vergleiche die 2 Abbildungen am Umlaufsinn. Läuft die Reihenfolge A, B, C genauso herum wie A′, B′, C′?"
            : "Vergleiche die 3 Abbildungen am Umlaufsinn: Läuft A → B → C genauso herum wie A′ → B′ → C′?", expl), hintRetry: level === 1 ? "Vergleiche ABC und A′B′C′ am Umlaufsinn. Ist er gleich, kommt keine Achsenspiegelung in Frage; prüfe dann, ob AB und A′B′ in entgegengesetzte Richtungen zeigen." : "Vergleiche ABC und A′B′C′ am Umlaufsinn. Ist er gleich, kommt keine Achsenspiegelung in Frage; prüfe dann, ob AB und A′B′ in entgegengesetzte Richtungen zeigen oder um 90° gedreht sind.", worked }],
      };
    }
    const worked3: WorkedLine[] = [
      { title: "Zentrum", text: `Z ist von A und A′ gleich weit entfernt, ebenso von B und B′: Z liegt von A aus ${moves(Z[0] - tri[0][0], Z[1] - tri[0][1])}, also Z(${Z.join("|")}).` },
      { title: "Winkel", text: `Der Winkel AZA′ beträgt ${ang === 270 ? "90° im Uhrzeigersinn" : ang + "°"}. Gegen den Uhrzeigersinn gemessen: ${ang}°.` },
      { title: "Probe", text: `Dreht man ABC um Z um ${ang}° gegen den Uhrzeigersinn, fällt es auf A′B′C′.` },
    ];
    return {
      steps: [{ ...step("A′B′C′ ist durch eine Drehung aus ABC entstanden. Setze das Drehzentrum Z (Gitterpunkt oder Kästchenmitte) und gib den Drehwinkel gegen den Uhrzeigersinn an.", [
        grid([gp("Z", Z, undefined, [
          { at: [(tri[0][0] + img[0][0]) / 2, (tri[0][1] + img[0][1]) / 2], message: "Die Mitte von A und A′ ist nur bei einer halben Drehung das Zentrum. Z ist von A und A′ gleich weit entfernt, liegt aber nicht auf der Strecke AA′.", why: "Bei einer Vierteldrehung liegt das Zentrum nicht auf der Verbindungsstrecke AA′.", tag: "Mitte von AA′", next: "Probiere Punkte, die von A und A′ gleich weit entfernt sind.", row: 0 },
          ...(ang !== 180 ? [{ at: [tri[0][0] + img[0][0] - Z[0], tri[0][1] + img[0][1] - Z[1]] as Pt, message: "Dieser Punkt wäre das Zentrum bei der anderen Drehrichtung. Prüfe an einem zweiten Punktepaar, zum Beispiel B und B′: Ist der Punkt von beiden gleich weit entfernt?", why: "Dieses Zentrum gehört zur entgegengesetzten Drehrichtung.", tag: "falsche Drehrichtung", next: "Prüfe den Abstand des Punktes zu B und B′.", row: 0 }] : [])])]),
        text("Drehwinkel: ", num(ang, { unit: "°", mistakes: ang !== 180 ? [mistakeD(360 - ang, "Achte auf die Drehrichtung: gegen den Uhrzeigersinn.", { why: "Der Winkel wurde in der anderen Drehrichtung gemessen.", tag: "andere Drehrichtung", next: "Miss den Winkel gegen den Uhrzeigersinn.", row: 1 })] : [] })),
      ], `Z liegt von A(${tri[0].join("|")}) und A′(${img[0].join("|")}) gleich weit entfernt. Wo könnte er liegen?`,
      `Z liegt von A aus ${moves(Z[0] - tri[0][0], Z[1] - tri[0][1])}. Z ist von A und A′ gleich weit entfernt, und der Winkel AZA′ beträgt ${ang === 270 ? "90° (im Uhrzeigersinn)" : ang + "°"}. Gegen den Uhrzeigersinn gemessen: ${ang}°.`), hintRetry: `Zeichne die Mittelsenkrechte der Strecke zwischen A(${tri[0].join("|")}) und A′(${img[0].join("|")}). Z liegt auch auf der Mittelsenkrechten von B und B′.`, worked: worked3 }],
    };
  }
  throw new Error("abbildung-erkennen");
}

// drehsym-ergaenzen --------------------------------------------------------------

function drehsymErgaenzen(level: Level, rng: Rng): Draft {
  const cols = 12, rows = level === 1 ? 10 : 12;
  const inG = ([x, y]: Cell) => x >= 0 && y >= 0 && x < cols && y < rows;
  for (let attempt = 0; attempt < 400; attempt++) {
    const Z: Pt = [randInt(rng, 5, 7), randInt(rng, level === 1 ? 4 : 5, level === 1 ? 6 : 7)];
    const angles = level === 1 ? [180] : [90, 180, 270];
    const orbit = (cells: Cell[]) => uniqCells([...cells, ...angles.flatMap((a) => cells.map(mapCell(rotateAt(Z, a))))]);
    const n = level === 1 ? randInt(rng, 3, 5) : randInt(rng, 2, 4);
    const blob = shiftCells2(randomBlob(rng, n, 3, 3), Z[0] + randInt(rng, -1, 1), Z[1] - randInt(rng, 2, 3));
    if (!blob.every(inG)) continue;
    let given = blob;
    const full = orbit(blob);
    if (!full.every(inG)) continue;
    if (level === 3) {
      const others = full.filter((c) => !cellSet(blob).has(cellKey(c)));
      given = uniqCells([...blob, ...sample(rng, others, randInt(rng, 2, Math.max(2, Math.floor(others.length / 2))))]);
    }
    const g = cellSet(given);
    const exact = full.filter((c) => !g.has(cellKey(c)));
    if (exact.length < 2 || exact.length > (level === 1 ? 5 : 12)) continue;
    const grid = shadeTask(cols, rows, given, exact, { points: [{ at: Z, label: "Z", center: true }] });
    const instr = level === 1 ? "Drehe die Figur um 180° um Z und färbe nur ihr Bild. Dann kommt die ganze Figur bei einer halben Drehung mit sich zur Deckung."
      : level === 2 ? "Drehe die Figur dreimal um 90° um Z und färbe nur die Bilder. Es entsteht eine drehsymmetrische Figur."
        : "Färbe möglichst wenige Kästchen, sodass die Figur bei jeder Vierteldrehung um Z mit sich selbst zur Deckung kommt.";
    const expl = level === 1 ? `Das Bild bei der halben Drehung besteht aus ${exact.length} Kästchen.`
      : `Die Bilder nach 90°, 180° und 270° ergeben zusammen ${exact.length} neue Kästchen: Jedes Kästchen der Figur wandert dreimal um eine Vierteldrehung weiter.` + (level === 3 ? " Einige Bildkästchen waren schon gefärbt." : "");
    const worked: WorkedLine[] = [
      { title: "Drehen", text: level === 1 ? "Gehe von jedem gefärbten Kästchen durch Z hindurch und gleich weit weiter." : "Drehe jedes gefärbte Kästchen in Gedanken um 90°, 180° und 270° um Z." },
      { title: "Bilder färben", text: `Die gedrehten Kästchen, die noch nicht gefärbt sind, werden gefärbt: ${exact.length} neue Kästchen.` },
      { title: "Probe", text: level === 1 ? "Bei einer halben Drehung um Z fällt jedes Kästchen auf ein gefärbtes Kästchen." : "Bei jeder Vierteldrehung um Z fällt die gefärbte Figur auf sich selbst." },
      { title: "Skizze", text: "So sieht die fertige Figur aus.", show: [{ t: "grid", cols, rows, filled: uniqCells([...given, ...exact]), points: [{ at: Z, label: "Z", center: true }] }] },
    ];
    const shadeStep: Step = { ...step(instr, [grid],
      level === 1 ? `Drehe die gefärbten Kästchen um 180° um Z(${Z.join("|")}): Welche Bilder fehlen?` : `Drehe die gefärbten Kästchen um 90° und 180° um Z(${Z.join("|")}). Welche Bilder fehlen?`, expl), hintRetry: level === 1
        ? `Nimm ein gefärbtes Kästchen am Rand. Sein Gegenstück liegt gegenüber von Z(${Z.join("|")}), gleich weit entfernt.`
        : `Nimm ein gefärbtes Kästchen am Rand. Sein Bild nach 90° liegt im nächsten Viertel um Z(${Z.join("|")}).`, worked };
    if (level === 1) return { steps: [shadeStep] };
    const right = level === 2 ? "Bei jeder Vierteldrehung um Z fällt die Figur auf sich selbst." : "Jedes Kästchen hat bei allen Vierteldrehungen um Z ein gefärbtes Gegenstück.";
    const wrong = level === 2 ? ["Nur bei einer halben Drehung fällt die Figur auf sich.", "Die Figur muss achsensymmetrisch sein."] : ["Nur bei einer halben Drehung fällt die Figur auf sich.", "Die Figur muss möglichst viele Kästchen haben."];
    const opts = shuffle(rng, [right, ...wrong]);
    const checkStep: Step = { ...step("Woran erkennst du, dass die Figur fertig ist?", [
      text({ ...sel(opts, opts.indexOf(right)), mistakes: wrong.map((option) => ({ option: opts.indexOf(option), message: option === wrong[0] ? "Es kommt auf jede Vierteldrehung an, nicht nur auf die halbe." : "Nicht die Anzahl oder eine Achse entscheidet, sondern die Drehungen um Z.", why: option === wrong[0] ? "Drehsymmetrie verlangt Deckung bei jeder Teildrehung, nicht nur bei 180°." : "Für Drehsymmetrie zählen die Drehungen um Z, nicht die Anzahl der Kästchen.", tag: "Kriterium geprüft", next: "Drehe die Figur in Gedanken um 90°, 180° und 270°.", row: 1 })) }),
    ], "Prüfe die Figur nach 90° und nach 180°: Fällt sie auf gefärbte Kästchen?", "Genau dann, wenn die Figur bei jeder Vierteldrehung um Z mit sich selbst zur Deckung kommt."), worked: [
      { title: "Kriterium", text: "Drehsymmetrisch heißt: Die Figur fällt bei einer Teildrehung um Z auf sich selbst." },
      { title: "Prüfen", text: "Drehe in Gedanken um 90°, 180° und 270° und vergleiche die gefärbten Kästchen." },
      { title: "Probe", text: "Nach vier Vierteldrehungen ist die Figur wieder in der Ausgangslage." },
    ] };
    return { steps: [shadeStep, checkStep] };
  }
  throw new Error("drehsym-ergaenzen");
}

// drehsym-aussagen --------------------------------------------------------------

const NGON: Record<number, string> = { 3: "gleichseitiges Dreieck", 4: "Quadrat", 5: "regelmäßiges Fünfeck", 6: "regelmäßiges Sechseck", 8: "regelmäßiges Achteck", 10: "regelmäßiges Zehneck", 12: "regelmäßiges Zwölfeck" };
const art = (name: string) => (name.startsWith("Quadrat") || name.includes("Dreieck") || name.includes("eck") ? "Ein" : "Ein");

function drehsymAussagen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const pool: Claim[] = [
      { text: "Eine Punktspiegelung ist eine Drehung um 180°.", ok: true, why: "", whyOk: "Bei der Punktspiegelung wird die Figur um das Zentrum halb herumgedreht." },
      { text: "Jede punktsymmetrische Figur ist drehsymmetrisch.", ok: true, why: "", whyOk: "Nach einer halben Drehung (180°) liegt sie wieder auf sich, und 180° liegt zwischen 0° und 360°." },
      { text: "Jede drehsymmetrische Figur ist punktsymmetrisch.", ok: false, why: "Das gleichseitige Dreieck ist drehsymmetrisch (120°), aber nicht punktsymmetrisch." },
      { text: "Ein gleichseitiges Dreieck ist drehsymmetrisch.", ok: true, why: "", whyOk: "Nach einer Drehung um 120° liegt das gleichseitige Dreieck wieder auf sich." },
      { text: "Jede Figur ist drehsymmetrisch, denn nach einer Drehung um 360° sieht sie wieder gleich aus.", ok: false, why: "Der Drehwinkel muss zwischen 0° und 360° liegen." },
      { text: "Ein Quadrat kommt nach einer Vierteldrehung um seinen Mittelpunkt mit sich zur Deckung.", ok: true, why: "", whyOk: "Das Quadrat hat vier gleich lange Seiten und vier rechte Winkel: Nach 90° liegt es wieder auf sich." },
      { text: "Ein Rechteck kommt nach einer Vierteldrehung um seinen Mittelpunkt mit sich zur Deckung.", ok: false, why: "Nach einer Vierteldrehung liegt das Rechteck quer. Erst nach 180° passt es." },
      { text: "Eine Drehung um 90° ist dasselbe wie eine Punktspiegelung.", ok: false, why: "Die Punktspiegelung ist eine Drehung um 180°." },
    ];
    const claims = pickClaims(rng, pool, 3);
    return { steps: [{ ...rfStep("Richtig oder falsch?", [claimsTable(claims)], "Vergleiche bei Aussage 1 die Drehung mit 360°: Liegt die Figur schon vorher wieder auf sich?", claims), hintRetry: "Rechne bei Aussage (1) zuerst 360° geteilt durch die Zahl der gleichen Teile. Vergleiche das Ergebnis mit der Aussage." }] };
  }
  if (level === 2) {
    const deg = (v: number) => String(v).replace(".", ",") + "°";
    const ns = sample(rng, [3, 4, 5, 6, 8, 10, 12], 3);
    const pool: Claim[] = [];
    for (const n of ns) {
      const name = NGON[n];
      const Name = name[0].toUpperCase() + name.slice(1);
      const mode = pick(rng, ["ok", "winkel", "achsen"]);
      const wrongAngles = [180 / n, 720 / n].filter((v) => Number.isInteger(v) && v < 360);
      if (mode === "winkel" && wrongAngles.length) {
        pool.push({ text: `${art(name)} ${name} hat ${n} Symmetrieachsen und den kleinsten Drehwinkel ${deg(pick(rng, wrongAngles))}.`, ok: false, why: `${Name}: 360° : ${n} = ${deg(360 / n)}.` });
      } else if (mode === "achsen") {
        const wrongN = pick(rng, [n / 2, 2 * n].filter((v) => Number.isInteger(v) && v !== n));
        pool.push({ text: `${art(name)} ${name} hat ${wrongN} Symmetrieachsen und den kleinsten Drehwinkel ${deg(360 / n)}.`, ok: false, why: `${Name}: ${n} Achsen, 360° : ${n} = ${deg(360 / n)}.` });
      } else pool.push({ text: `${art(name)} ${name} hat ${n} Symmetrieachsen und den kleinsten Drehwinkel ${deg(360 / n)}.`, ok: true, why: "", whyOk: `${Name}: ${n} Achsen, und 360° : ${n} = ${deg(360 / n)}.` });
    }
    if (rng() < 0.35) pool.push(rng() < 0.5 ? { text: "Jedes Rechteck, das kein Quadrat ist, hat 2 Symmetrieachsen und den kleinsten Drehwinkel 180°.", ok: true, why: "", whyOk: "Rechteck: 2 Achsen, und 360° : 2 = 180°." } : { text: "Jedes Rechteck, das kein Quadrat ist, hat 2 Symmetrieachsen und den kleinsten Drehwinkel 90°.", ok: false, why: "Rechteck: 360° : 2 = 180°." });
    const k = pick(rng, [5, 6, 8]);
    pool.push(rng() < 0.5 ? { text: `Ein Stern mit ${k} gleichen Zacken kommt nach einer Drehung um ${deg(360 / k)} mit sich zur Deckung.`, ok: true, why: "", whyOk: `Stern mit ${k} Zacken: 360° : ${k} = ${deg(360 / k)}.` } : { text: `Ein Stern mit ${k} gleichen Zacken hat den kleinsten Drehwinkel ${deg(180 / k)}.`, ok: false, why: `Stern mit ${k} Zacken: 360° : ${k} = ${deg(360 / k)}.` });
    const claims = pickClaimsAny(rng, pool, 4);
    return { steps: [{ ...rfStep("Richtig oder falsch?", [claimsTable(claims)], "Teile bei Aussage 1 360° durch die Zahl der gleichen Teile. Wie groß ist eine Teildrehung?", claims), hintRetry: "Schreibe bei Aussage (1) die Rechnung 360° : Zahl der Teile (Zacken, Ecken oder Achsen) auf. Passt das Ergebnis zu dem kleinsten Drehwinkel in der Aussage?" }] };
  }
  const n = pick(rng, [3, 4, 5, 6]);
  const shape = windmill(n);
  const b = shapeBox(shape);
  const pool: Claim[] = [
    { text: "Das Windrad in der Zeichnung ist drehsymmetrisch.", ok: true, why: "", whyOk: "Alle Flügel sind gleich und gleichmäßig um die Mitte verteilt." },
    { text: `Das Windrad hat ${n} Symmetrieachsen.`, ok: false, why: "Das Windrad hat keine Symmetrieachse: Die Flügel sind schief und passen beim Falten nicht aufeinander." },
    { text: "Jede drehsymmetrische Figur hat mindestens eine Symmetrieachse.", ok: false, why: "Das Windrad ist drehsymmetrisch, hat aber keine Achse." },
    { text: `Das Windrad kommt nach einer Drehung um ${360 / n}° mit sich zur Deckung.`, ok: true, why: "", whyOk: `Das Windrad hat ${n} gleiche Flügel: 360° : ${n} = ${360 / n}°.` },
    { text: `Das Windrad kommt nach einer Drehung um ${Math.round(180 / n)}° mit sich zur Deckung.`, ok: false, why: `Der kleinste Drehwinkel ist 360° : ${n} = ${360 / n}°.` },
    { text: "Ein Parallelogramm, das weder Rechteck noch Raute ist, ist drehsymmetrisch, aber nicht achsensymmetrisch.", ok: true, why: "", whyOk: "Das Parallelogramm kommt nach einer halben Drehung mit sich zur Deckung, beim Falten aber nie." },
    { text: "Hat eine Figur mindestens zwei Symmetrieachsen, so ist sie drehsymmetrisch.", ok: true, why: "", whyOk: "Zwei Spiegelungen hintereinander ergeben eine Drehung um den Schnittpunkt der Achsen." },
    { text: "Jede achsensymmetrische Figur ist drehsymmetrisch.", ok: false, why: "Ein Haus (Fünfeck mit Dach) hat eine Achse, passt aber erst nach 360° wieder auf sich." },
  ];
  const claims = pickClaims(rng, pool, 4);
  return {
    steps: [{ ...rfStep("Richtig oder falsch?", [fig(b.x1 + 2, b.y1 + 2, shapeItems(shiftShape2(shape, 1, 1)), false), claimsTable(claims)],
      `Drehe das Windrad um ${360 / n}°: Liegt es dann wieder auf sich?`, claims), hintRetry: "Welche Figur kommt in Aussage 1 vor? Falte sie in Gedanken, wenn es um Achsen geht, und drehe sie in Gedanken, wenn es um einen Drehwinkel geht." }],
  };
}
function pickClaimsAny(rng: Rng, pool: Claim[], n: number): Claim[] {
  for (let g = 0; g < 100; g++) { const c = sample(rng, pool, n); if (c.some((x) => x.ok) && c.some((x) => !x.ok)) return c; }
  return sample(rng, pool, n);
}

// ===========================================================================
// 5.4 Symmetrie im Raum

type PlaneKind = "x" | "y" | "z" | "xOff" | "yOff" | "zOff" | "diag" | "kante";
interface PlaneInfo { plane: Plane3; sym: boolean; section: string }

function planeFor(body: Body, kind: PlaneKind, m = 0.4): PlaneInfo {
  const round = body.kind === "Zylinder" || body.kind === "Kegel" || body.kind === "Kugel";
  const A = round ? body.r! : body.a! / 2;
  const B = round ? body.r! : body.kind === "Pyramide" ? (body.b ?? body.a!) / 2 : body.b! / 2;
  const H = body.kind === "Kugel" ? 2 * body.r! : body.c!;
  const box = body.kind === "Quader" || body.kind === "Würfel" || body.kind === "Säule";
  const v3 = (x: number, y: number, z: number): V3 => [x, y, z];
  const rect = (w: number, h: number) => (w === h ? "Quadrat" : "Rechteck");
  const tri = body.kind === "Pyramide" || body.kind === "Kegel";
  switch (kind) {
    case "x": case "xOff": {
      const t = kind === "x" ? 0 : A / 2;
      return { plane: { pts: planeRect(v3(t, 0, H / 2), v3(0, B + m, 0), v3(0, 0, H / 2 + m)) }, sym: kind === "x",
        section: body.kind === "Kugel" ? "Kreis" : tri ? "Dreieck" : body.kind === "Zylinder" ? rect(2 * body.r!, body.c!) : rect(2 * B, H) };
    }
    case "y": case "yOff": {
      const t = kind === "y" ? 0 : B / 2;
      return { plane: { pts: planeRect(v3(0, t, H / 2), v3(A + m, 0, 0), v3(0, 0, H / 2 + m)) }, sym: kind === "y",
        section: body.kind === "Kugel" ? "Kreis" : tri ? "Dreieck" : body.kind === "Zylinder" ? rect(2 * body.r!, body.c!) : body.kind === "Haus" ? "Fünfeck" : rect(2 * A, H) };
    }
    case "z": case "zOff": {
      const h = kind === "z" ? H / 2 : H / 4;
      const sym = kind === "z" && (box || body.kind === "Zylinder" || body.kind === "Kugel");
      return { plane: { pts: planeRect(v3(0, 0, h), v3(A + m, 0, 0), v3(0, B + m, 0)) }, sym, section: round ? "Kreis" : body.kind === "Pyramide" ? "Quadrat" : rect(2 * A, 2 * B) };
    }
    case "diag": {
      const L = Math.hypot(A, B);
      const k = (L + m) / L;
      return { plane: { pts: planeRect(v3(0, 0, H / 2), v3(A * k, B * k, 0), v3(0, 0, H / 2 + m)) }, sym: (body.kind === "Pyramide" || box) && body.a === (body.b ?? body.a), section: tri ? "Dreieck" : "Rechteck" };
    }
    default: {
      // durch die vordere untere und die hintere obere Kante
      const L = Math.hypot(B, H / 2);
      const k = (L + m) / L;
      return { plane: { pts: planeRect(v3(0, 0, H / 2), v3(A + m, 0, 0), v3(0, B * k, (H / 2) * k)) }, sym: box && body.b === body.c, section: "Rechteck" };
    }
  }
}

function boxLabels(body: Body): { at: V3; text: string; off: Pt }[] {
  if (!(body.kind === "Quader" || body.kind === "Würfel" || body.kind === "Säule")) return [];
  const a = body.a!, b = body.b!, c = body.c!;
  return [
    { at: [0, -b / 2, 0], text: `${a} cm`, off: [0, 1] },
    { at: [a / 2, 0, 0], text: `${b} cm`, off: [1.6, 0.5] },
    { at: [-a / 2, -b / 2, c / 2], text: `${c} cm`, off: [-1.8, 0] },
  ];
}

function bodySub(body: Body, planes: Plane3[], label?: string, withLabels = false): Sub {
  const d = bodyDrawing(body, planes, 2, 0.8, withLabels ? boxLabels(body) : []);
  return { items: d.items, w: d.w, h: d.h, label };
}

function randomBody(rng: Rng, kind: Body["kind"]): Body {
  switch (kind) {
    case "Quader": { const [a, b, c] = sample(rng, [2, 3, 4, 5], 3); return { kind, a, b, c }; }
    case "Würfel": { const a = randInt(rng, 2, 4); return { kind, a, b: a, c: a }; }
    case "Säule": { const a = randInt(rng, 2, 3); return { kind, a, b: a, c: a + randInt(rng, 1, 4) }; }
    case "Haus": { const a = randInt(rng, 2, 4); return { kind, a, b: randInt(rng, 3, 5), d: randInt(rng, 2, 3), c: 0 } as Body; }
    case "Pyramide": return { kind, a: randInt(rng, 2, 4), c: randInt(rng, 3, 6) };
    case "Zylinder": return { kind, r: pick(rng, [1, 1.5, 2, 2.5]), c: randInt(rng, 2, 6) };
    case "Kegel": return { kind, r: pick(rng, [1.5, 2, 2.5]), c: randInt(rng, 3, 6) };
    default: return { kind: "Kugel", r: pick(rng, [1.5, 2, 2.5]) };
  }
}
/** Dachhöhe so gewählt, dass im Schrägbild keine zwei Kanten an einer Ecke fast in einer Flucht liegen (Dachschräge ∥ Tiefenkante) */
function fixHaus(b: Body, kavalier = false): Body {
  if (b.kind !== "Haus") return b;
  const rise = kavalier ? (b.a === 2 ? 1 : b.a === 3 ? 1.5 : 1) : (b.a === 3 ? 1 : 1.5); // für beide Projektionen einzeln geprüft
  return { ...b, c: b.d! + rise };
}

function ebenensymErkennen(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 200; attempt++) {
    const specs: [Body, PlaneKind][] = [];
    for (let i = 0; i < 3; i++) {
      if (level === 1) specs.push([randomBody(rng, "Quader"), pick(rng, ["x", "y", "z", "xOff", "yOff", "zOff"] as PlaneKind[])]);
      else if (level === 2) {
        const k = pick(rng, ["Zylinder", "Haus", "Zylinder", "Haus", "Quader"] as Body["kind"][]);
        const pk = k === "Zylinder" ? pick(rng, ["x", "y", "z", "zOff", "xOff"] as PlaneKind[]) : k === "Haus" ? pick(rng, ["x", "y", "z", "xOff", "zOff"] as PlaneKind[]) : pick(rng, ["x", "zOff"] as PlaneKind[]);
        specs.push([fixHaus(randomBody(rng, k)), pk]);
      } else {
        const k = pick(rng, ["Quader", "Würfel", "Säule"] as Body["kind"][]);
        let body = randomBody(rng, k);
        const pk = pick(rng, ["diag", "kante", "diag", "xOff"] as PlaneKind[]);
        if (pk === "kante" && k === "Säule") body = { kind: "Quader", a: body.b! + randInt(rng, 1, 2), b: body.b, c: body.b }; // Quader mit quadratischer Seitenfläche
        specs.push([body, pk]);
      }
    }
    const infos = specs.map(([b, k]) => planeFor(b, k));
    if (new Set(specs.map((sp) => JSON.stringify(sp))).size < specs.length) continue; // nie zwei gleiche Körper mit gleicher Ebene
    if (!infos.some((x) => x.sym) || infos.every((x) => x.sym)) continue;
    if (level === 3 && !specs.some(([, k], i) => (k === "diag" || k === "kante") && !infos[i].sym)) continue;
    const labels = ABC.slice(0, 3);
    const lay = arrange(specs.map(([b], i) => bodySub(b, [infos[i].plane], labels[i], level === 3)), 3, 2);
    const yes = labels.filter((_, i) => infos[i].sym);
    const reason = ([b, k]: [Body, PlaneKind]): string =>
      k === "xOff" || k === "yOff" || k === "zOff" ? "Die Ebene liegt nicht in der Mitte, die Teile sind verschieden groß."
        : k === "z" && b.kind === "Haus" ? "Oben ist das Dach, unten nicht."
          : k === "z" ? "Die Teile sind verschieden."
            : k === "diag" ? "Die Ebene geht durch die Diagonale einer Rechteckfläche: Die Hälften sind gleich groß, aber nicht spiegelbildlich."
              : "Die Ebene geht schräg durch zwei Kanten einer Rechteckfläche: Die Hälften sind gleich groß, aber nicht spiegelbildlich.";
    const worked: WorkedLine[] = [
      { title: "Spiegeln", text: "Stell dir die grüne Ebene als Spiegel vor: Ergibt die eine Hälfte mit ihrem Spiegelbild wieder den ganzen Körper?" },
      ...labels.map((l, i) => ({ title: `Körper ${l}`, text: infos[i].sym ? `${l}: Die Ebene halbiert den Körper in zwei spiegelbildliche Hälften – Symmetrieebene.` : `${l}: keine Symmetrieebene. ${reason(specs[i])}` })),
      { title: "Ergebnis", text: `Symmetrieebene: ${list(yes)}.` },
      { title: "Skizze", text: "Körper mit der grünen Ebene.", show: [fig(lay.width, lay.height, lay.items, false)] },
    ];
    return {
      steps: [{ ...step("Bei welchen Körpern ist die grüne Fläche eine Symmetrieebene? Wähle alle aus.", [fig(lay.width, lay.height, lay.items, false), withCards(inOrder(labels, yes), (_l, i, correct) => correct
          ? "Es gibt noch einen Körper mit Symmetrieebene. Stell dir die Ebene als Spiegel vor: Ergibt die eine Hälfte mit ihrem Spiegelbild wieder den ganzen Körper?"
          : reason(specs[i]),
        (_l, i, correct) => correct
          ? { why: "Die eine Hälfte ergibt mit ihrem Spiegelbild den ganzen Körper.", tag: "Symmetrieebene", next: "Prüfe noch die übrigen Körper.", row: i + 1 }
          : { why: reason(specs[i]), tag: "keine Symmetrieebene", next: "Prüfe, ob die eine Hälfte das Spiegelbild der anderen ist.", row: i + 1 })],
        level === 3 ? `Prüfe Körper A (${specs[0][0].kind}) von den 3: Sind die Hälften spiegelbildlich, nicht nur gleich groß?` : level === 2 ? `Prüfe Körper A (${specs[0][0].kind}) von den 3: Ergibt eine Hälfte mit ihrem Spiegelbild den ganzen Körper?` : "Prüfe die 3 Körper der Reihe nach. Hat jede Ecke an der grünen Ebene ein Gegenüber?",
        labels.map((l, i) => (infos[i].sym ? `${l}: Symmetrieebene.` : `${l}: keine Symmetrieebene. ${reason(specs[i])}`)).join(" ")), hintRetry: `Beginne mit Körper A (${specs[0][0].kind}): Prüfe zuerst die Lage der grünen Ebene, dann ob die Hälften spiegelbildlich sind.`, worked }],
    };
  }
  throw new Error("ebenensym-erkennen");
}


/** Grundriss (Ansicht von oben) */
function groundPlan(body: Body): Sub {
  const s = 2;
  if (body.kind === "Zylinder" || body.kind === "Kegel" || body.kind === "Kugel") {
    const r = body.r! * s;
    const items: FigureItem[] = [{ k: "circle", center: [r + 0.5, r + 0.5], r }];
    if (body.kind === "Kegel") items.push({ k: "point", at: [r + 0.5, r + 0.5] });
    return { items, w: 2 * r + 1, h: 2 * r + 1, label: "Grundriss" };
  }
  const a = body.a! * s, b = (body.kind === "Pyramide" ? body.b ?? body.a! : body.b!) * s;
  const items: FigureItem[] = [{ k: "polygon", points: rectPts(0.5, 0.5, a, b) }];
  if (body.kind === "Pyramide") items.push({ k: "segment", from: [0.5, 0.5], to: [a + 0.5, b + 0.5] }, { k: "segment", from: [a + 0.5, 0.5], to: [0.5, b + 0.5] });
  if (body.kind === "Haus") items.push({ k: "segment", from: [a / 2 + 0.5, 0.5], to: [a / 2 + 0.5, b + 0.5] });
  return { items, w: a + 1, h: b + 1, label: "Grundriss" };
}

interface CountBody { body: Body; name: string; n: number | null; mis: { value: number; message: string }[]; why: string }

function countBody(rng: Rng, key: string): CountBody {
  switch (key) {
    case "Quader": return { body: randomBody(rng, "Quader"), name: "Quader", n: 3, mis: [mistake(9, "Das gilt nur für den Würfel. Beim Quader sind die schrägen Ebenen durch Kanten keine Symmetrieebenen."), mistake(6, "Schräge Ebenen durch gegenüberliegende Kanten sind beim Quader keine Symmetrieebenen.")], why: "Quader: 3 Ebenen, je eine parallel zu zwei Seitenflächen durch die Mitte." };
    case "Haus": return { body: fixHaus(randomBody(rng, "Haus")), name: "Prisma mit Hausform", n: 2, mis: [mistake(3, "Eine waagerechte Ebene ist keine Symmetrieebene: Oben ist das Dach, unten nicht.")], why: "Prisma mit Hausform: 2 Ebenen, eine senkrecht durch den First, eine parallel zum Giebel durch die Mitte." };
    case "RPyramide": { const a = randInt(rng, 3, 4); return { body: { kind: "Pyramide", a, b: a === 3 ? 2 : pick(rng, [2, 3]), c: randInt(rng, 3, 5) }, name: "Pyramide mit Rechteck als Grundfläche", n: 2, mis: [mistake(4, "Bei einem Rechteck als Grundfläche sind die Ebenen durch die Diagonalen keine Symmetrieebenen."), mistake(3, "Eine waagerechte Ebene ist bei der Pyramide keine Symmetrieebene.")], why: "Pyramide mit Rechteck als Grundfläche: 2 Ebenen durch die Spitze und die Seitenmitten." }; }
    case "Säule": return { body: randomBody(rng, "Säule"), name: "quadratische Säule", n: 5, mis: [mistake(3, "Denke auch an die zwei senkrechten Ebenen durch die Diagonalen der quadratischen Grundfläche."), mistake(9, "Das gilt nur für den Würfel.")], why: "Quadratische Säule: 5 Ebenen – 2 senkrecht durch die Seitenmitten, 2 senkrecht durch die Diagonalen, 1 waagerecht durch die Mitte." };
    case "QSeite": { const b = randInt(rng, 2, 3); return { body: { kind: "Quader", a: b + randInt(rng, 2, 3), b, c: b }, name: "Quader mit zwei quadratischen Endflächen", n: 5, mis: [mistake(3, "Die beiden Endflächen sind Quadrate: Auch schräge Ebenen durch gegenüberliegende lange Kanten sind Symmetrieebenen.")], why: "Quader mit zwei quadratischen Endflächen: 3 Ebenen durch die Mitten und 2 schräge durch gegenüberliegende lange Kanten." }; }
    case "Pyramide": return { body: randomBody(rng, "Pyramide"), name: "quadratische Pyramide", n: 4, mis: [mistake(2, "Auch die zwei senkrechten Ebenen durch die Diagonalen der Grundfläche sind Symmetrieebenen."), mistake(5, "Eine waagerechte Ebene ist bei der Pyramide keine Symmetrieebene.")], why: "Quadratische Pyramide: 4 Ebenen durch die Spitze – 2 durch die Seitenmitten der Grundfläche, 2 durch ihre Diagonalen." };
    case "Würfel": return { body: randomBody(rng, "Würfel"), name: "Würfel", n: 9, mis: [mistake(3, "Das sind nur die Ebenen durch die Mitten. Beim Würfel gibt es auch 6 schräge durch gegenüberliegende Kanten."), mistake(6, "Denke auch an die 3 Ebenen parallel zu den Seitenflächen."), mistake(5, "Beim Würfel gibt es 3 Ebenen durch die Mitten und 6 schräge durch gegenüberliegende Kanten.")], why: "Würfel: 9 Ebenen – 3 durch die Mitten, 6 durch gegenüberliegende Kanten." };
    default: return { body: randomBody(rng, key as Body["kind"]), name: key, n: null, mis: [], why: key === "Kugel" ? "Kugel: unendlich viele (jede Ebene durch den Mittelpunkt)." : `${key}: unendlich viele (jede Ebene durch die Mittelachse).` };
  }
}

function ebenensymAnzahl(level: Level, rng: Rng): Draft {
  const pool = level === 1 ? ["Quader", "Haus", "RPyramide"] : level === 2 ? ["Säule", "Pyramide", "Würfel", "QSeite"] : ["Würfel", "Zylinder", "Kegel", "Kugel"];
  let keys = sample(rng, pool, 2);
  // „quadratische Säule“ und „Quader mit zwei quadratischen Endflächen“ sind derselbe Körper in anderer Lage: nicht zusammen fragen
  for (let g = 0; g < 30 && keys.includes("Säule") && keys.includes("QSeite"); g++) keys = sample(rng, pool, 2);
  const items = keys.map((k) => countBody(rng, k));
  const subs: Sub[] = [];
  items.forEach((it, i) => { subs.push(bodySub(it.body, [], ABC[i], it.body.kind === "Quader" || it.body.kind === "Säule" || it.body.kind === "Würfel")); subs.push({ ...groundPlan(it.body), label: "Grundriss" }); });
  const lay = arrange(subs, 2, 4);
  const opts = ["1", "2", "3", "unendlich viele"];
  const content: Content[] = [fig(lay.width, lay.height, lay.items, false)];
  items.forEach((it, i) => content.push(text(`${ABC[i]} (${it.name}): `, it.n === null ? { ...sel(opts, 3), mistakes: [0, 1, 2].map((option) => ({ option, message: it.body.kind === "Kugel" ? "Dreh die Ebene um den Mittelpunkt der Kugel: Sie bleibt eine Symmetrieebene." : "Dreh die Ebene um die Mittelachse des Körpers: Sie bleibt eine Symmetrieebene.", why: "Bei runden Körpern ist jede Ebene durch die Mittelachse eine Symmetrieebene.", tag: "Ebene gedreht", next: "Dreh die Ebene in Gedanken um die Mittelachse." })) } : num(it.n, { mistakes: it.mis }), " Symmetrieebenen")));
  const worked: WorkedLine[] = [
    { title: "Suchen", text: level === 3 ? "Suche Ebenen durch die Mitten, schräge durch Kanten und bei runden Körpern durch die Mittelachse." : "Suche Ebenen, die den Körper in zwei spiegelbildliche Hälften teilen: senkrecht, waagerecht und schräg durch Kanten oder Diagonalen." },
    ...items.map((it, i) => ({ title: `Körper ${ABC[i]}`, text: `${it.name}: ${it.n === null ? "unendlich viele Symmetrieebenen" : `${it.n} ${it.n === 1 ? "Symmetrieebene" : "Symmetrieebenen"}`}. ${it.why}` })),
    { title: "Ergebnis", text: items.map((it, i) => `${ABC[i]}: ${it.n === null ? "unendlich viele" : it.n}`).join(", ") + "." },
  ];
  return {
    steps: [{ ...step("Wie viele Symmetrieebenen hat jeder Körper? Neben dem Schrägbild siehst du jeweils den Grundriss.", content,
      level === 3 ? `Suche bei den 2 Körpern ${items[0].name} und ${items[1].name} Ebenen durch die Mitte und bei runden durch die Mittelachse.` : level === 2 ? `Vergleiche bei ${items[0].name} Schrägbild und Grundriss: Welche Ebenen teilen ihn in 2 spiegelbildliche Hälften?` : items[0].name === "Prisma mit Hausform" ? "Suche beim Prisma mit Hausform eine Ebene durch den First. Teilt sie den Körper spiegelbildlich?" : items[0].name === "Quader" ? "Suche beim Quader eine Ebene durch die Mitte parallel zu einer Seitenfläche. Teilt sie ihn spiegelbildlich?" : "Suche bei der Pyramide eine Ebene durch Spitze und Grundseite. Teilt sie den Körper spiegelbildlich?",
      items.map((it) => it.why).join(" ")), hintRetry: `Vergleiche den Grundriss von ${ABC[0]} mit dem Schrägbild. Jede senkrechte Symmetrieebene zeigt sich dort als Symmetrieachse.`, worked }],
  };
}

const SHAPES = ["Rechteck", "Quadrat", "Kreis", "Dreieck", "Parallelogramm", "Fünfeck"];

function ebenensymSchnitt(level: Level, rng: Rng): Draft {
  let body: Body, kind: PlaneKind;
  if (level === 1) {
    kind = pick(rng, ["x", "y", "z"] as PlaneKind[]);
    const [a, b, c] = sample(rng, [2, 3, 4, 5, 6], 3);
    body = { kind: "Quader", a, b, c };
    if (rng() < 0.4) { if (kind === "x") body.c = body.b; else if (kind === "y") body.c = body.a; else body.b = body.a; }
  } else if (level === 2) {
    if (rng() < 0.55) {
      kind = pick(rng, ["x", "y", "z"] as PlaneKind[]);
      const r = pick(rng, [1, 1.5, 2, 2.5, 3]);
      body = { kind: "Zylinder", r, c: rng() < 0.35 ? 2 * r : pick(rng, [2, 3, 4, 5, 6, 7].filter((h) => h !== 2 * r)) };
    } else {
      const k = pick(rng, ["Quader", "Würfel"] as Body["kind"][]);
      kind = pick(rng, ["x", "y", "z", "diag", "kante"] as PlaneKind[]);
      body = randomBody(rng, k);
    }
  } else {
    const k = pick(rng, ["Würfel", "Würfel", "Pyramide", "Kegel", "Haus", "Säule", "Kugel", "Zylinder", "Quader"] as Body["kind"][]);
    body = fixHaus(randomBody(rng, k));
    kind = k === "Würfel" ? pick(rng, ["diag", "kante"] as PlaneKind[]) : k === "Haus" ? pick(rng, ["y", "x"] as PlaneKind[]) : k === "Säule" ? "diag" : k === "Kugel" ? pick(rng, ["x", "z"] as PlaneKind[]) : k === "Zylinder" ? pick(rng, ["x", "y"] as PlaneKind[]) : pick(rng, ["x", "diag", "y", "kante"] as PlaneKind[]);
    if (k === "Kegel" && kind === "diag") kind = "x";
  }
  let info = planeFor(body, kind);
  const buildChoice = (): { d: ReturnType<typeof bodyDrawing>; pick: Content } => {
    const labels = body.kind === "Zylinder" ? [{ at: [body.r!, 0, 0] as V3, text: `r = ${String(body.r).replace(".", ",")} cm`, off: [2.4, 0.9] as Pt }, { at: [-body.r!, 0, body.c! / 2] as V3, text: `h = ${body.c} cm`, off: [-2.8, 0] as Pt }] : boxLabels(body);
    const d = bodyDrawing(body, [info.plane], 2, 0.8, labels);
    const distract = SHAPES.filter((sh) => sh !== info.section);
    const pref = info.section === "Rechteck" ? ["Quadrat", "Parallelogramm", "Dreieck"] : info.section === "Quadrat" ? ["Rechteck", "Parallelogramm", "Dreieck"] : info.section === "Kreis" ? ["Rechteck", "Quadrat", "Parallelogramm"] : info.section === "Dreieck" ? ["Rechteck", "Quadrat", "Kreis"] : ["Rechteck", "Dreieck", "Quadrat"];
    // gezielte Karte je falscher Form: woran man die Schnittfläche prüfen kann (ohne die Lösung zu nennen)
    const card = (o: string) => o === "Quadrat" ? "Vergleiche Länge und Breite der Schnittfläche: Hat sie vier gleich lange Seiten?"
      : o === "Rechteck" ? "Vergleiche Länge und Breite der Schnittfläche: Sind zwei Seiten wirklich länger als die beiden anderen?"
        : o === "Kreis" ? "Ist die Schnittfläche rund oder hat sie Ecken? Stell dir den Schnitt entlang der Ebene vor."
          : o === "Parallelogramm" ? "Die Ebene steht senkrecht auf der Grundfläche. Sind die Seiten der Schnittfläche dann wirklich schief zueinander?"
            : "Zähle die Ecken der Schnittfläche: Wo schneidet die Ebene die Kanten des Körpers?";
    return { d, pick: withCards(choice(rng, info.section, [...pref, ...distract]), card, (o, _i, correct) => correct
      ? { why: `Die Schnittfläche ist ein ${info.section}.`, tag: "Schnittform", next: "Prüfe die Form an den Schnittlinien des Körpers.", row: 1 }
      : { why: card(o), tag: "Schnittform geprüft", next: "Stell dir die Schnittfläche entlang der grünen Ebene vor.", row: 1 }) };
  };
  const first = buildChoice();
  // Neue Varianten hinter den bisherigen Zufallsaufrufen: alte Aufgaben bleiben, es kommen Aufgaben mit weniger Ratechance dazu
  const variant = rng();
  if (level === 1 && variant < 0.4 && body.kind === "Quader" && (kind === "x" || kind === "y" || kind === "z")) {
    const [w, h] = kind === "x" ? [body.b!, body.c!] : kind === "y" ? [body.a!, body.c!] : [body.a!, body.b!];
    const area = w * h;
    const sq = w === h;
    const formMsg = (other: string) => `Vergleiche die Maße der Schnittfläche im Bild: Sind ${other}`;
    const worked: WorkedLine[] = [
      { title: "Schnittfläche", text: `Die grüne Ebene schneidet den Quader. Die Schnittfläche ist ${sq ? "ein Quadrat" : "ein Rechteck"} mit den Seiten ${w} cm und ${h} cm.` },
      { title: "Flächeninhalt", text: `Flächeninhalt: Länge mal Breite, also ${w} cm · ${h} cm = ${area} cm².`, calc: [`${w} cm · ${h} cm = ${area} cm²`] },
      { title: "Probe", text: "Die Schnittfläche liegt vollständig in der grünen Ebene und hat vier rechte Winkel." },
    ];
    return {
      steps: [{ ...step("Die grüne Ebene schneidet den Quader. Beschreibe die Schnittfläche.", [fig(first.d.w, first.d.h, first.d.items, false), text("Die Schnittfläche ist ein ",
        { ...sel(["Rechteck", "Quadrat"], sq ? 1 : 0), mistakes: [{ option: sq ? 0 : 1, message: formMsg(sq ? "alle vier Seiten gleich lang?" : "wirklich alle vier Seiten gleich lang?"), why: sq ? "Die Schnittfläche hat vier gleich lange Seiten und vier rechte Winkel." : "Die Schnittfläche hat vier rechte Winkel, aber nicht vier gleich lange Seiten.", tag: "Form geprüft", next: "Vergleiche Länge und Breite der Schnittfläche.", row: 0 }] },
        " mit dem Flächeninhalt ", num(area, { unit: "cm²", mistakes: [mistakeD(2 * (w + h), "Das ist der Umfang. Gesucht ist der Flächeninhalt.", { why: "Der Umfang ist die Summe aller vier Seiten, nicht die Fläche.", tag: "Umfang statt Fläche", next: "Multipliziere Länge und Breite.", row: 1 }), mistakeD(w + h, "Das ist die Summe der beiden Seiten. Für den Flächeninhalt multiplizierst du sie.", { why: "Addieren liefert nur die Summe der Seitenlängen.", tag: "addiert statt multipliziert", next: "Multipliziere die beiden Seitenlängen.", row: 1 }), mistakeD(w * h * 2, "Das ist das Doppelte des Flächeninhalts. Der Flächeninhalt ist Länge mal Breite.", { why: "Es wurde verdoppelt, obwohl nur einmal Länge mal Breite gesucht ist.", tag: "verdoppelt", next: "Rechne einmal Länge mal Breite.", row: 1 })] }), ".")],
      `Die Schnittfläche hat die Seiten ${w} cm und ${h} cm. Wie berechnest du ihren Flächeninhalt?`,
      `Die Schnittfläche ist ${sq ? "ein Quadrat" : "ein Rechteck"} mit den Seiten ${w} cm und ${h} cm. Flächeninhalt: ${w} · ${h} = ${area} cm².`), worked }],
    };
  }
  if (level === 2 && variant < 0.35) {
    body = fixHaus(randomBody(rng, "Haus"));
    kind = pick(rng, ["x", "y"] as PlaneKind[]);
    info = planeFor(body, kind);
    const second = buildChoice();
    const worked: WorkedLine[] = [
      { title: "Schnitt", text: why(body, info.section) },
      { title: "Form", text: `Die Schnittfläche ist ein ${info.section}.` },
      { title: "Probe", text: "Die Seiten der Schnittfläche entstehen dort, wo die grüne Ebene die Kanten des Körpers trifft." },
    ];
    return { steps: [{ ...step("Welche Form hat die Schnittfläche der grünen Ebene mit dem Körper?", [fig(second.d.w, second.d.h, second.d.items, false), second.pick],
      kind === "y" ? `Die Ebene liegt parallel zur Hausfront: Welche Form hat diese Front?` : "Die Ebene geht längs durch den First. Vergleiche die 2 Dachseiten: Welche Form hat der Schnitt?", why(body, info.section)), hintRetry: "Dreh das Bild in Gedanken so, dass du gerade auf die grüne Fläche schaust. So siehst du ihre Form klar.", worked }] };
  }
  const { d } = first;
  const worked: WorkedLine[] = [
    { title: "Schnitt", text: why(body, info.section) },
    { title: "Form", text: `Die Schnittfläche ist ein ${info.section}.` },
    { title: "Probe", text: "Die Seiten der Schnittfläche entstehen dort, wo die grüne Ebene die Kanten des Körpers trifft." },
  ];
  return {
    steps: [{ ...step("Welche Form hat die Schnittfläche der grünen Ebene mit dem Körper?", [fig(d.w, d.h, d.items, false), first.pick],
      body.kind === "Pyramide" || body.kind === "Kegel" ? "Verbinde die Spitze mit den 2 Enden der Schnittlinie auf der Grundfläche."
        : body.kind === "Kugel" || body.kind === "Zylinder" ? `Schneide ${body.kind === "Kugel" ? "die Kugel" : "den Zylinder"} in Gedanken in 2 Hälften: Ist der Rand rund oder eckig?`
          : body.kind === "Haus" ? (kind === "y" ? `Die Ebene liegt parallel zur Hausfront: Welche Form hat diese Front?` : "Die Ebene geht längs durch den First. Vergleiche die 2 Dachseiten: Welche Form hat der Schnitt?")
            : `Im Schrägbild wirken Rechtecke schief. Vergleiche die Seiten ${body.a} cm und ${body.b} cm.`, why(body, info.section)), hintRetry: "Dreh das Bild in Gedanken so, dass du gerade auf die grüne Fläche schaust. So siehst du ihre Form klar.", worked }],
  };
}

function why(body: Body, section: string): string {
  const table: Record<string, string> = {
    Rechteck: body.kind === "Würfel" ? "Die Ebene geht durch zwei gegenüberliegende Kanten: Die Schnittfläche ist so lang wie eine Kante, aber so breit wie eine Flächendiagonale. Das ist ein Rechteck, kein Quadrat." : "Die Schnittfläche hat vier rechte Winkel, ihre Seiten sind verschieden lang.",
    Quadrat: "Die Schnittfläche hat vier rechte Winkel und vier gleich lange Seiten.",
    Kreis: "Die Ebene schneidet quer durch den runden Körper.",
    Dreieck: "Die Ebene geht durch die Spitze und schneidet die Grundfläche in einer Strecke.",
    Fünfeck: "Die Ebene ist parallel zum Giebel: Die Schnittfläche hat die Form der Hausfront.",
  };
  return table[section] ?? "";
}

// ebenensym-ansicht --------------------------------------------------------------

const VIEWS = ["von vorn", "von oben", "von rechts"];
const lineViews: Record<string, number[]> = { x: [0, 1], y: [1, 2], z: [0, 2], diag: [1] };

/** Ansicht als Rechteck/Umriss mit drei Kandidatenlinien (dir: Richtung der gesuchten Linie in der Ansicht); front markiert die Vorderseite mit Pfeil */
function viewWithLines(rng: Rng, outline: FigureItem[], w: number, h: number, dir: "senkrecht" | "waagerecht" | "diagonal", front?: "unten" | "links"): { content: Content; right: string; msgs: string[] } {
  const lines: { from: Pt; to: Pt; ok: boolean; msg: string }[] = [];
  const ask = " Vergleiche mit der Lage von E: In welche Richtung verläuft die Ebene in dieser Ansicht?";
  const off = "Die Richtung könnte stimmen, aber die Linie liegt nicht in der Mitte des Körpers: Die Symmetrieebene teilt ihn in zwei gleiche Hälften.";
  const V = (x: number, ok: boolean, msg = "Diese Linie verläuft senkrecht." + ask) => ({ from: [x, -0.8] as Pt, to: [x, h + 0.8] as Pt, ok, msg });
  const H = (y: number, ok: boolean, msg = "Diese Linie verläuft waagerecht." + ask) => ({ from: [-0.8, y] as Pt, to: [w + 0.8, y] as Pt, ok, msg });
  if (dir === "senkrecht") { const o = Math.max(1, Math.round(w / 4)) * (rng() < 0.5 ? 1 : -1); lines.push(V(w / 2, true), V(w / 2 + o, false, off), H(h / 2, false)); }
  else if (dir === "waagerecht") { const o = Math.max(1, Math.round(h / 4)) * (rng() < 0.5 ? 1 : -1); lines.push(H(h / 2, true), H(h / 2 + o, false, off), V(w / 2, false)); }
  else lines.push({ from: [-0.6, h + 0.6], to: [w + 0.6, -0.6], ok: true, msg: "" }, { from: [-0.6, -0.6], to: [w + 0.6, h + 0.6], ok: false, msg: "Diese Linie verläuft in die andere Diagonalrichtung. Von welcher Ecke zu welcher Ecke geht E im Schrägbild?" }, V(w / 2, false));
  const order = shuffle(rng, lines);
  const names = ["a", "b", "c"];
  const items: FigureItem[] = [...outline];
  order.forEach((l, i) => {
    items.push({ k: "segment", from: rpt(l.from), to: rpt(l.to), dashed: true, color: "coral" });
    const d: Pt = [l.to[0] - l.from[0], l.to[1] - l.from[1]];
    const len = Math.hypot(d[0], d[1]);
    items.push({ k: "text", at: rpt([l.to[0] + (d[0] / len) * 0.9, l.to[1] + (d[1] / len) * 0.9]), text: names[i] });
  });
  if (front) {
    const at: Pt = front === "unten" ? [w / 2, h + 1.05] : [-1.05, h / 2];
    const from: Pt = front === "unten" ? [w / 2, h + 2] : [-2, h / 2];
    const to: Pt = front === "unten" ? [w / 2, h + 0.3] : [-0.3, h / 2];
    items.push({ k: "segment", from: rpt(from), to: rpt(to), arrow: true, color: "coral" });
    items.push({ k: "text", at: rpt(at), text: "vorn" });
  }
  const shifted = items.map((it) => shiftItemXY(it, 1.8, 1.8));
  return { content: fig(w + 4, h + 4, shifted, false), right: names[order.findIndex((l) => l.ok)], msgs: order.map((l) => l.msg) };
}
function shiftItemXY(it: FigureItem, dx: number, dy: number): FigureItem {
  const s = (p: Pt): Pt => rpt([p[0] + dx, p[1] + dy]);
  if (it.k === "segment") return { ...it, from: s(it.from), to: s(it.to) };
  if (it.k === "polygon") return { ...it, points: it.points.map(s) };
  if (it.k === "text" || it.k === "point") return { ...it, at: s(it.at) };
  if (it.k === "angle") return { ...it, at: s(it.at), a: s(it.a), b: s(it.b) };
  if (it.k === "circle") return { ...it, center: s(it.center) };
  return it;
}

/** Körper im Kavalier-Schrägbild (Vorderfläche unverzerrt) mit Markierung „vorn“ */
function frontDrawing(body: Body, planes: Plane3[]): Content {
  setKavalier(true);
  const depth = body.b ?? body.a!;
  const d = bodyDrawing(body, planes, 2, 0.8, [{ at: [0, -depth / 2, 0], text: "vorn", off: [0, planes.length ? 2.8 : 1.3] }]);
  setKavalier(false);
  return fig(d.w, d.h + 1, d.items, false);
}

function ebenensymAnsicht(level: Level, rng: Rng): Draft {
  const hint = "Schau von vorn auf E: Siehst du eine Fläche oder eine Kante? Prüfe dann oben und rechts.";
  const viewsExpl = (k: string) => {
    const flat = [0, 1, 2].filter((i) => !lineViews[k].includes(i)).map((i) => VIEWS[i]);
    return `Als Gerade erscheint die Ebene ${list(lineViews[k].map((i) => VIEWS[i]))}. ${flat.length ? `${flat[0][0].toUpperCase() + list(flat).slice(1)} sieht man sie als Fläche.` : ""}`;
  };
  const note = "Die Vorderseite ist mit „vorn“ markiert.";
  const viewCards = (node: Content): Content => withCards(node, (_o, _i, correct) => correct
    ? "In einer weiteren Ansicht schaust du genau an der Ebene entlang: Dort erscheint sie als Gerade. Prüfe die Ansichten, die du nicht angekreuzt hast."
    : "In dieser Ansicht schaust du auf die Ebene, nicht an ihr entlang: Sie erscheint als Fläche.",
    (_o, _i, correct) => correct
      ? { why: "In dieser Ansicht blickst du genau an der Ebene entlang.", tag: "Ansicht gefunden", next: "Prüfe noch die übrigen Ansichten.", row: 1 }
      : { why: "In dieser Ansicht schaust du auf die Ebene, sie erscheint als Fläche.", tag: "Ansicht geprüft", next: "Prüfe, ob du genau an der Ebene entlang schaust.", row: 1 });
  if (level === 3) {
    const kind = pick(rng, ["Haus", "Quader", "Säule"] as Body["kind"][]);
    const body = fixHaus(randomBody(rng, kind), true);
    const kinds: PlaneKind[] = kind === "Haus" ? shuffle(rng, ["x", "y"] as PlaneKind[]) : kind === "Säule" ? shuffle(rng, [pick(rng, ["x", "y", "z"] as PlaneKind[]), "diag"] as PlaneKind[]) : sample(rng, ["x", "y", "z"] as PlaneKind[], 2);
    const planes = kinds.map((k, i) => ({ ...planeFor(body, k).plane, label: i === 0 ? "E₁" : "E₂", color: (i === 0 ? "accent" : "coral") as "accent" | "coral" }));
    const figure = frontDrawing(body, planes);
    return {
      steps: kinds.map((k, i) => ({ ...step(`In welchen Ansichten erscheint die Symmetrieebene ${i === 0 ? "E₁" : "E₂"} als Gerade? Wähle alle aus.${i === 0 ? " " + note : ""}`,
        [figure, viewCards(inOrder(VIEWS, lineViews[k].map((j) => VIEWS[j])))], hint, viewsExpl(k)),
        hintRetry: "Schau genau an der Ebene entlang: Siehst du ihre Kante oder ihre Fläche? Prüfe das für jede der drei Ansichten.",
        worked: [
          { title: "Blickrichtung", text: "Die Ebene erscheint als Gerade, wenn man genau an ihr entlang schaut – wie eine Glasscheibe von der Kante her." },
          { title: "Ansichten", text: `An der Ebene entlang schaut man ${list(lineViews[k].map((j) => VIEWS[j]))}; in den übrigen Ansichten erscheint sie als Fläche.` },
          { title: "Skizze", text: "Körper mit der Ebene.", show: [figure] },
        ] })),
    };
  }
  for (let attempt = 0; attempt < 100; attempt++) {
    let figure: Content;
    let k: PlaneKind;
    let viewOutline: FigureItem[] = [];
    let vw = 0, vh = 0, viewIdx: number;
    if (level === 1) {
      const sq = rng() < 0.35;
      const body = randomBody(rng, sq ? "Säule" : "Quader");
      k = pick(rng, (sq ? ["x", "y", "z", "diag"] : ["x", "y", "z"]) as PlaneKind[]);
      figure = frontDrawing(body, [{ ...planeFor(body, k).plane, label: "E" }]);
      viewIdx = pick(rng, lineViews[k]);
      const dims = viewIdx === 0 ? [body.a!, body.c!] : viewIdx === 1 ? [body.a!, body.b!] : [body.b!, body.c!];
      vw = dims[0] * 2; vh = dims[1] * 2;
      viewOutline = [{ k: "polygon", points: rectPts(0, 0, vw, vh), fill: true }];
    } else {
      // Würfelgebäude, symmetrisch zu x = W/2 oder y = D/2
      const W = randInt(rng, 2, 4), D = randInt(rng, 2, 3);
      k = pick(rng, ["x", "y"] as PlaneKind[]);
      const hts: number[][] = [];
      for (let x = 0; x < W; x++) { hts.push([]); for (let y = 0; y < D; y++) hts[x].push(randInt(rng, 1, 3)); }
      for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) { if (k === "x") hts[W - 1 - x][y] = hts[x][y]; else hts[x][D - 1 - y] = hts[x][y]; }
      const cells: V3[] = [];
      for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) for (let z = 0; z < hts[x][y]; z++) cells.push([x, y, z]);
      const maxH = Math.max(...hts.flat());
      if (new Set(hts.flat()).size < 2) continue;
      const m = 0.4;
      const pl: V3[] = k === "x" ? [[W / 2, -m, -m], [W / 2, D + m, -m], [W / 2, D + m, maxH + m], [W / 2, -m, maxH + m]] : [[-m, D / 2, -m], [W + m, D / 2, -m], [W + m, D / 2, maxH + m], [-m, D / 2, maxH + m]];
      const d = buildingDrawing(cells, { pts: pl, label: "E" }, voxelOccluded, 2, 0.8, [{ at: [W / 2, 0, 0], text: "vorn", off: [0, 2.2] }]);
      figure = fig(d.w, d.h + 1, d.items, false);
      viewIdx = pick(rng, lineViews[k]);
      const v = views(cells);
      const vc = viewIdx === 0 ? v.front : viewIdx === 1 ? v.top : v.right;
      const vi = viewItems(vc, 2);
      viewOutline = vi.items; vw = vi.w; vh = vi.h;
    }
    // Linie in der Ansicht: x-Ebene → senkrecht in vorn/oben; y-Ebene → waagerecht oben, senkrecht rechts; z-Ebene → waagerecht; Diagonale → schräg von oben
    const dirOf = () => (k === "diag" ? "diagonal" : k === "x" || (k === "y" && viewIdx === 2) ? "senkrecht" : "waagerecht") as "diagonal" | "senkrecht" | "waagerecht";
    const frontOf = () => (viewIdx === 2 ? "links" : "unten") as "unten" | "links";
    let view = viewWithLines(rng, viewOutline, vw, vh, dirOf(), frontOf());
    // Variante ganz am Ende der bisherigen Zufallsaufrufe: Körper mit waagerechter Ebene – dann ist „von oben“ nicht immer dabei
    if (level === 2 && rng() < 0.45) {
      const sq = rng() < 0.5;
      const body = randomBody(rng, sq ? "Säule" : "Quader");
      k = pick(rng, (sq ? ["z", "z", "x", "y", "diag"] : ["z", "z", "x", "y"]) as PlaneKind[]);
      figure = frontDrawing(body, [{ ...planeFor(body, k).plane, label: "E" }]);
      viewIdx = pick(rng, lineViews[k]);
      const dims = viewIdx === 0 ? [body.a!, body.c!] : viewIdx === 1 ? [body.a!, body.b!] : [body.b!, body.c!];
      vw = dims[0] * 2; vh = dims[1] * 2;
      viewOutline = [{ k: "polygon", points: rectPts(0, 0, vw, vh), fill: true }];
      view = viewWithLines(rng, viewOutline, vw, vh, dirOf(), frontOf());
    }
    const workedViews: WorkedLine[] = [
      { title: "Blickrichtung", text: "Die Ebene erscheint als Gerade, wenn man genau an ihr entlang schaut – wie eine Glasscheibe von der Kante her." },
      { title: "Ansichten", text: `An der Ebene entlang schaut man ${list(lineViews[k].map((j) => VIEWS[j]))}; in den übrigen Ansichten erscheint sie als Fläche.` },
      { title: "Skizze", text: "Körper mit der Ebene E.", show: [figure] },
    ];
    const dirWord = dirOf() === "senkrecht" ? "senkrecht von oben nach unten" : dirOf() === "waagerecht" ? "waagerecht von links nach rechts" : "schräg von einer Ecke zur anderen";
    const workedLine: WorkedLine[] = [
      { title: "Richtung", text: `In dieser Ansicht verläuft die Ebene E ${dirWord}.` },
      { title: "Linien prüfen", text: `Linie ${view.right} verläuft genau durch die Mitte und in dieser Richtung; die anderen Linien passen nicht zur Lage von E.` },
      { title: "Ergebnis", text: `Linie ${view.right} zeigt die Symmetrieebene E.` },
      { title: "Skizze", text: "Ansicht mit den drei Linien.", show: [view.content] },
    ];
    return {
      steps: [
        { ...step(`In welchen Ansichten erscheint die Symmetrieebene E als Gerade? Wähle alle aus. ${note}`, [figure, viewCards(inOrder(VIEWS, lineViews[k].map((j) => VIEWS[j])))], hint, viewsExpl(k)), hintRetry: "Schau genau an der Ebene entlang: Siehst du ihre Kante oder ihre Fläche? Prüfe das für jede der drei Ansichten.", worked: workedViews },
        { ...step(`So sieht der Körper ${VIEWS[viewIdx]} aus. Welche Linie zeigt die Symmetrieebene E?`, [figure, view.content, withCards(inOrder(["a", "b", "c"], [view.right], false), (_o, i) => view.msgs[i],
          (_o, i) => i === ["a", "b", "c"].indexOf(view.right)
            ? { why: "Diese Linie verläuft in der Ansicht genau wie die Ebene E.", tag: "Linie gefunden", next: "Vergleiche die Richtung mit der Lage der Ebene.", row: 1 }
            : { why: view.msgs[i], tag: "Linie geprüft", next: "Vergleiche Richtung und Lage der Linie mit der Ebene E.", row: 1 })],
          "Vergleiche die 3 Linien a, b und c mit der Lage von E: Welche verläuft durch die Mitte?", `Linie ${view.right}: Sie verläuft in der Ansicht genau so wie die Ebene E.`), hintRetry: "Prüfe bei jeder Linie zwei Dinge: die Richtung und ob sie durch die Mitte geht. Eine Linie muss beides erfüllen.", worked: workedLine },
      ],
    };
  }
  throw new Error("ebenensym-ansicht");
}

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });

export const f6SymmetrieBlocks: BlockDef[] = completeF6Blocks([
  block("achsensym-erkennen", [1, 2, 3], achsensymErkennen),
  block("achsensym-achsen-anzahl", [1, 2, 3], achsenAnzahl),
  block("achsensym-achse-waehlen", [1, 2, 3], achseWaehlen),
  block("achsenspiegelung-punkt", [1, 2, 3], achsenspiegelungPunkt),
  block("achsenspiegelung-koordinaten", [1, 2, 3], achsenspiegelungKoord),
  block("achsensym-ergaenzen", [1, 2, 3], achsensymErgaenzen),
  block("achsenspiegelung-eigenschaften", [1, 2, 3], spiegelEigenschaften),
  block("achsenspiegelung-zweifach", [1, 2, 3], zweifach),
  block("mittelsenkrechte-punkte", [1, 2, 3], mittelsenkrechte),
  block("konstruktion-schritte-ordnen", [1, 2, 3], schritteOrdnen),
  block("winkelhalbierende-bestimmen", [1, 2, 3], winkelhalbierende),
  block("punktsym-erkennen", [1, 2, 3], punktsymErkennen),
  block("punktsym-zentrum", [1, 2, 3], punktsymZentrum),
  block("punktspiegelung-punkt", [1, 2, 3], punktspiegelungPunkt),
  block("punktspiegelung-koordinaten", [1, 2, 3], punktspiegelungKoord),
  block("punktsym-ergaenzen", [1, 2, 3], punktsymErgaenzen),
  block("punktsym-aussagen", [1, 2, 3], punktsymAussagen),
  block("drehsym-erkennen", [1, 2, 3], drehsymErkennen),
  block("drehsym-drehwinkel", [1, 2, 3], drehwinkel),
  block("drehung-gitter", [1, 2, 3], drehungGitter),
  block("abbildung-erkennen", [1, 2, 3], abbildungErkennen),
  block("drehsym-ergaenzen", [1, 2, 3], drehsymErgaenzen),
  block("drehsym-aussagen", [1, 2, 3], drehsymAussagen),
  block("ebenensym-erkennen", [1, 2, 3], ebenensymErkennen),
  block("ebenensym-anzahl", [1, 2, 3], ebenensymAnzahl),
  block("ebenensym-schnittflaeche", [1, 2, 3], ebenensymSchnitt),
  block("ebenensym-ansicht", [1, 2, 3], ebenensymAnsicht),
]);
