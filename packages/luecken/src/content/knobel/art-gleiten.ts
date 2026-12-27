// Brettart „gleiten“: Parabeln y = ±1/4 (x − d)² + e am Scheitel verschieben, bis jede feste Gerade y = mx + n von mindestens einer berührt wird.
// Berühren wird ganzzahlig geprüft: nach oben offen e = md + n + m², nach unten offen e = md + n − m². Feld: x von −8 bis 8, y von −6 bis 8.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface GleitenBrett { art: "gleiten"; /** 1 = nach oben offen, −1 = nach unten */ parabeln: (1 | -1)[]; geraden: [m: number, n: number][]; start: Zelle[] }
export interface GleitenStand { art: "gleiten"; scheitel: Zelle[] }
declare module "./typen" {
  interface BrettArten { gleiten: GleitenBrett }
  interface StandArten { gleiten: GleitenStand }
}

export const FELD = { xMin: -8, xMax: 8, yMin: -6, yMax: 8 } as const;
export const beruehrt = (offen: number, [d, e]: readonly number[], [m, n]: readonly number[]): boolean => e === m * d + n + offen * m * m;
/** x des Berührpunkts */
export const beruehrX = (offen: number, d: number, m: number): number => d + offen * 2 * m;
/** Nummer der ersten Geraden ohne Berührung; −1 = keine */
export const ersteLeere = (b: GleitenBrett, s: GleitenStand): number => b.geraden.findIndex((g) => !b.parabeln.some((o, i) => beruehrt(o, s.scheitel[i], g)));
const plus = (n: number) => (n === 0 ? "" : ` ${n < 0 ? "−" : "+"} ${formatNumber(Math.abs(n))}`);
/** „y = −1/4(x + 4)² + 1“ */
export const gleitTerm = (offen: number, [d, e]: readonly number[]): string => `y = ${offen < 0 ? "−" : ""}1/4${d ? `(x${plus(-d)})²` : " x²"}${plus(e)}`;
/** „y = −2x + 6“ */
export const geradenTerm = ([m, n]: readonly number[]): string => (m === 0 ? `y = ${formatNumber(n)}` : `y = ${m < 0 ? "−" : ""}${Math.abs(m) === 1 ? "" : Math.abs(m)}x${plus(n)}`);
const ort = (p: readonly number[]) => `(${formatNumber(p[0])} | ${formatNumber(p[1])})`;
export const gleitPasst = ([d, e]: readonly number[]): boolean => d >= FELD.xMin && d <= FELD.xMax && e >= FELD.yMin && e <= FELD.yMax;

knobelArt("gleiten", {
  leer: (b) => ({ art: "gleiten", scheitel: b.start }),
  istStand: (w) => Array.isArray(w.scheitel) && w.scheitel.length <= 4 && w.scheitel.every((p) => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isInteger(n) && Math.abs(n) <= 8)),
  passt: (b, s) => s.scheitel.length === b.parabeln.length && s.scheitel.every(gleitPasst),
  fehlt: (b, s) => (s.scheitel.every((p, i) => p.join() === b.start[i].join()) ? "Schieb zuerst eine Parabel an ihrem Scheitel." : null),
  brettText: (b) => `Achsenkreuz mit x von −8 bis 8 und y von −6 bis 8. Feste Geraden: ${b.geraden.map(geradenTerm).join("; ")}. Parabeln zum Verschieben: ${b.parabeln.map((o, i) => `${o > 0 ? "nach oben" : "nach unten"} offen, y = ${o > 0 ? "" : "−"}1/4(x − d)² + e, Scheitel am Anfang bei ${ort(b.start[i])}`).join("; ")}.`,
  standText: (_, s) => `Scheitel ${s.scheitel.map(ort).join(", ")}`,
  nachbarn: (_, l) => l.scheitel.flatMap(([d, e], i) => [[d + 1, e], [d - 1, e], [d, e + 1], [d, e - 1]].filter(gleitPasst).map((p) => ({ ...l, scheitel: l.scheitel.map((q, j) => (j === i ? (p as Zelle) : q)) }))),
  teile: (s) => s.scheitel.map(ort),
});

/** Jede Gerade wird von mindestens einer Parabel berührt; stellen = Nummer der ersten, die leer ausgeht */
knobelRegel("gleiten.alle", (v: Versuch) => {
  const nr = ersteLeere(v.brett as Brett as GleitenBrett, v.stand as GleitenStand);
  return nr < 0 ? null : { text: "Die rote, gestrichelte Gerade wird noch von keiner Parabel berührt.", stellen: [[nr]] };
});
