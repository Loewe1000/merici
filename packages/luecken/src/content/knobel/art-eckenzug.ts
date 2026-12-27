// Brettart „eckenzug“: ein Viereck auf einem Punktegitter, dessen Ecken man einzeln versetzt. Nach jedem Zug muss es eine Symmetrieachse haben
// (halb: oder nach einer halben Drehung gleich aussehen); am Ende soll es auf dem Umriss liegen. Zug = [Nummer der Ecke, x, y].
import { knobelArt } from "./arten";
import { gleicherPunkt, type Punkt } from "./ebene";
import { knobelRegel } from "./regeln";
import type { Zelle } from "./typen";

export type Eckenzug = [ecke: number, x: number, y: number];
export interface EckenzugBrett {
  art: "eckenzug"; /** Gitter von 0 bis max */ max: number; start: Zelle[]; umriss: Zelle[]; zuege: number;
  /** auch die halbe Drehung zählt als symmetrisch */ halb?: true;
  /** Tipp 3 zeichnet diesen Zug als Pfeil */ tipp?: Eckenzug;
}
export interface EckenzugStand { art: "eckenzug"; zuege: Eckenzug[] }
declare module "./typen" {
  interface BrettArten { eckenzug: EckenzugBrett }
  interface StandArten { eckenzug: EckenzugStand }
}

const quadrat = (a: Punkt, b: Punkt) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
const kreuz = (a: Punkt, b: Punkt, c: Punkt) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const mitte = (a: Punkt, b: Punkt): Punkt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const schneiden = (a: Punkt, b: Punkt, c: Punkt, d: Punkt) => kreuz(a, b, c) * kreuz(a, b, d) < 0 && kreuz(c, d, a) * kreuz(c, d, b) < 0;
/** Symmetrieachsen als zwei Punkte darauf (nur für ein echtes Viereck) */
export function symmetrieachsen([a, b, c, d]: readonly Punkt[]): [Punkt, Punkt][] {
  const achsen: [Punkt, Punkt][] = [];
  if (quadrat(a, b) === quadrat(a, d) && quadrat(c, b) === quadrat(c, d)) achsen.push([a, c]);
  if (quadrat(b, a) === quadrat(b, c) && quadrat(d, a) === quadrat(d, c)) achsen.push([b, d]);
  if (quadrat(a, d) === quadrat(b, c) && quadrat(a, c) === quadrat(b, d)) achsen.push([mitte(a, b), mitte(c, d)]);
  if (quadrat(a, b) === quadrat(d, c) && quadrat(a, c) === quadrat(d, b)) achsen.push([mitte(a, d), mitte(b, c)]);
  return achsen;
}
/** Drehpunkt der halben Drehung (Parallelogramm); null = keiner */
export const drehpunkt = ([a, b, c, d]: readonly Punkt[]): Punkt | null => (gleicherPunkt(mitte(a, c), mitte(b, d)) ? mitte(a, c) : null);
/** Warum geht dieses Viereck nicht? null = es ist erlaubt */
export function viereckHindernis(ecken: readonly Punkt[], halb = false): string | null {
  const [a, b, c, d] = ecken;
  if ([kreuz(a, b, c), kreuz(b, c, d), kreuz(c, d, a), kreuz(d, a, b)].some((k) => k === 0)) return "Drei Ecken liegen auf einer Linie. Das ist kein Viereck.";
  if (schneiden(a, b, c, d) || schneiden(b, c, d, a)) return "Die Seiten kreuzen sich.";
  if (symmetrieachsen(ecken).length || (halb && drehpunkt(ecken))) return null;
  return halb ? "So ist das Viereck nicht symmetrisch." : "So hat das Viereck keine Symmetrieachse.";
}
/** Alle Stationen: Start, dann nach jedem Zug */
export function eckenWeg(brett: EckenzugBrett, zuege: readonly Eckenzug[]): Zelle[][] {
  const weg: Zelle[][] = [brett.start];
  for (const [i, x, y] of zuege) weg.push(weg.at(-1)!.map((p, k) => (k === i ? [x, y] : p)));
  return weg;
}
export const aufUmriss = (brett: EckenzugBrett, ecken: readonly Punkt[]): boolean => {
  const n = brett.umriss.length, i = brett.umriss.findIndex((p) => gleicherPunkt(p, ecken[0]));
  return i >= 0 && [1, -1].some((um) => ecken.every((p, k) => gleicherPunkt(p, brett.umriss[(i + um * k + n * 4) % n])));
};

const zelle = (p: readonly number[]) => `(${p[0]} | ${p[1]})`;
knobelArt("eckenzug", {
  leer: () => ({ art: "eckenzug", zuege: [] }),
  istStand: (w) => Array.isArray(w.zuege) && w.zuege.length <= 12 && w.zuege.every((z) => Array.isArray(z) && z.length === 3 && z.every((n) => Number.isInteger(n) && n >= 0 && n <= 20)),
  passt: (brett, s) => s.zuege.length <= brett.zuege && s.zuege.every(([i, x, y]) => i < 4 && x <= brett.max && y <= brett.max) && eckenWeg(brett, s.zuege).every((e) => viereckHindernis(e, brett.halb) === null),
  fehlt: (_, s) => (s.zuege.length ? null : "Versetze zuerst eine Ecke."),
  brettText: (brett) => `Gitter mit ${brett.max + 1} mal ${brett.max + 1} Punkten. Viereck ${brett.start.map(zelle).join(", ")}, Umriss ${brett.umriss.map(zelle).join(", ")}. ${brett.zuege} Züge; jeder versetzt eine Ecke, und das Viereck muss danach eine Symmetrieachse haben${brett.halb ? " oder nach einer halben Drehung gleich aussehen" : ""}.`,
  standText: (brett, s) => { const weg = eckenWeg(brett, s.zuege); return s.zuege.map(([i, x, y], k) => `${zelle(weg[k][i])} nach ${zelle([x, y])}`).join("; ") || "leer"; },
  nachbarn: (_, l) => [{ ...l, zuege: l.zuege.slice(0, -1) }],
  teile: (s) => s.zuege.map(String),
  maengel: (brett) => (viereckHindernis(brett.start, brett.halb) ? ["Eckenzug: Das Viereck am Anfang ist nicht erlaubt."] : []),
});

knobelRegel("eckenzug.amZiel", (v) => {
  const brett = v.brett as EckenzugBrett, { zuege } = v.stand as EckenzugStand;
  if (aufUmriss(brett, eckenWeg(brett, zuege).at(-1)!)) return null;
  return zuege.length < brett.zuege ? "Das Viereck liegt noch nicht auf dem Umriss." : `${brett.zuege} Züge sind gemacht. Das Viereck liegt noch nicht auf dem Umriss.`;
});
