// Brettart „graphen“: durchsichtige Karten mit Graphen (x von −2 bis 2, ganzzahlige Höhen an den fünf ganzen Stellen) übereinanderlegen, bis die Summe
// eine gerade Linie ist. Es zählt nur die Biegung: links + rechts − 2 · Mitte an den Stellen −1, 0 und 1. Ein Stapel oder zwei.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface GraphenBrett { art: "graphen"; /** je Karte die Höhen bei x = −2, −1, 0, 1, 2 */ karten: number[][]; /** 2 = alle Karten auf zwei Stapel verteilen */ stapel: 1 | 2 }
/** je Karte: 0 = liegt nicht, sonst Nummer des Stapels */
export interface GraphenStand { art: "graphen"; liegt: number[] }
declare module "./typen" {
  interface BrettArten { graphen: GraphenBrett }
  interface StandArten { graphen: GraphenStand }
}

export const kartenName = (i: number): string => "ABCDEFGHIJ"[i];
export const biegung = (h: readonly number[]): number[] => [1, 2, 3].map((i) => h[i - 1] + h[i + 1] - 2 * h[i]);
export const kartenAuf = (s: GraphenStand, stapel: number): number[] => s.liegt.flatMap((x, i) => (x === stapel ? [i] : []));
export const summeVon = (b: GraphenBrett, karten: readonly number[]): number[] => [0, 1, 2, 3, 4].map((x) => karten.reduce((a, k) => a + b.karten[k][x], 0));
/** Stelle mit der stärksten Biegung (bei Gleichstand die Mitte), null = gerade. x = −1, 0, 1 */
export function krumm(summe: readonly number[]): { x: number; berg: boolean } | null {
  const b = biegung(summe), i = [1, 0, 2].reduce((a, k) => (Math.abs(b[k]) > Math.abs(b[a]) ? k : a));
  return b[i] ? { x: i - 1, berg: b[i] < 0 } : null;
}
/** Höhe an beliebiger Stelle: durch fünf Stellen geht genau eine Kurve höchstens vierten Grades */
export function hoeheBei(h: readonly number[], x: number): number {
  let out = 0;
  for (let i = 0; i < 5; i++) { let p = h[i]; for (let j = 0; j < 5; j++) if (j !== i) p *= (x + 2 - j) / (i - j); out += p; }
  return out;
}

const brett = (v: Versuch) => v.brett as Brett as GraphenBrett, stand = (v: Versuch) => v.stand as GraphenStand, WORT = ["", "", "", "", "", "", "sechs", "sieben", "acht", "neun", "zehn"];
knobelArt("graphen", {
  leer: (b) => ({ art: "graphen", liegt: b.karten.map(() => 0) }),
  istStand: (w) => Array.isArray(w.liegt) && w.liegt.length <= 10 && w.liegt.every((x) => x === 0 || x === 1 || x === 2),
  passt: (b, s) => s.liegt.length === b.karten.length && s.liegt.every((x) => x <= b.stapel),
  fehlt: (b, s) => (s.liegt.every((x) => !x) ? "Es liegt noch keine Karte." : b.stapel === 1 ? null : s.liegt.includes(0) ? `Es liegen noch nicht alle ${WORT[b.karten.length]} Karten.` : kartenAuf(s, 1).length && kartenAuf(s, 2).length ? null : "Auf jedem Stapel muss etwas liegen."),
  brettText: (b) => `Karten mit Graphen, Höhen bei x = −2, −1, 0, 1, 2: ${b.karten.map((h, i) => `${kartenName(i)}: ${h.join(", ")}`).join("; ")}. ${b.stapel === 1 ? "Die Summe der gelegten Karten" : "Alle Karten auf zwei Stapel, die Summe auf jedem"} soll eine gerade Linie sein.`,
  standText: (b, s) => (b.stapel === 1 ? kartenAuf(s, 1).map(kartenName).join(", ") || "keine Karte" : [1, 2].map((n) => `Stapel ${n}: ${kartenAuf(s, n).map(kartenName).join(", ") || "leer"}`).join("; ")),
  nachbarn: (b, l) => l.liegt.map((x, i): GraphenStand => ({ art: "graphen", liegt: l.liegt.map((y, j) => (j === i ? (b.stapel === 1 ? 1 - x : 3 - x) : y)) })),
  // bei zwei Stapeln zählt, welche Karten zusammenliegen, nicht welcher Stapel welcher ist
  teile: (s) => (s.liegt.includes(2) ? s.liegt.flatMap((x, i) => s.liegt.slice(i + 1).map((y, j) => `${i}.${i + 1 + j}.${x && y ? Number(x === y) : "?"}`)) : s.liegt.map((x, i) => `${i}.${x}`)),
  maengel: (b) => (b.karten.some((h) => h.length !== 5 || h.some((x) => !Number.isInteger(x) || Math.abs(x) > 4)) ? ["Graphen: fünf ganze Höhen von −4 bis 4 je Karte."] : []),
});
knobelMessung("graphen.karten", (v) => stand(v).liegt.filter(Boolean).length);
/** die Summe auf jedem Stapel ist gerade */
knobelRegel("graphen.gerade", (v) => {
  const b = brett(v), s = stand(v);
  for (let n = 1; n <= b.stapel; n++) {
    const k = krumm(summeVon(b, kartenAuf(s, n)));
    if (k) return `${b.stapel === 1 ? "Die Summe" : `Stapel ${n}`} ist noch ${b.stapel === 1 ? "keine gerade Linie" : "nicht gerade"}. An der Stelle ${String(k.x).replace("-", "−")} biegt ${b.stapel === 1 ? "sie sich" : "sich die Summe"} wie ein ${k.berg ? "Berg" : "Tal"}.`;
  }
  return null;
});
