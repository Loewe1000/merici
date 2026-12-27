// Brettart „naegel“: Nagelbrett mit einem grauen Dreieck und einem festen Nagel. Zwei Ecken setzt man selbst, ein Band spannt das Dreieck.
import { knobelArt } from "./arten";
import { gleicherPunkt, type Punkt } from "./ebene";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface NaegelBrett {
  art: "naegel"; xMax: number; yMax: number; grau: Zelle[]; /** Nagel mit Ring: eine Ecke des eigenen Dreiecks */ fest: Zelle;
  /** eigenes Dreieck soll so oft so groß sein wie das graue */ mal: number;
}
export interface NaegelStand { art: "naegel"; ecken: Zelle[] }
declare module "./typen" {
  interface BrettArten { naegel: NaegelBrett }
  interface StandArten { naegel: NaegelStand }
}

const kreuz = (a: Punkt, b: Punkt, c: Punkt) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** doppelter Flächeninhalt */
export const doppelt = ([a, b, c]: readonly Punkt[]): number => Math.abs(kreuz(a, b, c));
/** Nägel echt innerhalb und unter dem Band */
export function naegelVon(brett: Pick<NaegelBrett, "xMax" | "yMax">, d: readonly Punkt[]): { innen: Zelle[]; rand: Zelle[] } {
  const innen: Zelle[] = [], rand: Zelle[] = [], um = Math.sign(kreuz(d[0], d[1], d[2]));
  if (um) for (let y = 0; y <= brett.yMax; y++) for (let x = 0; x <= brett.xMax; x++) {
    const k = [0, 1, 2].map((i) => um * kreuz(d[i], d[(i + 1) % 3], [x, y]));
    if (k.every((n) => n > 0)) innen.push([x, y]); else if (k.every((n) => n >= 0)) rand.push([x, y]);
  }
  return { innen, rand };
}
export const dreieckVon = (brett: NaegelBrett, s: NaegelStand): Zelle[] => [...s.ecken, brett.fest];
/** das eigene Dreieck, wenn es eins ist */
const eigenes = (v: Versuch): Zelle[] | null => { const d = dreieckVon(v.brett as Brett as NaegelBrett, v.stand as NaegelStand); return d.length === 3 && doppelt(d) > 0 ? d : null; };

const zelle = (p: readonly number[]) => `(${p[0]} | ${p[1]})`;
knobelArt("naegel", {
  leer: () => ({ art: "naegel", ecken: [] }),
  istStand: (w) => Array.isArray(w.ecken) && w.ecken.length <= 2 && w.ecken.every((p) => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isInteger(n) && n >= 0 && n <= 20)),
  passt: (b, s) => { const d = dreieckVon(b, s); return d.every(([x, y], i) => x <= b.xMax && y <= b.yMax && !d.slice(0, i).some((q) => gleicherPunkt(q, [x, y]))); },
  fehlt: (b, s) => (s.ecken.length < 2 ? `Dein Dreieck braucht noch ${s.ecken.length ? "eine Ecke" : "zwei Ecken"}.` : doppelt(dreieckVon(b, s)) ? null : "Das ist kein Dreieck."),
  brettText: (b) => `Nagelbrett von (0 | 0) bis (${b.xMax} | ${b.yMax}). Graues Dreieck ${b.grau.map(zelle).join(", ")}. Nagel mit Ring bei ${zelle(b.fest)}.`,
  standText: (_, s) => s.ecken.map(zelle).join(", ") || "leer",
  nachbarn: (b, l) => l.ecken.flatMap(([x, y], i) => [[1, 0], [-1, 0]].flatMap(([dx, dy]) => { const s: NaegelStand = { ...l, ecken: l.ecken.map((p, k): Zelle => (k === i ? [x + dx, y + dy] : p)) }, d = dreieckVon(b, s); return x + dx >= 0 && x + dx <= b.xMax && doppelt(d) ? [s] : []; })),
  teile: (s) => s.ecken.map(String),
});
knobelMessung("naegel.innen", (v) => { const d = eigenes(v); return d && naegelVon(v.brett as Brett as NaegelBrett, d).innen.length; });
knobelMessung("naegel.rand", (v) => { const d = eigenes(v); return d && naegelVon(v.brett as Brett as NaegelBrett, d).rand.length; });
/** Flächeninhalt = mal · Grau */
knobelRegel("naegel.groesse", (v) => {
  const b = v.brett as Brett as NaegelBrett, d = eigenes(v), ist = d ? doppelt(d) : 0, soll = b.mal * doppelt(b.grau);
  if (ist === soll) return null;
  return b.mal === 2 ? (ist < soll ? "Dein Dreieck ist noch nicht doppelt so groß wie das graue." : "Dein Dreieck ist mehr als doppelt so groß wie das graue.") : `Dein Dreieck ist ${ist < soll ? "kleiner" : "größer"} als das graue.`;
});
