// Brettart „dreieck“: ein Dreieck mit ganzen Gradzahlen, das man von einer Ecke aus zur Gegenseite zerschneidet, danach die Teile weiter.
// Gerechnet wird nur mit ganzen Grad; die Lage der Ecken dient der Zeichnung. Schnitt = [Teil, Ecke, Grad]: Der Winkel an der Ecke wird geteilt in
// „Grad“ (zur nächsten Ecke des Teils hin) und den Rest. Das Teil mit „Grad“ behält die Nummer, das andere kommt hinten an.
import { knobelArt } from "./arten";
import type { Punkt } from "./ebene";
import { knobelRegel } from "./regeln";

export type Dreiecksschnitt = [teil: number, ecke: number, grad: number];
export interface DreieckBrett { art: "dreieck"; /** Winkel an A (links), B (rechts) und C (oben) */ winkel: [number, number, number]; hoechstens: number }
export interface DreieckStand { art: "dreieck"; schnitte: Dreiecksschnitt[] }
declare module "./typen" {
  interface BrettArten { dreieck: DreieckBrett }
  interface StandArten { dreieck: DreieckStand }
}

export interface Dreiecksteil { winkel: [number, number, number]; ecken: [Punkt, Punkt, Punkt] }
const sin = (grad: number) => Math.sin((grad * Math.PI) / 180);
/** Dreieck mit der Grundseite AB der Länge 1 */
export function ganzesDreieck([a, b, c]: DreieckBrett["winkel"]): Dreiecksteil {
  const ac = sin(b) / sin(c);
  return { winkel: [a, b, c], ecken: [[0, 0], [1, 0], [ac * Math.cos((a * Math.PI) / 180), ac * sin(a)]] };
}
/** Größte Gradzahl, die an dieser Ecke noch zwei echte Teile lässt; kleinste ist 1 */
export const passtSchnitt = (t: Dreiecksteil | undefined, ecke: number, grad: number): boolean => !!t && Number.isInteger(grad) && ecke >= 0 && ecke < 3 && grad >= 1 && grad < t.winkel[ecke];
export function teileDreieck(t: Dreiecksteil, ecke: number, grad: number): [Dreiecksteil, Dreiecksteil] {
  const q = (ecke + 1) % 3, r = (ecke + 2) % 3, P = t.ecken[ecke], Q = t.ecken[q], R = t.ecken[r], b = t.winkel[q], c = t.winkel[r], rest = t.winkel[ecke] - grad;
  const weit = (Math.hypot(Q[0] - P[0], Q[1] - P[1]) * sin(grad)) / sin(180 - b - grad) / Math.hypot(R[0] - Q[0], R[1] - Q[1]);
  const D: Punkt = [Q[0] + (R[0] - Q[0]) * weit, Q[1] + (R[1] - Q[1]) * weit];
  return [{ winkel: [grad, b, 180 - b - grad], ecken: [P, Q, D] }, { winkel: [rest, 180 - c - rest, c], ecken: [P, D, R] }];
}
/** alle Teile nach diesen Schnitten; null = ein Schnitt geht nicht */
export function dreiecksteile(brett: DreieckBrett, schnitte: readonly Dreiecksschnitt[]): Dreiecksteil[] | null {
  const teile = [ganzesDreieck(brett.winkel)];
  for (const [i, ecke, grad] of schnitte) {
    if (!passtSchnitt(teile[i], ecke, grad)) return null;
    const [eins, zwei] = teileDreieck(teile[i], ecke, grad);
    teile[i] = eins;
    teile.push(zwei);
  }
  return teile;
}
export const istGleichschenklig = ([a, b, c]: readonly number[]): boolean => a === b || b === c || a === c;

const grade = (w: readonly number[]) => `${w[0]}°, ${w[1]}° und ${w[2]}°`;
knobelArt("dreieck", {
  leer: () => ({ art: "dreieck", schnitte: [] }),
  istStand: (w) => Array.isArray(w.schnitte) && w.schnitte.length <= 8 && w.schnitte.every((s) => Array.isArray(s) && s.length === 3 && s.every((n) => Number.isInteger(n) && n >= 0 && n < 180)),
  passt: (brett, s) => s.schnitte.length <= brett.hoechstens && dreiecksteile(brett, s.schnitte) !== null,
  fehlt: (_, s) => (s.schnitte.length ? null : "Mach zuerst einen Schnitt."),
  brettText: (brett) => `Dreieck mit den Winkeln ${grade(brett.winkel)}. Höchstens ${brett.hoechstens} ${brett.hoechstens === 1 ? "Schnitt" : "Schnitte"}, jeder von einer Ecke eines Teils gerade zur Gegenseite, in ganzen Grad.`,
  standText: (brett, s) => (dreiecksteile(brett, s.schnitte) ?? []).map((t) => grade(t.winkel)).join("; "),
  nachbarn: (_, l) => l.schnitte.slice(-1).flatMap(([t, e, g]) => [1, -1].map((um) => ({ ...l, schnitte: [...l.schnitte.slice(0, -1), [t, e, g + um] as Dreiecksschnitt] }))),
  teile: (s) => s.schnitte.map(String),
});

/** Jedes Teil hat zwei gleich große Winkel; stellen = [[Nummer des Teils]] */
knobelRegel("dreieck.gleichschenklig", (v) => {
  const teile = dreiecksteile(v.brett as DreieckBrett, (v.stand as DreieckStand).schnitte)!, i = teile.findIndex((t) => !istGleichschenklig(t.winkel));
  return i < 0 ? null : { text: `Das Teil mit ${grade(teile[i].winkel)} ist nicht gleichschenklig.`, stellen: [[i]] };
});
