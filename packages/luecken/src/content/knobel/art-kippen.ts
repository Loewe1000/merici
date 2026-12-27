// Vorzeichen kippen: ein Raster aus Zahlen, Antippen dreht ein Vorzeichen um. Je Reihe zählen die Summe und das Vorzeichen des Produkts.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { feldText, kleineZahlen } from "./deckung";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface KippenBrett {
  art: "kippen";
  spalten: number;
  zeilen: number;
  /** zeilenweise, alle positiv */
  zahlen: number[];
  /** verlangtes Vorzeichen des Produkts und der Summe in jeder Zeile und Spalte */
  produkt: 1 | -1;
  summe: 1 | -1;
}
/** je Zahl 1 = Vorzeichen umgedreht */
export interface KippenStand { art: "kippen"; minus: number[] }
declare module "./typen" { interface BrettArten { kippen: KippenBrett } interface StandArten { kippen: KippenStand } }

export interface Reihe { name: string; felder: number[]; summe: number; produkt: 1 | -1 }
/** alle Zeilen, dann alle Spalten */
export function reihenAus(b: KippenBrett, minus: readonly number[]): Reihe[] {
  const reihe = (name: string, felder: number[]): Reihe => ({ name, felder, summe: felder.reduce((s, i) => s + (minus[i] ? -b.zahlen[i] : b.zahlen[i]), 0), produkt: felder.filter((i) => minus[i]).length % 2 ? -1 : 1 });
  return [
    ...Array.from({ length: b.zeilen }, (_, y) => reihe(`Zeile ${y + 1}`, Array.from({ length: b.spalten }, (_, x) => y * b.spalten + x))),
    ...Array.from({ length: b.spalten }, (_, x) => reihe(`Spalte ${x + 1}`, Array.from({ length: b.zeilen }, (_, y) => y * b.spalten + x))),
  ];
}
export const reiheStimmt = (b: KippenBrett, r: Reihe): boolean => r.produkt === b.produkt && r.summe * b.summe > 0;
/** alle Stellungen, die passen (Zeile für Zeile gesucht); minus = verlangte Anzahl */
export function kippLoesungen(b: KippenBrett, minus?: number): number[][] {
  const n = b.spalten, out: number[][] = [];
  const jeZeile = Array.from({ length: b.zeilen }, (_, y) => Array.from({ length: 2 ** n }, (_, m) => Array.from({ length: n }, (_, x) => (m >> x) & 1)).filter((zeile) => {
    const summe = zeile.reduce((s, q, x) => s + (q ? -1 : 1) * b.zahlen[y * n + x], 0);
    return (zeile.filter(Boolean).length % 2 ? -1 : 1) === b.produkt && summe * b.summe > 0;
  }));
  const weiter = (da: number[]) => {
    const y = da.length / n;
    if (y === b.zeilen) { if ((minus === undefined || da.filter(Boolean).length === minus) && reihenAus(b, da).every((r) => reiheStimmt(b, r))) out.push(da); return; }
    for (const zeile of jeZeile[y]) weiter([...da, ...zeile]);
  };
  weiter([]);
  return out;
}
const von = (v: Versuch): [KippenBrett, KippenStand] => [v.brett as Brett as KippenBrett, v.stand as KippenStand];
const stellen = (b: KippenBrett, r: Reihe) => r.felder.map((i) => [i % b.spalten, Math.floor(i / b.spalten)]);

knobelArt("kippen", {
  leer: (b) => ({ art: "kippen", minus: b.zahlen.map(() => 0) }),
  istStand: (w) => kleineZahlen(w.minus, 1),
  passt: (b, s) => s.minus.length === b.zahlen.length,
  fehlt: () => null,
  brettText: (b) => `Zahlen, deren Vorzeichen sich umdrehen lassen: ${feldText(b.zahlen, b.spalten, (z, i) => `${i % b.spalten ? " " : ""}${z}`)}.`,
  standText: (b, s) => feldText(s.minus, b.spalten, (m, i) => `${i % b.spalten ? " " : ""}${m ? "−" : ""}${b.zahlen[i]}`),
  nachbarn: (_, l) => l.minus.map((m, i) => ({ ...l, minus: l.minus.map((q, j) => (j === i ? 1 - m : q)) })),
  teile: (s) => s.minus.map((m, i) => `${i}:${m}`),
});
knobelMessung("kippen.anzahl", (v) => von(v)[1].minus.filter(Boolean).length);
/** Daten: ziel */
knobelRegel("kippen.anzahl", (v, d) => { const n = von(v)[1].minus.filter(Boolean).length; return n === d.ziel ? null : `Du hast ${n} Vorzeichen umgedreht, es sollen ${d.ziel} sein.`; });
knobelRegel("kippen.reihen", (v) => {
  const [b, s] = von(v), alle = reihenAus(b, s.minus), wort = (z: 1 | -1) => (z === 1 ? "positiv" : "negativ");
  const p = alle.find((r) => r.produkt !== b.produkt);
  if (p) return { text: `In ${p.name} ist das Produkt ${wort(p.produkt)}, es soll ${wort(b.produkt)} sein.`, stellen: stellen(b, p) };
  const q = alle.find((r) => r.summe * b.summe <= 0);
  return q ? { text: `Die Summe in ${q.name} ist ${formatNumber(q.summe)}, sie soll ${b.summe === 1 ? "größer" : "kleiner"} als 0 sein.`, stellen: stellen(b, q) } : null;
});
