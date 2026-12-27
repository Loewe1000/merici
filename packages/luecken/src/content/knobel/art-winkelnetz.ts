// Brettart „winkelnetz“: mehrere Geraden, an jeder Kreuzung ein markierter Winkel. Antippen misst einen Winkel; alles, was man daraus berechnen kann,
// wird mit bekannt. Jeder Winkel verbindet zwei Richtungen; bekannt ist er, sobald seine Richtungen über gemessene Winkel zusammenhängen
// (Winkelsumme, Neben- und Scheitelwinkel). Parallelen haben dieselbe Schar und damit dieselbe Richtung.
import { knobelArt } from "./arten";
import type { Punkt } from "./ebene";
import { knobelMessung, knobelRegel } from "./regeln";

/** Punkt auf der Geraden, Richtung in Grad gegen den Uhrzeigersinn, Schar (gleiche Zahl = parallel) */
export type Netzgerade = [x: number, y: number, richtung: number, schar: number];
/** Nummern der zwei Geraden, Anfang des Bogens in Grad, Größe des Winkels */
export type Netzwinkel = [g: number, h: number, von: number, groesse: number];
export interface WinkelnetzBrett {
  art: "winkelnetz"; breite: number; hoehe: number; geraden: Netzgerade[]; winkel: Netzwinkel[];
  /** gesuchter Winkel */ rot: number;
  /** dieser Winkel soll unbekannt bleiben */ blau?: number;
  /** zugeklebt: lassen sich nicht messen */ zu: number[];
  hoechstens: number;
  /** Tipp 3 zeigt diesen Winkel mit einem Ring */ tipp?: number;
}
export interface WinkelnetzStand { art: "winkelnetz"; gemessen: number[] }
declare module "./typen" {
  interface BrettArten { winkelnetz: WinkelnetzBrett }
  interface StandArten { winkelnetz: WinkelnetzStand }
}

const BOGEN = Math.PI / 180;
export function kreuzung(brett: WinkelnetzBrett, [g, h]: Netzwinkel): Punkt {
  const [a, b, r] = brett.geraden[g], [c, d, s] = brett.geraden[h], ux = Math.cos(r * BOGEN), uy = Math.sin(r * BOGEN), vx = Math.cos(s * BOGEN), vy = Math.sin(s * BOGEN);
  const t = ((c - a) * vy - (d - b) * vx) / (ux * vy - uy * vx);
  return [a + t * ux, b + t * uy];
}
/** Mitte des Feldes, das man antippt (auf der Winkelhalbierenden; spitze Winkel weiter draußen) */
export function winkelFeld(brett: WinkelnetzBrett, w: Netzwinkel): Punkt {
  const [x, y] = kreuzung(brett, w), m = (w[2] + w[3] / 2) * BOGEN, weit = w[3] < 45 ? 0.95 : 0.72;
  return [x + weit * Math.cos(m), y + weit * Math.sin(m)];
}
export const messbar = (brett: WinkelnetzBrett, i: number): boolean => i !== brett.rot && i !== brett.blau && !brett.zu.includes(i);
/** Nummern aller Winkel, die nach diesen Messungen bekannt sind (die gemessenen mit) */
export function bekannteWinkel(brett: WinkelnetzBrett, gemessen: readonly number[]): number[] {
  const zu = brett.geraden.map((_, i) => i), wurzel = (x: number): number => (zu[x] === x ? x : wurzel(zu[x])), schar = (g: number) => brett.geraden[g][3];
  for (const i of gemessen) zu[wurzel(schar(brett.winkel[i][0]))] = wurzel(schar(brett.winkel[i][1]));
  return brett.winkel.flatMap(([g, h], i) => (wurzel(schar(g)) === wurzel(schar(h)) ? [i] : []));
}
export const geradenName = (i: number): string => String.fromCharCode(97 + i);

knobelArt("winkelnetz", {
  leer: () => ({ art: "winkelnetz", gemessen: [] }),
  istStand: (w) => Array.isArray(w.gemessen) && w.gemessen.length <= 40 && w.gemessen.every((n) => Number.isInteger(n) && n >= 0 && n < 100),
  passt: (brett, s) => s.gemessen.length <= brett.hoechstens && new Set(s.gemessen).size === s.gemessen.length && s.gemessen.every((i) => i < brett.winkel.length && messbar(brett, i)),
  fehlt: (_, s) => (s.gemessen.length ? null : "Miss zuerst einen Winkel."),
  brettText: (brett) => {
    const name = (i: number) => `${geradenName(brett.winkel[i][0])}${geradenName(brett.winkel[i][1])}`, scharen = brett.geraden.map((g) => g[3]), parallel = brett.geraden.flatMap((g, i) => { const j = scharen.indexOf(g[3]); return j < i ? [`${geradenName(j)} und ${geradenName(i)}`] : []; });
    return `${brett.geraden.length} Geraden ${brett.geraden.map((_, i) => geradenName(i)).join(", ")}.${parallel.length ? ` Parallel: ${parallel.join("; ")}.` : ""} Markierte Winkel: ${brett.winkel.map((_, i) => name(i)).join(", ")}. Rot (gesucht): ${name(brett.rot)}.${brett.blau === undefined ? "" : ` Blau (soll unbekannt bleiben): ${name(brett.blau)}.`} Zugeklebt: ${brett.zu.map(name).join(", ") || "keiner"}. Höchstens ${brett.hoechstens} Messungen.`;
  },
  standText: (brett, s) => s.gemessen.map((i) => { const [g, h, , w] = brett.winkel[i]; return `Winkel ${geradenName(g)}${geradenName(h)} gemessen (${w}°)`; }).join("; ") || "leer",
  nachbarn: (_, l) => l.gemessen.map((_, i) => ({ ...l, gemessen: l.gemessen.filter((_, k) => k !== i) })),
  teile: (s) => s.gemessen,
});

const lage = (v: { brett: unknown; stand: unknown }) => { const brett = v.brett as WinkelnetzBrett, { gemessen } = v.stand as WinkelnetzStand; return { brett, gemessen, bekannt: bekannteWinkel(brett, gemessen) }; };
knobelMessung("winkelnetz.gemessen", (v) => lage(v).gemessen.length);
knobelMessung("winkelnetz.bekannt", (v) => lage(v).bekannt.length);
knobelRegel("winkelnetz.blauDunkel", (v) => { const { brett, bekannt } = lage(v); return brett.blau !== undefined && bekannt.includes(brett.blau) ? "Auch der blaue Winkel lässt sich berechnen. Er soll geheim bleiben." : null; });
knobelRegel("winkelnetz.rotBekannt", (v) => { const { brett, bekannt } = lage(v); return bekannt.includes(brett.rot) ? null : "Der rote Winkel lässt sich noch nicht berechnen."; });
