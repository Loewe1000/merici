// Brettart „sonden“: zwei Sonden (Vektoren) einstellen. Jede meldet je Pfeil nur das Vorzeichen des Skalarprodukts: spitz, recht oder stumpf. Gesucht sind
// zwei Sonden, deren Meldungen zusammen jeden Pfeil verraten.
import { knobelArt } from "./arten";
import { gekuerzt, istOrt, ortText, skalar, type V, type V3 } from "./raum";
import { knobelRegel, type Versuch } from "./regeln";

export interface SondenBrett { art: "sonden"; /** Pfeile A, B, C … */ pfeile: V3[]; /** Zahlen der Sonden von −bis bis bis */ bis: number }
export interface SondenStand { art: "sonden"; sonden: [V3, V3] }
declare module "./typen" {
  interface BrettArten { sonden: SondenBrett }
  interface StandArten { sonden: SondenStand }
}

export const istNull = (v: V): boolean => v.every((n) => n === 0);
/** 1 = spitzer, 0 = rechter, −1 = stumpfer Winkel */
export const winkelart = (sonde: V, pfeil: V): number => Math.sign(skalar(sonde, pfeil));
export const WINKELWORT = (z: number): string => (z > 0 ? "spitz" : z < 0 ? "stumpf" : "recht");
export const pfeilName = (i: number): string => String.fromCharCode(65 + i);
/** alle Vektoren, die sich in einer Zahl um 1 unterscheiden */
export const vektorDaneben = (v: V3, bis: number): V3[] => [0, 1, 2].flatMap((k) => [-1, 1].map((um) => v.map((n, i) => (i === k ? n + um : n)) as V3)).filter((w) => istOrt(w, -bis, bis));
/** Richtung ohne Vorzeichen: (2 | 0 | 4) und (−1 | 0 | −2) sind gleich */
const richtung = (v: V): string => { const k = gekuerzt(v), um = (k.find((n) => n !== 0) ?? 1) < 0 ? -1 : 1; return k.map((n) => n * um || 0).join(","); };

/** Pfeile mit gleichen Meldungen zusammen, in der Reihenfolge des ersten; auch die einzelnen */
export function gleicheBilder(pfeile: readonly V3[], sonden: readonly V3[]): { bild: number[]; pfeile: number[] }[] {
  const out: { bild: number[]; pfeile: number[] }[] = [];
  pfeile.forEach((p, i) => { const bild = sonden.map((s) => winkelart(s, p)), da = out.find((g) => g.bild.join() === bild.join()); if (da) da.pfeile.push(i); else out.push({ bild, pfeile: [i] }); });
  return out;
}
const reihung = (teile: readonly string[]): string => (teile.length < 2 ? teile.join("") : `${teile.slice(0, -1).join(", ")} und ${teile.at(-1)}`);

knobelArt("sonden", {
  leer: () => ({ art: "sonden", sonden: [[0, 0, 0], [0, 0, 0]] }),
  istStand: (w) => Array.isArray(w.sonden) && w.sonden.length === 2 && w.sonden.every((s) => istOrt(s, -9, 9)),
  passt: (b, s) => s.sonden.every((v) => istOrt(v, -b.bis, b.bis)),
  fehlt: (_, s) => { const i = s.sonden.findIndex(istNull); return i < 0 ? null : `Sonde ${i + 1} hat keine Richtung. Mindestens eine Zahl darf nicht 0 sein.`; },
  brettText: (b) => `Pfeile ${b.pfeile.map((p, i) => `${pfeilName(i)}${ortText(p)}`).join(", ")}. Zwei Sonden, jede ein Vektor mit drei Zahlen von −${b.bis} bis ${b.bis}. Je Pfeil meldet eine Sonde nur spitz, recht oder stumpf.`,
  standText: (_, s) => s.sonden.map((v, i) => `Sonde ${i + 1} ${ortText(v)}`).join(", "),
  nachbarn: (b, l) => [0, 1].flatMap((k) => vektorDaneben(l.sonden[k], b.bis).filter((v) => !istNull(v)).map((v) => ({ ...l, sonden: l.sonden.map((s, i) => (i === k ? v : s)) as [V3, V3] }))),
  teile: (s) => s.sonden.map(richtung),
  maengel: (b) => (b.pfeile.length >= 3 && b.pfeile.length <= 9 && b.pfeile.every((p) => !istNull(p)) ? [] : ["Sonden: drei bis neun Pfeile, keiner der Nullvektor"]),
});

const lies = (v: Versuch) => ({ b: v.brett as unknown as SondenBrett, s: v.stand as unknown as SondenStand });
/** Jeder Pfeil gibt ein anderes Paar von Meldungen */
knobelRegel("sonden.trennen", (v) => {
  const { b, s } = lies(v), doppelt = gleicheBilder(b.pfeile, s.sonden).find((g) => g.pfeile.length > 1);
  if (!doppelt) return null;
  // kurz genug für zwei Zeilen am Handy; mehr als drei Pfeile sieht man an den Karten
  const l = doppelt.pfeile.map(pfeilName), [x, y] = doppelt.bild.map(WINKELWORT);
  return `${l.length > 3 ? `${l.length} Pfeile` : reihung(l)} melden ${l.length === 2 ? "beide" : "alle"} ${x}, ${y}. Jeder Pfeil braucht ein eigenes Bild.`;
});
