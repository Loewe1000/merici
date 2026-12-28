// Brettart „sternbild“: Wolke aus Sternen mit ganzen Koordinaten. Acht markierte Sterne sollen ein Würfel sein, in Stufe 3 zwei Würfel in zwei Farben.
import { knobelArt } from "./arten";
import { abstand2, istOrt, ortText, type V, type V3 } from "./raum";
import { knobelRegel } from "./regeln";

export interface SternbildBrett { art: "sternbild"; /** Koordinaten von 0 bis feld */ feld: number; sterne: V3[]; /** zwei Farben: rot und blau, ein Stern darf beide tragen */ farben: 1 | 2 }
/** je Stern 0 = nichts, 1 = markiert bzw. rot, 2 = blau, 3 = beides */
export interface SternbildStand { art: "sternbild"; farben: number[] }
declare module "./typen" {
  interface BrettArten { sternbild: SternbildBrett }
  interface StandArten { sternbild: SternbildStand }
}
/** Namen der Sterne: ohne J, weil es wie I aussieht */
export const STERNNAMEN = [..."ABCDEFGHIKLMNOPQ"];
/** Nummern der Sterne mit dieser Farbe */
export const mitFarbe = (farben: readonly number[], farbe: 1 | 2): number[] => farben.flatMap((f, i) => (f & farbe ? [i] : []));
export const paare = <T>(l: readonly T[]): [T, T][] => l.flatMap((a, i) => l.slice(i + 1).map((b): [T, T] => [a, b]));

/** Zahl verschiedener Abstände */
export const abstaende = (p: readonly V[]): number => new Set(paare(p).map(([a, b]) => abstand2(a, b))).size;
/** Quadrat der Kantenlänge, wenn die acht Punkte Ecken eines Würfels sind, sonst null: zwölf Kanten, zwölf Flächen- und vier Raumdiagonalen */
export function wuerfelKante(p: readonly V[]): number | null {
  if (p.length !== 8) return null;
  const alle = paare(p).map(([a, b]) => abstand2(a, b)), k = Math.min(...alle), zahl = (n: number) => alle.filter((d) => d === n).length;
  return k > 0 && zahl(k) === 12 && zahl(2 * k) === 12 && zahl(3 * k) === 4 ? k : null;
}
const punkteVon = (b: SternbildBrett, s: SternbildStand, farbe: 1 | 2): V3[] => mitFarbe(s.farben, farbe).map((i) => b.sterne[i]);
const liste = (farben: readonly number[], farbe: 1 | 2) => mitFarbe(farben, farbe).map((i) => STERNNAMEN[i]).join(", ") || "keine";
const maxFarbe = (b: SternbildBrett) => (b.farben === 2 ? 3 : 1), viele = (n: number) => `${n} ${n === 1 ? "Stern" : "Sterne"}`;

knobelArt("sternbild", {
  leer: (b) => ({ art: "sternbild", farben: b.sterne.map(() => 0) }),
  istStand: (w) => Array.isArray(w.farben) && w.farben.length <= 16 && w.farben.every((f) => f === 0 || f === 1 || f === 2 || f === 3),
  passt: (b, s) => s.farben.length === b.sterne.length && s.farben.every((f) => f <= maxFarbe(b)),
  fehlt: (b, s) => {
    if (b.farben === 1) { const n = mitFarbe(s.farben, 1).length; return n === 8 ? null : n ? `Du hast ${viele(n)} markiert. Ein Würfel hat 8 Ecken.` : "Markiere zuerst acht Sterne."; }
    const [rot, blau] = [mitFarbe(s.farben, 1).length, mitFarbe(s.farben, 2).length];
    if (!rot && !blau) return "Färbe zuerst die Ecken eines Würfels.";
    return rot !== 8 ? `Rot hat ${viele(rot)}. Ein Würfel hat 8 Ecken.` : blau !== 8 ? `Blau hat ${viele(blau)}. Ein Würfel hat 8 Ecken.` : null;
  },
  brettText: (b) => `Drehbare Wolke aus ${b.sterne.length} Sternen, Koordinaten von 0 bis ${b.feld}: ${b.sterne.map((p, i) => STERNNAMEN[i] + ortText(p)).join(", ")}.${b.farben === 2 ? " Sterne lassen sich rot, blau oder in beiden Farben färben." : " Sterne lassen sich markieren."}`,
  standText: (b, s) => (b.farben === 2 ? `rot: ${liste(s.farben, 1)}; blau: ${liste(s.farben, 2)}` : `markiert: ${liste(s.farben, 1)}`),
  // ein Stern der Lösung gegen einen anderen getauscht
  nachbarn: (b, l) => [1 as const, ...(b.farben === 2 ? [2 as const] : [])].flatMap((f) => { const da = mitFarbe(l.farben, f), weg = l.farben.flatMap((w, i) => (w & f ? [] : [i])); return da.slice(0, 4).flatMap((i) => weg.slice(0, 3).map((j) => ({ ...l, farben: l.farben.map((w, k) => (k === i || k === j ? w ^ f : w)) }))); }),
  teile: (s) => s.farben.flatMap((f, i) => [...(f & 1 ? [`${i}r`] : []), ...(f & 2 ? [`${i}b`] : [])]),
  maengel: (b) => (b.sterne.length >= 9 && b.sterne.length <= 16 && b.sterne.every((p) => istOrt(p, 0, b.feld)) ? [] : ["Sternbild: 9 bis 16 Sterne mit Koordinaten im Feld"]),
});

knobelRegel("sternbild.wuerfel", (v) => {
  const b = v.brett as unknown as SternbildBrett, s = v.stand as unknown as SternbildStand, rot = punkteVon(b, s, 1), gutRot = wuerfelKante(rot);
  if (b.farben === 1) { const n = abstaende(rot); return gutRot ? null : n === 3 ? "Das ist kein Würfel, auch wenn nur 3 verschiedene Abstände vorkommen." : `Das ist kein Würfel. Es gibt ${n} verschiedene Abstände statt 3.`; }
  const blau = punkteVon(b, s, 2), gutBlau = wuerfelKante(blau);
  if (gutRot && gutBlau) return s.farben.every((f) => f === 0 || f === 3) ? "Rot und Blau sind derselbe Würfel. Gesucht sind zwei verschiedene." : null;
  if (!gutRot && !gutBlau) return `Beide sind keine Würfel. Rot hat ${abstaende(rot)}, Blau ${abstaende(blau)} verschiedene Abstände statt 3.`;
  const n = abstaende(gutRot ? blau : rot);
  return `${gutRot ? "Rot" : "Blau"} ist ein Würfel, ${gutRot ? "Blau" : "Rot"} nicht${n === 3 ? "" : `. Dort gibt es ${n} verschiedene Abstände statt 3`}.`;
});
