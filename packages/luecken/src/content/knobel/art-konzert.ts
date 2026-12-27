// Brettart „konzert“: Lautsprecher auf einer Straße vor einer Hauswand. Der Ton geht schräg durch den Raum: zur Seite, von der Wand weg und nach oben.
// Jeder Fan am Fenster soll von mindestens einem Lautsprecher erreicht werden, kein Schlafender von irgendeinem.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface KonzertBrett {
  art: "konzert"; spalten: number; spuren: number; stoecke: number; /** so viele Kästchen weit reicht der Ton */ reichweite: number; /** so viele Lautsprecher */ lautsprecher: number;
  /** Fenster als [Spalte, Stock], beide ab 1 */ fans: [number, number][]; schlaefer: [number, number][];
}
/** je Straßenfeld (Spur für Spur, Spur 1 an der Wand) 0 = leer, 1 = Lautsprecher, 2 = Merkkreuz */
export interface KonzertStand { art: "konzert"; felder: number[] }
declare module "./typen" {
  interface BrettArten { konzert: KonzertBrett }
  interface StandArten { konzert: KonzertStand }
}
/** Lautsprecher als [Spalte, Spur] */
export const boxenVon = (b: Pick<KonzertBrett, "spalten">, felder: readonly number[]): [number, number][] => felder.flatMap((f, i): [number, number][] => (f === 1 ? [[(i % b.spalten) + 1, Math.floor(i / b.spalten) + 1]] : []));
/** Quadrat der Entfernung von einem Straßenfeld zu einem Fenster */
export const weitQ = ([x, spur]: readonly [number, number], [fx, stock]: readonly [number, number]): number => (x - fx) ** 2 + spur ** 2 + stock ** 2;
/** nächster Lautsprecher zu einem Fenster, als Quadrat der Entfernung */
export const naechsteQ = (boxen: readonly [number, number][], fenster: readonly [number, number]): number => Math.min(...boxen.map((p) => weitQ(p, fenster)));
/** „√29 ≈ 5,4“ oder „5“ */
export const wurzelText = (q: number): string => { const w = Math.sqrt(q); return Number.isInteger(w) ? String(w) : `√${q} ≈ ${formatNumber(Math.round(w * 10) / 10)}`; };

const brettVon = (v: Versuch) => v.brett as Brett as KonzertBrett, boxen = (v: Versuch) => boxenVon(brettVon(v), (v.stand as KonzertStand).felder);
const ort = ([x, y]: readonly [number, number], zeile: string) => `Spalte ${x}, ${zeile} ${y}`;
knobelArt("konzert", {
  leer: (b) => ({ art: "konzert", felder: Array(b.spalten * b.spuren).fill(0) }),
  istStand: (w) => Array.isArray(w.felder) && w.felder.length <= 80 && w.felder.every((f) => f === 0 || f === 1 || f === 2),
  passt: (b, s) => s.felder.length === b.spalten * b.spuren,
  fehlt: (b, s) => { const n = boxenVon(b, s.felder).length; return n === b.lautsprecher ? null : n === 0 ? "Stelle zuerst einen Lautsprecher auf die Straße." : `Du hast ${n} Lautsprecher. Gesucht sind ${b.lautsprecher}.`; },
  brettText: (b) => `Straße mit ${b.spalten} Spalten und ${b.spuren} Spuren, dahinter eine Hauswand mit ${b.stoecke} Stockwerken. Fans: ${b.fans.map((f) => ort(f, "Stock")).join("; ")}. Schlafende: ${b.schlaefer.map((f) => ort(f, "Stock")).join("; ")}. Der Ton reicht ${b.reichweite} Kästchen weit.`,
  standText: (b, s) => boxenVon(b, s.felder).map((p) => ort(p, "Spur")).join("; ") || "leer",
  nachbarn: (b, l) => boxenVon(b, l.felder).flatMap(([x, y]): KonzertStand[] => [[1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([dx, dy]) => {
    const von = (y - 1) * b.spalten + x - 1, nach = von + dx + dy * b.spalten;
    return x + dx < 1 || x + dx > b.spalten || y + dy < 1 || y + dy > b.spuren || l.felder[nach] === 1 ? [] : [{ art: "konzert" as const, felder: l.felder.map((f, i) => (i === von ? 0 : i === nach ? 1 : f)) }];
  })),
  teile: (s) => s.felder.flatMap((f, i) => (f === 1 ? [i] : [])),
});
knobelMessung("konzert.anzahl", (v) => `${boxen(v).length} von ${brettVon(v).lautsprecher}`);
/** kein Schlafender in Reichweite; stellen = [Spalte, Stock] */
knobelRegel("konzert.ruhe", (v) => {
  const { schlaefer, reichweite } = brettVon(v), da = boxen(v), wach = schlaefer.map((f) => ({ f, q: naechsteQ(da, f) })).filter(({ q }) => q <= reichweite ** 2).sort((a, b) => a.q - b.q)[0];
  return wach ? { text: `Der Schläfer in ${ort(wach.f, "Stock")} wacht auf. Er ist nur ${wurzelText(wach.q)} entfernt.`, stellen: [[...wach.f]] } : null;
});
/** jeder Fan in Reichweite */
knobelRegel("konzert.fans", (v) => {
  const { fans, reichweite } = brettVon(v), da = boxen(v), weit = fans.map((f) => ({ f, q: naechsteQ(da, f) })).filter(({ q }) => q > reichweite ** 2).sort((a, b) => a.q - b.q)[0];
  return weit ? { text: `Der Fan in ${ort(weit.f, "Stock")} ist ${wurzelText(weit.q)} entfernt. Der Ton reicht ${reichweite} weit.`, stellen: [[...weit.f]] } : null;
});
