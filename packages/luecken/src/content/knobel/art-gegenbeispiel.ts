// Brettart „gegenbeispiel“: Behauptungen über Graphen, darunter ein Graph aus Punkten in ganzen Höhen. Die Kurve steigt oder fällt zwischen zwei Punkten nur,
// Hoch- und Tiefpunkte liegen also immer auf Punkten. Jede Behauptung hat eine Nummer; ab 16 sind sie wahr und nie zu widerlegen.
import { knobelArt } from "./arten";
import { hoehenDaneben, istHoehen, liste, passenHoehen, teileHoehen, zahl } from "./profil";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface GegenbeispielBrett {
  art: "gegenbeispiel"; punkte: number; /** Höhen von −hoch bis hoch */ hoch: number;
  saetze: { wer: string; nr: number; text: string }[];
  /** Risse erscheinen erst nach „Prüfen“ */
  erst?: true;
}
export interface GegenbeispielStand { art: "gegenbeispiel"; hoehen: number[] }
declare module "./typen" {
  interface BrettArten { gegenbeispiel: GegenbeispielBrett }
  interface StandArten { gegenbeispiel: GegenbeispielStand }
}

export const immerWahr = (nr: number): boolean => nr >= 16;
/** Stellen: ganze Zahl = Punkt, ,5 = Nullstelle zwischen zwei Punkten */
export function merkmale(f: readonly number[]) {
  const innen = f.map((_, i) => i).slice(1, -1), hoch = innen.filter((i) => f[i - 1] < f[i] && f[i] > f[i + 1]), tief = innen.filter((i) => f[i - 1] > f[i] && f[i] < f[i + 1]);
  const nullstellen = f.flatMap((x, i) => [...(x === 0 ? [i] : []), ...(i < f.length - 1 && x * f[i + 1] < 0 ? [i + 0.5] : [])]);
  return { hoch, tief, extrem: [...hoch, ...tief].sort((a, b) => a - b), nullstellen };
}
/** Wo widerlegt der Graph die Behauptung? null = gar nicht */
export function widerlegt(f: readonly number[], nr: number): number[] | null {
  const { hoch, tief, extrem, nullstellen } = merkmale(f), n = f.length - 1, da = (l: number[] | undefined | false): number[] | null => (l && l.length ? l : null);
  const paare = (l: number[]) => l.slice(1).map((b, i) => [l[i], b] as const);
  const auf = f[1] > f[0] && f[n] > f[n - 1];
  if (nr === 0) { const h = hoch.find((i) => tief.some((j) => f[j] >= f[i])); return h === undefined ? null : [h, tief.find((j) => f[j] >= f[h])!]; }
  if (nr === 1) { const oben = Math.max(...hoch.map((i) => f[i])), rand = f[0] > f[n] ? 0 : n; return hoch.length && f[rand] > oben ? [rand] : null; }
  if (nr === 2) { const unten = Math.min(...tief.map((i) => f[i])), rand = f[0] < f[n] ? 0 : n; return tief.length && f[rand] < unten ? [rand] : null; }
  if (nr === 3) return da(extrem.filter((i) => f[i] === 0));
  if (nr === 5) return paare(nullstellen).map(([a, b]) => extrem.filter((i) => a < i && i < b)).find((l) => l.length >= 2) ?? null;
  if (nr === 6) { const p = paare(extrem).find(([a, b]) => !nullstellen.some((x) => a < x && x < b)); return p ? [...p] : null; }
  if (nr === 7) return auf && f[n] <= f[0] ? [0, n] : null;
  if (nr === 8) return nullstellen.length === 3 && extrem.length < 3 ? nullstellen : null;
  if (nr === 10) return hoch.length > tief.length ? hoch : null;
  if (nr === 11) return tief.length > hoch.length ? tief : null;
  if (nr === 14) return da(hoch.filter((i) => f[i] < 0));
  if (nr === 15) return da(tief.filter((i) => f[i] > 0));
  return null;
}
export const gleichHoch = (f: readonly number[]): number => f.slice(1).findIndex((x, i) => x === f[i]);

knobelArt("gegenbeispiel", {
  leer: (b) => ({ art: "gegenbeispiel", hoehen: Array.from({ length: b.punkte }, (_, i) => (i % 2 ? -1 : 1)) }),
  istStand: (w) => istHoehen(w.hoehen),
  passt: (b, s) => passenHoehen(s.hoehen, b.punkte, -b.hoch, b.hoch, []),
  fehlt: () => null,
  brettText: (b) => `Graph durch ${b.punkte} Punkte mit Höhen von ${zahl(-b.hoch)} bis ${b.hoch}. Behauptungen: ${b.saetze.map((s) => `${s.wer}: ${s.text}`).join(" ")}`,
  standText: (_, s) => s.hoehen.map(zahl).join(", "),
  nachbarn: (b, l) => hoehenDaneben(l.hoehen, -b.hoch, b.hoch, []).map((hoehen) => ({ art: "gegenbeispiel", hoehen })),
  teile: (s) => teileHoehen(s.hoehen),
  maengel: (b) => (b.saetze.filter((s) => immerWahr(s.nr)).length === 1 ? [] : ["Gegenbeispiel: Genau eine Behauptung ist wahr."]),
});
knobelRegel("gegenbeispiel.alle", (v: Versuch) => {
  const b = v.brett as Brett as GegenbeispielBrett, f = (v.stand as GegenbeispielStand).hoehen, i = gleichHoch(f);
  if (i >= 0) return { text: "Zwei Nachbarpunkte liegen gleich hoch. Das ist hier nicht erlaubt.", stellen: [[i, i + 1]] };
  if (b.saetze.every((s) => immerWahr(s.nr) || widerlegt(f, s.nr))) return null;
  const weg = b.saetze.filter((s) => widerlegt(f, s.nr)).map((s) => s.wer), noch = b.saetze.filter((s) => !widerlegt(f, s.nr)).map((s) => s.wer);
  return `Widerlegt: ${weg.length ? liste(weg) : "niemand"}. Noch nicht widerlegt: ${liste(noch)}.`;
});
