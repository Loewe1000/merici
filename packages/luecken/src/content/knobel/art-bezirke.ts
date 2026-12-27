// Bezirke: ein Feld mit Pizza und Nudeln in gleich große, zusammenhängende Gebiete teilen. In jedem gewinnt, was dort öfter vorkommt.
import { knobelArt } from "./arten";
import { feldText, kleineZahlen, stueckeVon } from "./deckung";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface BezirkeBrett {
  art: "bezirke";
  spalten: number;
  zeilen: number;
  /** zeilenweise: R = Pizza, b = Nudeln */
  feld: string;
  /** Felder je Bezirk */
  groesse: number;
  /** so viele Bezirke soll Pizza mindestens gewinnen */
  siege: number;
  /** Bezirk einer Lösung (Nummern der Felder), den Tipp 3 auf dem Brett zeigt */
  tipp?: number[];
}
/** je Feld die Nummer seines Bezirks ab 1; 0 = frei */
export interface BezirkeStand { art: "bezirke"; gebiet: number[] }
declare module "./typen" { interface BrettArten { bezirke: BezirkeBrett } interface StandArten { bezirke: BezirkeStand } }

/** Bezirke der Reihe nach (oben links zuerst), je mit den Nummern ihrer Felder */
export function bezirkeVon(gebiet: readonly number[]): { nr: number; felder: number[] }[] {
  const out = new Map<number, number[]>();
  gebiet.forEach((g, i) => { if (g) out.set(g, [...(out.get(g) ?? []), i]); });
  return [...out].map(([nr, felder]) => ({ nr, felder }));
}
/** Nummern neu vergeben, oben links beginnt mit 1: gleiche Teilungen sehen als Stand gleich aus */
export const ordne = (gebiet: readonly number[]): number[] => { const neu = new Map<number, number>(); return gebiet.map((g) => { if (g && !neu.has(g)) neu.set(g, neu.size + 1); return g ? neu.get(g)! : 0; }); };
export const gewinnt = (b: BezirkeBrett, felder: readonly number[]): boolean => felder.filter((i) => b.feld[i] === "R").length * 2 > felder.length;
export const nebenan = (b: { spalten: number; zeilen: number }, i: number): number[] => { const x = i % b.spalten, y = Math.floor(i / b.spalten); return [...(x ? [i - 1] : []), ...(x < b.spalten - 1 ? [i + 1] : []), ...(y ? [i - b.spalten] : []), ...(y < b.zeilen - 1 ? [i + b.spalten] : [])]; };
const haengt = (b: BezirkeBrett, felder: readonly number[]): boolean => stueckeVon(felder.map((i): Zelle => [i % b.spalten, Math.floor(i / b.spalten)])).length === 1;
const von = (v: Versuch): [BezirkeBrett, BezirkeStand] => [v.brett as Brett as BezirkeBrett, v.stand as BezirkeStand];

knobelArt("bezirke", {
  leer: (b) => ({ art: "bezirke", gebiet: [...b.feld].map(() => 0) }),
  istStand: (w) => kleineZahlen(w.gebiet, 64),
  passt: (b, s) => s.gebiet.length === b.feld.length && bezirkeVon(s.gebiet).every(({ felder }) => felder.length <= b.groesse && haengt(b, felder)),
  fehlt: (b, s) => {
    const frei = s.gebiet.filter((g) => !g).length, klein = bezirkeVon(s.gebiet).find(({ felder }) => felder.length !== b.groesse);
    if (frei === s.gebiet.length) return "Es gibt noch keinen Bezirk.";
    if (frei) return frei === 1 ? "1 Feld gehört noch zu keinem Bezirk." : `${frei} Felder gehören noch zu keinem Bezirk.`;
    return klein ? `Ein Bezirk hat ${klein.felder.length} ${klein.felder.length === 1 ? "Feld" : "Felder"}. Gesucht sind je ${b.groesse}.` : null;
  },
  brettText: (b) => `Feld mit Pizza (R) und Nudeln (b): ${feldText([...b.feld].map(() => 0), b.spalten, (_, i) => b.feld[i])}. In Bezirke zu je ${b.groesse} Feldern teilen.`,
  standText: (b, s) => feldText(s.gebiet, b.spalten, (g) => (g ? String.fromCharCode(64 + g) : ".")),
  // zwei benachbarte Bezirke tauschen je ein Feld
  nachbarn: (b, l) => {
    const teile = bezirkeVon(l.gebiet), out: BezirkeStand[] = [];
    for (const p of teile) for (const q of teile) if (p.nr < q.nr) for (const u of p.felder) for (const w of q.felder) {
      const pn = [...p.felder.filter((i) => i !== u), w], qn = [...q.felder.filter((i) => i !== w), u];
      if (haengt(b, pn) && haengt(b, qn)) out.push({ art: "bezirke", gebiet: ordne(l.gebiet.map((g, i) => (i === u ? q.nr : i === w ? p.nr : g))) });
    }
    return out;
  },
  teile: (s) => bezirkeVon(s.gebiet).map(({ felder }) => felder.join("-")),
  maengel: (b) => (b.feld.length === b.spalten * b.zeilen && b.feld.length % b.groesse === 0 ? [] : ["Bezirke: Das Feld geht nicht auf."]),
});
knobelRegel("bezirke.siege", (v) => {
  const [b, s] = von(v), teile = bezirkeVon(s.gebiet), n = teile.filter(({ felder }) => gewinnt(b, felder)).length, prozent = (k: number) => Math.round((100 * k) / teile.length);
  return n >= b.siege ? null : `Pizza gewinnt in ${n} von ${teile.length} Bezirken, das sind ${prozent(n)} %. Gesucht sind ${prozent(b.siege)} %.`;
});
