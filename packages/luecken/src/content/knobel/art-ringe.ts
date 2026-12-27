// Brettart „ringe“: Ringe hängen an einer waagerechten Stange, die auf jede Höhe rutschen kann, nur nicht auf die x-Achse. Gesetzt werden die Nullstellen.
import { knobelArt } from "./arten";
import { gross, istStellen, produkt, RAND, stellenDaneben } from "./nullstellen";
import { liste, zahl } from "./profil";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface RingeBrett { art: "ringe"; /** Stellen der Ringe, aufsteigend */ ringe: number[]; /** so viele Nullstellen insgesamt */ anzahl: number; /** diese steht schon da */ fest?: number }
/** ohne die feste */
export interface RingeStand { art: "ringe"; nullstellen: number[] }
declare module "./typen" {
  interface BrettArten { ringe: RingeBrett }
  interface StandArten { ringe: RingeStand }
}
export const frei = (b: RingeBrett): number => b.anzahl - (b.fest === undefined ? 0 : 1);
export const alleStellen = (b: RingeBrett, s: RingeStand): number[] => [...(b.fest === undefined ? [] : [b.fest]), ...s.nullstellen];
export const ringHoehen = (b: RingeBrett, s: RingeStand): number[] => b.ringe.map((x) => produkt(alleStellen(b, s), x));
const WORT = ["keine", "eine", "zwei", "drei", "vier"];

knobelArt("ringe", {
  leer: () => ({ art: "ringe", nullstellen: [] }),
  istStand: (w) => istStellen(w.nullstellen, 4),
  passt: (b, s) => s.nullstellen.length <= frei(b),
  fehlt: (b, s) => { const n = frei(b) - s.nullstellen.length; return n ? `Es ${n === 1 ? "fehlt" : "fehlen"} noch ${WORT[n]} ${n === 1 ? "Nullstelle" : "Nullstellen"}.` : null; },
  brettText: (b) => `x-Achse von ${zahl(-RAND)} bis ${RAND}. Ringe an einer waagerechten Stange bei ${liste(b.ringe)}. Gesucht: ${b.anzahl} ganze Nullstellen${b.fest === undefined ? "" : `, eine davon ist ${zahl(b.fest)}`}, sodass f(x) an allen Ringstellen denselben Wert hat, nicht 0.`,
  standText: (_, s) => [...s.nullstellen].sort((a, b) => a - b).map(zahl).join(", ") || "leer",
  nachbarn: (_, l) => stellenDaneben(l.nullstellen).map((nullstellen) => ({ ...l, nullstellen })),
  teile: (s) => s.nullstellen,
  maengel: (b) => (b.ringe.every((x) => Math.abs(x) <= RAND) && new Set(b.ringe).size === b.ringe.length ? [] : ["Ringe: Die Ringstellen sind verschieden und liegen auf der Achse."]),
});
knobelRegel("ringe.durch", (v: Versuch) => {
  const h = ringHoehen(v.brett as Brett as RingeBrett, v.stand as RingeStand);
  if (h.every((x) => x === 0)) return "So läge die Stange genau auf der x-Achse. Dort darf sie nicht hin.";
  return h.every((x) => x === h[0]) ? null : `Höhen an den Ringstellen: ${liste(h.map(gross))}. Es soll überall dieselbe sein.`;
});
/** so weit muss der Graph geschoben werden, bis die Stange auf der x-Achse liegt */
knobelMessung("ringe.weit", (v) => gross(Math.abs(ringHoehen(v.brett as Brett as RingeBrett, v.stand as RingeStand)[0])));
knobelRegel("ringe.unten", (v) => (ringHoehen(v.brett as Brett as RingeBrett, v.stand as RingeStand)[0] < 0 ? null : "Die Stange hängt über der x-Achse."));
