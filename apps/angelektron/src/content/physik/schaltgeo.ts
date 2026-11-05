// Lage der Schaltzeichen im Raster (Format „schaltplan“): Klemmenpunkte, belegte Rasterpunkte, Leitungsverlauf.
// Rasterpunkte haben ganzzahlige Koordinaten (x nach rechts, y nach unten); ein Bauteil ist 2 Punkte lang. Reine Zahlenfunktionen (Node-testbar).
import type { SchaltArt, SchaltPlatz } from "../types";

export type Pkt = [number, number];

/** Zahl der Klemmen: Wechselschalter 3, Leitungsknoten 1, sonst 2 */
export const klemmenZahl = (art: SchaltArt): number => (art === "wechsler" ? 3 : art === "knoten" ? 1 : 2);

/** Klemmen bei Drehung 0 relativ zu Klemme 0 (Wechselschalter: Mitte links, oben rechts, unten rechts) */
const OFFSETS: Record<SchaltArt, Pkt[]> = {
  quelle: [[0, 0], [2, 0]], lampe: [[0, 0], [2, 0]], schalter: [[0, 0], [2, 0]], widerstand: [[0, 0], [2, 0]], motor: [[0, 0], [2, 0]],
  diode: [[0, 0], [2, 0]], led: [[0, 0], [2, 0]], strommesser: [[0, 0], [2, 0]], spannungsmesser: [[0, 0], [2, 0]],
  wechsler: [[0, 1], [2, 0], [2, 2]], knoten: [[0, 0]],
};
/** Mitte des Zeichens (Körper) relativ zu Klemme 0 */
const MITTE: Record<SchaltArt, Pkt> = { ...Object.fromEntries((Object.keys(OFFSETS) as SchaltArt[]).map((a) => [a, [1, 0] as Pkt])) as Record<SchaltArt, Pkt>, wechsler: [1, 1], knoten: [0, 0] };

/** Drehung eines Versatzes im Uhrzeigersinn (y zeigt nach unten): 90° macht aus (2, 0) den Punkt (0, 2) */
export function drehe(o: Pkt, dreh: number): Pkt {
  const k = ((dreh % 360) + 360) % 360;
  if (k === 90) return [-o[1], o[0]];
  if (k === 180) return [-o[0], -o[1]];
  if (k === 270) return [o[1], -o[0]];
  return [o[0], o[1]];
}

const plus = (p: Pkt, o: Pkt): Pkt => [p[0] + o[0], p[1] + o[1]];

/** Rasterpunkte der Klemmen */
export function klemmenPunkte(art: SchaltArt, platz: SchaltPlatz): Pkt[] {
  return OFFSETS[art].map((o) => plus([platz.x, platz.y], drehe(o, platz.dreh ?? 0)));
}
/** Mitte des Zeichens */
export function koerperMitte(art: SchaltArt, platz: SchaltPlatz): Pkt {
  return plus([platz.x, platz.y], drehe(MITTE[art], platz.dreh ?? 0));
}
/** Klemme 0 so, dass die Mitte des Zeichens bei `mitte` liegt (ganzzahlig, wenn mitte ganzzahlig ist) */
export function ankerFuerMitte(art: SchaltArt, mitte: Pkt, dreh: number): Pkt {
  const o = drehe(MITTE[art], dreh);
  return [mitte[0] - o[0], mitte[1] - o[1]];
}
/** Richtung, in der eine Leitung die Klemme verlässt (Einheitsvektor; Knoten: keine) */
export function klemmenAusgang(art: SchaltArt, klemme: number, dreh = 0): Pkt {
  if (art === "knoten") return [0, 0];
  const links = klemme === 0;
  return drehe([links ? -1 : 1, 0], dreh);
}

const key = (p: Pkt) => `${p[0]},${p[1]}`;
/** Belegte Rasterpunkte: Klemmen und Mitte des Zeichens */
export function belegtePunkte(art: SchaltArt, platz: SchaltPlatz): string[] {
  const ks = klemmenPunkte(art, platz).map(key);
  if (art === "knoten") return ks;
  const m = key(koerperMitte(art, platz));
  return ks.includes(m) ? ks : [...ks, m];
}

/** Leitungsverlauf zwischen zwei Rasterpunkten (rechtwinklig, mit einem Zwischenstück in der Mitte); `waagerecht` = die Leitung verlässt Punkt a waagerecht */
export function drahtPfad(a: Pkt, b: Pkt, waagerecht: boolean): Pkt[] {
  if (a[0] === b[0] || a[1] === b[1]) return [a, b];
  if (waagerecht) {
    const mx = (a[0] + b[0]) / 2;
    return [a, [mx, a[1]], [mx, b[1]], b];
  }
  const my = (a[1] + b[1]) / 2;
  return [a, [a[0], my], [b[0], my], b];
}

/** Abstand eines Punktes von einer Strecke */
export function abstandStrecke(p: Pkt, a: Pkt, b: Pkt): number {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}
