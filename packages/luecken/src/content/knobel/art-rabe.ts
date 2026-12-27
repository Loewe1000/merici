// Brettart „rabe“: Bäume auf dem Gitter in eine Reihenfolge bringen, jeder Flug länger als der davor. Der Weg wächst an beiden Enden.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { gitterOrt, laengenQuadrat, laengeText } from "./laengen";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface RabeBrett { art: "rabe"; xMax: number; yMax: number; /** in der Reihenfolge der Buchstaben A, B, C … */ baeume: Zelle[]; /** an jeder Linie steht sofort ihre Länge */ laengen?: true }
export interface RabeStand { art: "rabe"; /** Nummern der Bäume in Flugrichtung */ weg: number[] }
declare module "./typen" {
  interface BrettArten { rabe: RabeBrett }
  interface StandArten { rabe: RabeStand }
}

export const baumName = (i: number): string => String.fromCharCode(65 + i);
/** Quadrate der Fluglängen */
export const flugQuadrate = (baeume: readonly Zelle[], weg: readonly number[]): number[] => weg.slice(1).map((b, i) => laengenQuadrat(baeume[weg[i]], baeume[b]));
/** Nummer (ab 0) des ersten Flugs, der nicht länger ist als der davor; -1 = keiner */
export const ersterVerstoss = (q: readonly number[]): number => q.findIndex((x, i) => i > 0 && x <= q[i - 1]);
/** Alle Wege durch alle Bäume mit wachsenden Flügen */
export function rabenWege(baeume: readonly Zelle[]): number[][] {
  const n = baeume.length, d = baeume.map((a) => baeume.map((b) => laengenQuadrat(a, b))), out: number[][] = [];
  const geh = (weg: number[], letzte: number) => { if (weg.length === n) { out.push(weg); return; } for (let k = 0; k < n; k++) if (!weg.includes(k) && d[weg[weg.length - 1]][k] > letzte) geh([...weg, k], d[weg[weg.length - 1]][k]); };
  for (let i = 0; i < n; i++) geh([i], 0);
  return out;
}

const teile = (v: Versuch) => ({ baeume: (v.brett as Brett as RabeBrett).baeume, weg: (v.stand as RabeStand).weg });
knobelArt("rabe", {
  leer: () => ({ art: "rabe", weg: [] }),
  istStand: (w) => Array.isArray(w.weg) && w.weg.length <= 12 && w.weg.every((k) => Number.isInteger(k) && k >= 0 && k < 12),
  passt: (b, s) => s.weg.every((k) => k < b.baeume.length) && new Set(s.weg).size === s.weg.length,
  fehlt: (b, s) => (s.weg.length === 0 ? "Tippe zuerst einen Baum an." : s.weg.length < b.baeume.length ? `Der Rabe war erst bei ${s.weg.length} von ${b.baeume.length} Bäumen.` : null),
  brettText: (b) => `Bäume auf dem Gitter: ${b.baeume.map((p, i) => `${baumName(i)} ${gitterOrt(p)}`).join(", ")}.`,
  standText: (_, s) => s.weg.map(baumName).join(" → ") || "leer",
  nachbarn: (_, l) => l.weg.slice(1).map((_, i) => ({ ...l, weg: l.weg.map((k, j) => (j === i ? l.weg[i + 1] : j === i + 1 ? l.weg[i] : k)) })),
  teile: (s) => s.weg.slice(1).map((b, i) => `${s.weg[i]} ${b}`),
});
knobelMessung("rabe.baeume", (v) => teile(v).weg.length);
/** die zwei Flüge mit dem knappsten Zuwachs: was 0 = kürzerer, 1 = längerer */
const knapp = (q: readonly number[]): number => q.slice(1).reduce((k, x, i) => (Math.sqrt(x) - Math.sqrt(q[i]) < Math.sqrt(q[k + 1]) - Math.sqrt(q[k]) ? i : k), 0);
knobelMessung("rabe.knapp", (v, d) => { const { baeume, weg } = teile(v), q = flugQuadrate(baeume, weg); return q.length < 2 ? null : laengeText(q[knapp(q) + Number(d.was)]); });
/** ganzer Weg, gerundet */
knobelMessung("rabe.strecke", (v) => { const { baeume, weg } = teile(v); return formatNumber(Math.round(flugQuadrate(baeume, weg).reduce((s, q) => s + Math.sqrt(q), 0))); });
/** Bedingung für den Schlusssatz: zwei Flüge unterscheiden sich um weniger als unter */
knobelRegel("rabe.knapp", (v, d) => { const { baeume, weg } = teile(v), q = flugQuadrate(baeume, weg), k = knapp(q); return q.length > 1 && Math.sqrt(q[k + 1]) - Math.sqrt(q[k]) < Number(d.unter) ? null : "Kein Flug ist knapp länger."; });
knobelRegel("rabe.weiter", (v) => {
  const { baeume, weg } = teile(v), q = flugQuadrate(baeume, weg), k = ersterVerstoss(q);
  if (k < 0) return null;
  return q[k] === q[k - 1] ? `Flug ${k + 1} ist ${laengeText(q[k])} lang, genauso lang wie Flug ${k}.` : `Flug ${k + 1} ist ${laengeText(q[k])} lang, Flug ${k} war schon ${laengeText(q[k - 1])} lang.`;
});
