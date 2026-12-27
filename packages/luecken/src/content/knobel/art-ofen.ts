// Brettart „ofen“: drei Kartoffeln (klein, mittel, groß) im Ofen, der alle 5 Minuten an oder aus ist. In jedem Abschnitt schrumpft der Unterschied zwischen
// Kartoffel und Ofen um 1/anteil (beschränktes Wachstum). Zu bestimmten Zeiten soll eine bestimmte Kartoffel mit Vorsprung am heißesten sein.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, zeig, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface OfenZiel { /** am Ende dieses Abschnitts (ab 1) */ nach: number; /** 0 klein, 1 mittel, 2 groß */ sorte: number }
export interface OfenBrett { art: "ofen"; /** Temperatur an, °C */ ofen: number; /** Temperatur aus, zugleich Anfang */ kueche: number; /** Nenner für klein, mittel, groß */ anteile: [number, number, number]; abschnitte: number; /** °C */ vorsprung: number; ziele: OfenZiel[] }
/** an[i] = 1: Ofen im Abschnitt i + 1 an */
export interface OfenStand { art: "ofen"; an: number[] }
declare module "./typen" {
  interface BrettArten { ofen: OfenBrett }
  interface StandArten { ofen: OfenStand }
}
export const SORTEN = ["kleine", "mittlere", "große"] as const;
export const MINUTEN = 5;

/** Temperaturen der drei Kartoffeln nach 0, 1, 2 … Abschnitten */
export function temperaturen(brett: OfenBrett, an: readonly number[]): number[][] {
  const out = [[brett.kueche, brett.kueche, brett.kueche]];
  for (const a of an) { const z = a ? brett.ofen : brett.kueche; out.push(out.at(-1)!.map((t, k) => t + (z - t) / brett.anteile[k])); }
  return out;
}
/** Wer führt, mit wie viel Vorsprung? null = alle gleich warm */
export function fuehrt(t: readonly number[]): { sorte: number; vorsprung: number } | null {
  const [a, b] = [0, 1, 2].sort((x, y) => t[y] - t[x]);
  return t[a] - t[b] < 1e-9 ? null : { sorte: a, vorsprung: t[a] - t[b] };
}
/** Temperaturen zum Anzeigen: ganze Grad, bei knappem Vorsprung so viele Nachkommastellen, dass man sieht, wer führt */
export function grade(t: readonly number[]): string[] {
  const f = fuehrt(t), mit = (n: number) => t.map((x) => x.toFixed(n)), vorn = (w: string[]) => !f || w.filter((x) => x === w[f.sorte]).length === 1;
  return ([0, 1].map(mit).find(vorn) ?? mit(2)).map((x) => x.replace(".", ","));
}
export const zielGilt = (brett: OfenBrett, ziel: OfenZiel, t: readonly number[]): boolean => { const f = fuehrt(t); return f?.sorte === ziel.sorte && f.vorsprung >= brett.vorsprung - 1e-9; };

const b = (v: Versuch) => v.brett as Brett as OfenBrett, an = (v: Versuch) => (v.stand as OfenStand).an;
const wann = (w: OfenBrett, z: OfenZiel) => (z.nach === w.abschnitte ? "Am Ende" : `Nach ${z.nach * MINUTEN} Minuten`);
knobelArt("ofen", {
  leer: (w) => ({ art: "ofen", an: Array(w.abschnitte).fill(0) }),
  istStand: (w) => Array.isArray(w.an) && w.an.length <= 14 && w.an.every((a) => a === 0 || a === 1),
  passt: (w, s) => s.an.length === w.abschnitte,
  fehlt: (_, s) => (s.an.some((a) => a) ? null : "Schalte den Ofen mindestens einmal an."),
  brettText: (w) => `Drei Kartoffeln im Ofen, ${w.abschnitte} Abschnitte zu 5 Minuten. Ofen an ${w.ofen} °C, aus ${w.kueche} °C, Anfang ${w.kueche} °C. Je Abschnitt schrumpft der Unterschied zur Ofentemperatur: klein um 1/${w.anteile[0]}, mittel um 1/${w.anteile[1]}, groß um 1/${w.anteile[2]}. ${w.ziele.map((z) => `${wann(w, z)} soll die ${SORTEN[z.sorte]} mindestens ${w.vorsprung} °C Vorsprung haben.`).join(" ")}`,
  standText: (_, s) => `Ofen an in Abschnitt ${s.an.flatMap((a, i) => (a ? [i + 1] : [])).join(", ") || "keinem"}`,
  nachbarn: (_, l) => l.an.map((a, i): OfenStand => ({ art: "ofen", an: l.an.map((q, j) => (j === i ? 1 - a : q)) })),
  teile: (s) => s.an.map((a, i) => `${i}.${a}`),
  maengel: (w) => (w.ziele.length && w.ziele.every((z) => z.nach <= w.abschnitte && z.sorte < 3) && w.anteile[0] < w.anteile[1] && w.anteile[1] < w.anteile[2] ? [] : ["Ofen: Ziele innerhalb der Zeit, kleine Kartoffel am schnellsten"]),
});
knobelMessung("ofen.heizzeit", (v) => an(v).filter((a) => a).length * MINUTEN);
/** Zu jeder Prüfzeit führt die verlangte Kartoffel mit genug Vorsprung */
knobelRegel("ofen.vorn", (v) => {
  const w = b(v), t = temperaturen(w, an(v));
  for (const z of w.ziele) {
    const da = t[z.nach], f = fuehrt(da);
    if (zielGilt(w, z, da)) continue;
    if (!f) return `${wann(w, z)} sind alle drei gleich warm. Es soll die ${SORTEN[z.sorte]} führen.`;
    if (f.sorte !== z.sorte) return `${wann(w, z)} führt die ${SORTEN[f.sorte]} mit ${grade(da)[f.sorte]} °C. Es soll die ${SORTEN[z.sorte]} sein.`;
    return `${wann(w, z)} ist die ${SORTEN[z.sorte]} nur ${zeig(Math.floor(f.vorsprung * 10) / 10)}\u00a0°C heißer, nötig sind ${w.vorsprung}\u00a0°C.`;
  }
  return null;
});
