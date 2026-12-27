// Brettart „laserstrahl“: je Spalte ein Punkt. Der Strahl geht senkrecht zum Graphen und waagerecht zur Diagonalen, ein Punkt in Spalte a auf Höhe b schickt ihn
// also von Spalte a in Spalte b.
import { knobelArt } from "./arten";
import { type Fest, istHoehen, passenHoehen, teileHoehen } from "./profil";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface LaserstrahlBrett {
  art: "laserstrahl"; spalten: number;
  /** so weit darf sich die Höhe von Spalte zu Spalte höchstens ändern */
  schritt: number;
  /** feste Punkte, Spalten und Höhen ab 1 */
  naegel: Fest[];
  /** nach so vielen Runden ist jeder Strahl wieder da; "alle" = ein einziger Rundweg ab Spalte 1 durch alle Spalten */
  runden: 2 | 3 | "alle";
}
/** hoehen[0] gehört zu Spalte 1; null = noch kein Punkt */
export interface LaserstrahlStand { art: "laserstrahl"; hoehen: (number | null)[] }
declare module "./typen" {
  interface BrettArten { laserstrahl: LaserstrahlBrett }
  interface StandArten { laserstrahl: LaserstrahlStand }
}

/** Spalten eines Strahls aus Spalte a, so viele Runden lang (a zuerst); endet früher an einer Spalte ohne Punkt */
export function strahlweg(h: readonly (number | null)[], a: number, runden: number): number[] {
  const weg = [a];
  for (let k = 0; k < runden; k++) { const b = h[weg[k] - 1]; if (b === null || b === undefined) break; weg.push(b); }
  return weg;
}
/** erste von zwei Nachbarspalten (ab 1), zwischen denen es zu steil ist; 0 = keine */
export const zuSteil = (b: LaserstrahlBrett, h: readonly (number | null)[]): number => h.findIndex((x, i) => i < h.length - 1 && x !== null && h[i + 1] !== null && Math.abs(h[i + 1]! - x) > b.schritt) + 1;
/** so viele Runden laufen die Strahlen im Ablauf: bis sie heim sind oder sich zeigt, dass es nicht klappt */
export function laufzeit(b: LaserstrahlBrett, h: readonly (number | null)[]): number {
  if (b.runden !== "alle") return b.runden;
  const weg = strahlweg(h, 1, b.spalten), heim = weg.indexOf(1, 1), doppelt = weg.findIndex((x, i) => weg.indexOf(x) < i);
  return heim > 0 ? heim : doppelt > 0 ? doppelt : b.spalten;
}

const naegelText = (b: LaserstrahlBrett) => b.naegel.map(([a, h]) => ` In Spalte ${a} ist der Punkt fest auf Höhe ${h}.`).join("");
const festAb0 = (b: LaserstrahlBrett): Fest[] => b.naegel.map(([a, h]) => [a - 1, h]);
knobelArt("laserstrahl", {
  leer: (b) => ({ art: "laserstrahl", hoehen: Array.from({ length: b.spalten }, (_, i) => b.naegel.find((f) => f[0] === i + 1)?.[1] ?? null) }),
  istStand: (w) => istHoehen(w.hoehen, true),
  passt: (b, s) => passenHoehen(s.hoehen, b.spalten, 1, b.spalten, festAb0(b)),
  fehlt: (_, s) => { const i = s.hoehen.indexOf(null); return i < 0 ? null : `In Spalte ${i + 1} fehlt noch ein Punkt.`; },
  brettText: (b) => `Gitter mit den Spalten und Höhen 1 bis ${b.spalten} und der Diagonalen, je Spalte ein Punkt.${naegelText(b)} Von Spalte zu Spalte ändert sich die Höhe höchstens um ${b.schritt}. ${b.runden === "alle" ? "Der Strahl aus Spalte 1 soll jede Spalte genau einmal besuchen und wieder in Spalte 1 ankommen." : `Jeder Strahl soll nach ${b.runden === 2 ? "zwei" : "drei"} Runden wieder in seiner Spalte sein.`}`,
  standText: (_, s) => (s.hoehen.every((h) => h === null) ? "leer" : s.hoehen.map((h) => h ?? "leer").join(", ")),
  nachbarn: (b, l) => l.hoehen.flatMap((h, i) => (h === null || b.naegel.some((f) => f[0] === i + 1) ? [] : [h - 1, h + 1].filter((x) => x >= 1 && x <= b.spalten).map((x) => ({ ...l, hoehen: l.hoehen.map((y, j) => (j === i ? x : y)) })))),
  teile: (s) => teileHoehen(s.hoehen),
  maengel: (b) => (b.naegel.every(([a, h]) => a >= 1 && h >= 1 && a <= b.spalten && h <= b.spalten) ? [] : ["Laserstrahl: Ein Nagel liegt außerhalb des Gitters."]),
});
knobelRegel("laserstrahl.heim", (v: Versuch) => {
  const b = v.brett as Brett as LaserstrahlBrett, { hoehen } = v.stand as LaserstrahlStand, s = zuSteil(b, hoehen);
  if (s) return { text: `Zwischen Spalte ${s} und ${s + 1} ändert sich die Höhe um ${Math.abs(hoehen[s]! - hoehen[s - 1]!)}. Erlaubt ist höchstens ${b.schritt}.`, stellen: [[s, s + 1]] };
  if (b.runden === "alle") {
    const weg = strahlweg(hoehen, 1, b.spalten), heim = weg.indexOf(1, 1);
    if (heim < 0) return "Der Strahl kommt nie wieder in Spalte 1 an. Zwei Punkte liegen gleich hoch.";
    const nie = hoehen.findIndex((_, i) => !weg.includes(i + 1)) + 1;
    return heim === b.spalten ? null : { text: `Der Strahl ist schon nach ${heim === 1 ? "einer Runde" : `${heim} Runden`} wieder in Spalte 1. In Spalte ${nie} war er nie.`, stellen: [[nie]] };
  }
  const a = hoehen.findIndex((_, i) => strahlweg(hoehen, i + 1, b.runden as number).at(-1) !== i + 1) + 1;
  return a ? { text: `Aus Spalte ${a} ist der Strahl nach ${b.runden === 2 ? "zwei" : "drei"} Runden in Spalte ${strahlweg(hoehen, a, b.runden).at(-1)}, nicht wieder in Spalte ${a}.`, stellen: [[a]] } : null;
});
