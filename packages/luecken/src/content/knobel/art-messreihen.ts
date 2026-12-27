// Brettart „messreihen“: Zettel mit Zahlen in Reihen legen, in jeder Reihe gilt ein fester Faktor. Entweder zwei oder drei Reihen von links nach
// rechts oder ein Quadrat aus 3 × 3 Plätzen, in dem jede Zeile und jede Spalte zählt. Verglichen wird genau (Kreuzprodukt).
import { formatNumber } from "../check";
import { bruch, bruchText, kommaText } from "./bruch";
import { knobelArt } from "./arten";
import { istPlaetze, leerePlaetze, plaetzeFrei, plaetzeNachbarn, plaetzePassen, plaetzeTeile } from "./plaetze";
import { knobelRegel, type Versuch } from "./regeln";

export interface MessreihenBrett {
  art: "messreihen";
  zettel: number[];
  reihen: 2 | 3;
  /** Plätze je Reihe */
  laenge: 3 | 4;
  /** auch die Spalten zählen */
  quadrat?: true;
}
export interface MessreihenStand { art: "messreihen"; plaetze: (number | null)[] }
declare module "./typen" {
  interface BrettArten { messreihen: MessreihenBrett }
  interface StandArten { messreihen: MessreihenStand }
}

/** Platznummern jeder Reihe; beim Quadrat erst die drei Zeilen, dann die drei Spalten */
export const linien = (b: MessreihenBrett): number[][] => [
  ...Array.from({ length: b.reihen }, (_, r) => Array.from({ length: b.laenge }, (_, i) => r * b.laenge + i)),
  ...(b.quadrat ? Array.from({ length: b.laenge }, (_, s) => Array.from({ length: b.reihen }, (_, r) => r * b.laenge + s)) : []),
];
/** Faktor von a nach b: „3“, „3/2“, sonst „0,1“ oder „≈ 1,37“; genau: auch größere Brüche wie „8/27“ */
export function faktorText(a: number, b: number, stellen = 2, genau = false): string {
  if (b / a >= 10 && stellen === 2) stellen = 1;
  const f = bruch(b, a), komma = kommaText(f);
  if (f[1] > 1 && f[1] <= 9 && f[0] <= (genau ? 99 : 25)) return bruchText(f);
  if (!komma.includes("/") && (komma.split(",")[1] ?? "").length <= stellen) return komma;
  return (genau && f[0] < 100 && f[1] < 100) ? bruchText(f) : `≈ ${formatNumber(Math.round((b / a) * 10 ** stellen) / 10 ** stellen)}`;
}
/** erste Stelle einer Linie, an der der Faktor wechselt: Nummer der mittleren Zahl; −1 = fester Faktor */
export const wechsel = (zahlen: readonly number[]): number => { for (let i = 1; i < zahlen.length - 1; i++) if (zahlen[i - 1] * zahlen[i + 1] !== zahlen[i] * zahlen[i]) return i; return -1; };

knobelArt("messreihen", {
  leer: (b) => ({ art: "messreihen", plaetze: leerePlaetze(b.reihen * b.laenge) }),
  istStand: (w) => istPlaetze(w.plaetze),
  passt: (b, s) => plaetzePassen(s, b.reihen * b.laenge, b.zettel.length),
  fehlt: (_, s) => plaetzeFrei(s),
  brettText: (b) => `Zettel ${b.zettel.map(formatNumber).join(", ")}; ${b.quadrat ? "Quadrat aus 3 mal 3 Plätzen" : `${b.reihen === 2 ? "zwei" : "drei"} Reihen mit je ${b.laenge} Plätzen`}`,
  standText: (b, s) => Array.from({ length: b.reihen }, (_, r) => s.plaetze.slice(r * b.laenge, (r + 1) * b.laenge).map((k) => (k === null ? "_" : formatNumber(b.zettel[k]))).join(" → ")).join(" / "),
  nachbarn: (b, l) => plaetzeNachbarn(l, b.zettel.length),
  teile: plaetzeTeile,
  maengel: (b) => (new Set(b.zettel).size === b.zettel.length ? [] : ["Messreihen: Ein Zettel kommt doppelt vor."]),
});

/** In jeder Reihe (beim Quadrat auch in jeder Spalte) bleibt der Faktor gleich, ohne Quadrat ist er größer als 1; stellen = die drei Plätze am Wechsel */
knobelRegel("messreihen.fest", (v: Versuch) => {
  const b = v.brett as MessreihenBrett, s = v.stand as MessreihenStand, alle = linien(b).map((l) => ({ l, z: l.map((p) => b.zettel[s.plaetze[p]!]) }));
  if (!b.quadrat) { const nr = alle.findIndex(({ z }) => z.some((x, i) => i > 0 && x < z[i - 1])); if (nr >= 0) return { text: `Reihe ${nr + 1} wird kleiner. Die Kulturen wachsen.`, stellen: alle[nr].l.map((p) => [p]) }; }
  for (const [nr, { l, z }] of alle.entries()) {
    const i = wechsel(z);
    if (i < 0) continue;
    const ort = !b.quadrat ? `Reihe ${nr + 1}` : nr < b.reihen ? `Zeile ${nr + 1}` : `Spalte ${nr - b.reihen + 1}`;
    let [vor, nach] = [faktorText(z[i - 1], z[i]), faktorText(z[i], z[i + 1])];
    if (vor === nach) [vor, nach] = [faktorText(z[i - 1], z[i], 4), faktorText(z[i], z[i + 1], 4)];
    return { text: `${ort}: erst mal ${vor}, dann mal ${nach}. Gesucht ist ein fester Faktor.`, stellen: [[l[i - 1]], [l[i]], [l[i + 1]]] };
  }
  return null;
});
