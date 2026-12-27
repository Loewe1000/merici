// Form „steinwaage“ des Zahlenbretts: je Feld das genaue Gewicht eines Steins (Hundertstel kg). Die Waage zeigt nur Zehntel an.
// Alles in ganzen Hundertsteln, damit beim Runden nichts verrutscht.
import { knobelForm } from "./arten";
import { feldZahl } from "./brett";
import { knobelRegel } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

export interface SteinwaageAngabe { /** Anzeige jedes Steins allein, in Zehnteln */ allein?: number[]; /** je Wiegung die Zahl der Steine jeder Sorte */ wiegungen: number[][]; /** Anzeigen dazu, in Zehnteln */ anzeige: number[] }
declare module "./typen" {
  interface ZahlenFormen { steinwaage: true }
  interface ZahlenBrett { steinwaage?: SteinwaageAngabe }
}

export const STEINE = ["Kugel", "Würfel", "Kegel"] as const;
const MEHRZAHL = ["Kugeln", "Würfel", "Kegel"];
export const zehntelText = (z: number): string => `${Math.floor(z / 10)},${z % 10}`;
/** Gewichte in Hundertsteln; null = noch leer */
export const gewichte = (stand: Stand): (number | null)[] => (stand.art === "zahlen" ? stand.texte.map((t) => { const z = feldZahl(t); return z === null ? null : Math.round(z * 100); }) : []);
/** „Kugel und Würfel“, „Zwei Kugeln“, „Alle drei“ */
export function wiegungName(w: readonly number[]): string {
  const doppelt = w.findIndex((n) => n > 1);
  if (doppelt >= 0) return `Zwei ${MEHRZAHL[doppelt]}`;
  const da = w.flatMap((n, i) => (n ? [STEINE[i]] : []));
  return da.length === 3 ? "Alle drei" : da.join(" und ");
}
export interface Wiegung { steine: number[]; allein: boolean; name: string; soll: number }
/** alle Zeilen in der Reihenfolge des Prüfens: erst jeder Stein allein, dann die Wiegungen auf dem Zettel */
export const wiegungenVon = (brett: ZahlenBrett): Wiegung[] => {
  const a = brett.steinwaage!, n = brett.felder.length;
  return [
    ...(a.allein ?? []).map((soll, i) => { const steine = Array.from({ length: n }, (_, k) => (k === i ? 1 : 0)); return { steine, allein: true, name: STEINE[i] as string, soll }; }),
    ...a.wiegungen.map((steine, i) => ({ steine, allein: false, name: wiegungName(steine), soll: a.anzeige[i] })),
  ];
};
/** Anzeige der Waage in Zehnteln */
export const zeigtAn = (steine: readonly number[], g: readonly number[]): number => Math.floor((steine.reduce((s, n, i) => s + n * g[i], 0) + 5) / 10);

knobelForm("zahlen", "steinwaage", {
  brettText: (brett) => `Waage, die auf Zehntel rundet. Steine: ${brett.felder.map((f) => f.titel).join(", ")}. Zettel: ${wiegungenVon(brett).map((w) => `${w.name} ${zehntelText(w.soll)} kg`).join(", ")}.`,
  maengel: (brett) => (brett.steinwaage && brett.steinwaage.anzeige.length === brett.steinwaage.wiegungen.length && brett.felder.every((f) => f.komma === 2 && f.vorn) ? [] : ["Steinwaage: je Wiegung eine Anzeige, Felder mit zwei Stellen nach dem Komma"]),
});

/** Alle Anzeigen stimmen; gemeldet wird die erste falsche Zeile, zuerst die einzelnen Steine */
knobelRegel("steinwaage.anzeigen", (v) => {
  if (v.brett.art !== "zahlen") return null;
  const g = gewichte(v.stand);
  if (g.some((x) => x === null)) return "Ein Gewicht fehlt noch.";
  const w = wiegungenVon(v.brett).find((x) => zeigtAn(x.steine, g as number[]) !== x.soll);
  return w ? `${w.name}: Die Waage zeigt bei dir ${zehntelText(zeigtAn(w.steine, g as number[]))} kg. Auf dem Zettel steht ${zehntelText(w.soll)} kg.` : null;
});
