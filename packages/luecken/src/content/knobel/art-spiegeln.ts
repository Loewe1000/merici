// Brettart „spiegeln“: ein Buchstabe auf einer Karte (2 × 2 Kästchen) klappt an gelegten Achsen um und soll genau auf dem Umriss landen.
// Achse: ["x", k] senkrecht bei x = k, ["y", k] waagerecht bei y = k, ["-", k] schräg mit x − y = k, ["+", k] schräg mit x + y = k.
// Lage = [a, b, c, d]: aus (x | y) wird (ax + by | cx + dy), gemessen ab der Kartenmitte.
import { knobelArt } from "./arten";
import { gleicherPunkt, type Punkt } from "./ebene";
import { knobelRegel } from "./regeln";
import type { Zelle } from "./typen";

export type Achse = ["x" | "y" | "-" | "+", number];
export type Lagematrix = [number, number, number, number];
export interface SpiegelnBrett {
  art: "spiegeln"; buchstabe: "F" | "G" | "J" | "L" | "P" | "R"; groesse: number; start: Zelle; ziel: Zelle; lage: Lagematrix; hoechstens: number;
  /** auch Achsen wie Kästchendiagonalen */
  schraeg?: true;
  /** Kästchen (links unten), auf denen die Karte nicht liegen darf */
  teich?: Zelle[];
  /** Tipp 3 zeichnet diese Achse gestrichelt */
  tipp?: Achse;
}
export interface SpiegelnStand { art: "spiegeln"; achsen: Achse[] }
declare module "./typen" {
  interface BrettArten { spiegeln: SpiegelnBrett }
  interface StandArten { spiegeln: SpiegelnStand }
}

export interface Kartenlage { bei: Punkt; lage: Lagematrix }
const MATRIX: Record<Achse[0], Lagematrix> = { x: [-1, 0, 0, 1], y: [1, 0, 0, -1], "-": [0, 1, 1, 0], "+": [0, -1, -1, 0] };
const mal = ([a, b, c, d]: Lagematrix, [e, f, g, h]: Lagematrix): Lagematrix => [a * e + b * g || 0, a * f + b * h || 0, c * e + d * g || 0, c * f + d * h || 0];
export const spiegele = ([art, k]: Achse, [x, y]: Punkt): Punkt => (art === "x" ? [2 * k - x, y] : art === "y" ? [x, 2 * k - y] : art === "-" ? [y + k, x - k] : [k - y, k - x]);
export const START_LAGE: Lagematrix = [1, 0, 0, 1];
/** Warum darf die Karte dort nicht liegen? null = sie darf */
export function kartenHindernis(brett: SpiegelnBrett, [x, y]: Punkt): "rand" | "teich" | null {
  if (x < 1 || y < 1 || x > brett.groesse - 1 || y > brett.groesse - 1) return "rand";
  return brett.teich?.some(([a, b]) => a >= x - 1 && a <= x && b >= y - 1 && b <= y) ? "teich" : null;
}
/** Alle Stationen: Start, dann nach jeder Achse */
export function spiegelWeg(brett: SpiegelnBrett, achsen: readonly Achse[]): Kartenlage[] {
  const weg: Kartenlage[] = [{ bei: brett.start, lage: START_LAGE }];
  for (const a of achsen) { const l = weg.at(-1)!; weg.push({ bei: spiegele(a, l.bei), lage: mal(MATRIX[a[0]], l.lage) }); }
  return weg;
}
/** Achse durch zwei Gitterpunkte; liegt der zweite schief, zählt die nächste erlaubte Richtung */
export function achseDurch(von: Punkt, nach: Punkt, schraeg: boolean): Achse | null {
  const dx = nach[0] - von[0], dy = nach[1] - von[1];
  if (!dx && !dy) return null;
  const w = (Math.atan2(dy, dx) * 180) / Math.PI, r = ((Math.round(w / (schraeg ? 45 : 90)) * (schraeg ? 45 : 90)) % 180 + 180) % 180;
  return r === 0 ? ["y", von[1]] : r === 90 ? ["x", von[0]] : r === 45 ? ["-", von[0] - von[1]] : ["+", von[0] + von[1]];
}
/** Anfang und Ende der Achse am Rand des Feldes */
export function achsenEnden([art, k]: Achse, g: number): [Punkt, Punkt] {
  if (art === "x") return [[k, 0], [k, g]];
  if (art === "y") return [[0, k], [g, k]];
  return art === "-" ? [[Math.max(0, k), Math.max(0, -k)], [Math.min(g, g + k), Math.min(g, g - k)]] : [[Math.max(0, k - g), Math.min(g, k)], [Math.min(g, k), Math.max(0, k - g)]];
}
export const achsenText = ([art, k]: Achse): string => (art === "x" ? `senkrecht bei x = ${k}` : art === "y" ? `waagerecht bei y = ${k}` : `schräg ${art === "-" ? "steigend" : "fallend"} durch ${achsenEnden([art, k], 8).map(([x, y]) => `(${x} | ${y})`).join(" und ")}`);
const lageGleich = (a: Lagematrix, b: Lagematrix) => a.every((x, i) => x === b[i]);

const zelle = (p: readonly number[]) => `(${p[0]} | ${p[1]})`;
knobelArt("spiegeln", {
  leer: () => ({ art: "spiegeln", achsen: [] }),
  istStand: (w) => Array.isArray(w.achsen) && w.achsen.length <= 8 && w.achsen.every((a) => Array.isArray(a) && a.length === 2 && ["x", "y", "-", "+"].includes(a[0]) && Number.isInteger(a[1]) && Math.abs(a[1]) <= 40),
  passt: (brett, s) => s.achsen.length <= brett.hoechstens && s.achsen.every((a) => brett.schraeg || a[0] === "x" || a[0] === "y") && spiegelWeg(brett, s.achsen).every((l) => !kartenHindernis(brett, l.bei)),
  fehlt: (_, s) => (s.achsen.length ? null : "Lege zuerst eine Achse."),
  brettText: (brett) => `Feld ${brett.groesse} mal ${brett.groesse}. Der Buchstabe ${brett.buchstabe} liegt mit der Mitte bei ${zelle(brett.start)}, der Umriss bei ${zelle(brett.ziel)}, Lage des Umrisses als Matrix ${brett.lage.join(", ")}.${brett.teich?.length ? ` Teich auf den Kästchen ${brett.teich.map(zelle).join(", ")}.` : ""} Höchstens ${brett.hoechstens} Achsen, ${brett.schraeg ? "waagerecht, senkrecht oder schräg" : "waagerecht oder senkrecht"}.`,
  standText: (_, s) => s.achsen.map((a) => `Achse ${achsenText(a)}`).join("; ") || "leer",
  nachbarn: (_, l) => [{ ...l, achsen: l.achsen.slice(0, -1) }],
  teile: (s) => s.achsen.map(String),
});

knobelRegel("spiegeln.liegt", (v) => {
  const brett = v.brett as unknown as SpiegelnBrett, l = spiegelWeg(brett, (v.stand as unknown as SpiegelnStand).achsen).at(-1)!, platz = gleicherPunkt(l.bei, brett.ziel), lage = lageGleich(l.lage, brett.lage);
  return platz && lage ? null : platz ? "Der Buchstabe ist am richtigen Platz, liegt aber anders als der Umriss." : lage ? "Der Buchstabe liegt richtig herum, aber noch nicht auf dem Umriss." : "Der Buchstabe liegt noch nicht auf dem Umriss.";
});
