// Brettart „riesenrad“: Gewichte auf 6 oder 12 Gondeln im Kreis, Gondel 1 oben, im Uhrzeigersinn. Ruhig ist das Rad, wenn der Schwerpunkt genau in der Achse
// liegt. Das geht ohne Wurzeln: Sechs Plätze sind ruhig, wenn alle drei Überschüsse gegenüber gleich sind; zwölf, wenn beide Hälften es sind.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";

export interface RiesenradBrett {
  art: "riesenrad";
  gondeln: 6 | 12;
  /** Gewichte der Karten im Vorrat */
  karten: number[];
  /** sitzt schon fest: [Gondel ab 0, Gewicht] */
  fest: [number, number][];
  /** lauter einzelne Personen: Köpfe statt Zahlen */
  einzeln?: true;
}
/** je Gondel die Nummer der Karte; feste Gondeln bleiben null */
export interface RiesenradStand { art: "riesenrad"; plaetze: (number | null)[] }
declare module "./typen" {
  interface BrettArten { riesenrad: RiesenradBrett }
  interface StandArten { riesenrad: RiesenradStand }
}

export const radGewichte = (b: RiesenradBrett, s: RiesenradStand): number[] => s.plaetze.map((k, i) => (k !== null ? b.karten[k] : b.fest.find(([p]) => p === i)?.[1] ?? 0));
const ruhig6 = (x: number[]) => x[0] - x[3] === x[2] - x[5] && x[0] - x[3] === x[4] - x[1];
export const radRuhig = (x: readonly number[]): boolean => (x.length === 6 ? ruhig6([...x]) : ruhig6(x.filter((_, i) => i % 2 === 0)) && ruhig6(x.filter((_, i) => i % 2 === 1)));
/** Richtung der schweren Seite in Gondeln (0 = Gondel 1), auf halbe gerundet; null = ruhig */
export function schwereSeite(x: readonly number[]): number | null {
  if (radRuhig(x)) return null;
  const n = x.length, [a, b] = x.reduce(([p, q], g, i) => [p + g * Math.sin((2 * Math.PI * i) / n), q + g * Math.cos((2 * Math.PI * i) / n)], [0, 0]);
  return (Math.round((((Math.atan2(a, b) / (2 * Math.PI) + 1) % 1) * n) * 2) / 2) % n;
}
const ZAHL = ["", "Eine", "Zwei", "Drei", "Vier", "Fünf", "Sechs"];

knobelArt("riesenrad", {
  leer: (b) => ({ art: "riesenrad", plaetze: Array.from({ length: b.gondeln }, () => null) }),
  istStand: (w) => Array.isArray(w.plaetze) && w.plaetze.length <= 12 && w.plaetze.every((k) => k === null || (typeof k === "number" && Number.isInteger(k) && k >= 0 && k < 12)),
  passt: (b, s) => { const da = s.plaetze.filter((k) => k !== null); return s.plaetze.length === b.gondeln && new Set(da).size === da.length && da.every((k) => k! < b.karten.length) && b.fest.every(([p]) => s.plaetze[p] === null); },
  fehlt: (b, s) => { const n = b.karten.length - s.plaetze.filter((k) => k !== null).length; return n ? `${ZAHL[n]} ${b.einzeln ? (n === 1 ? "Person steht" : "Personen stehen") : n === 1 ? "Gruppe steht" : "Gruppen stehen"} noch draußen.` : null; },
  brettText: (b) => `Riesenrad mit ${b.gondeln} Gondeln, Gondel 1 oben, im Uhrzeigersinn. Fest: ${b.fest.map(([p, g]) => `Gondel ${p + 1}${b.einzeln ? "" : ` mit ${g}`}`).join(", ") || "nichts"}. Vorrat: ${b.einzeln ? `${b.karten.length} gleich schwere Personen` : b.karten.join(", ")}.`,
  standText: (b, s) => s.plaetze.flatMap((k, i) => (k === null ? [] : [`Gondel ${i + 1}${b.einzeln ? "" : `: ${b.karten[k]}`}`])).join(", ") || "leer",
  nachbarn: (b, l) => l.plaetze.flatMap((k, i) => (k === null ? [] : l.plaetze.flatMap((q, j): RiesenradStand[] => (j === i || b.fest.some(([p]) => p === j) || (q !== null && b.karten[q] === b.karten[k]) ? [] : [{ art: "riesenrad", plaetze: l.plaetze.map((r, z) => (z === i ? q : z === j ? k : r)) }])))),
  teile: (s) => s.plaetze.flatMap((k, i) => (k === null ? [] : [`${i}:${k}`])),
});

knobelRegel("riesenrad.ruhig", (v: Versuch) => {
  if (v.brett.art !== "riesenrad" || v.stand.art !== "riesenrad") return "Das Rad fehlt.";
  const s = schwereSeite(radGewichte(v.brett, v.stand)), n = v.brett.gondeln;
  if (s === null) return null;
  const a = Math.floor(s), wer = Number.isInteger(s) ? `Gondel ${a + 1} unten ist` : `Gondel ${a + 1} und ${((a + 1) % n) + 1} unten sind`;
  return `Das Rad dreht sich, bis ${wer}. Es soll stehen bleiben.`;
});
/** Unterschied zweier Gondeln gegenüber (nur bei sechs Gondeln, dort überall gleich) */
knobelMessung("riesenrad.unterschied", (v) => { if (v.brett.art !== "riesenrad" || v.stand.art !== "riesenrad") return null; const x = radGewichte(v.brett, v.stand); return Math.abs(x[0] - x[3]); });
