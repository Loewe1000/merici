// Form „koffer“ des Zahlenbretts: je Koffer ein Gewicht, dazu Zettel für je zwei Koffer zusammen. Entweder sind die Zettel vorgegeben (zettel), oder zwei
// Reihen Koffer sollen dieselben Zettel ergeben (reihen). Die Zettel haken sich beim Einstellen ab, zu welchem Paar einer gehört, steht nie da.
import { knobelForm } from "./arten";
import { feldZahl, imBereich } from "./brett";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Stand, ZahlenBrett } from "./typen";

export interface KofferAngabe { /** vorgegebene Zettel der Größe nach */ zettel?: number[]; /** Namen zweier Reihen mit gleich vielen Koffern */ reihen?: [string, string] }
declare module "./typen" {
  interface ZahlenFormen { koffer: true }
  interface ZahlenBrett { koffer?: KofferAngabe }
}

export const paarsummen = (w: readonly number[]): number[] => w.flatMap((a, i) => w.slice(i + 1).map((b) => a + b)).sort((a, b) => a - b);
/** Gewichte je Reihe; halb getippte Zahlen (1 statt 12) zählen noch nicht */
export function kofferReihen(brett: ZahlenBrett, stand: Stand): (number | null)[][] {
  const w = stand.art === "zahlen" ? stand.texte.map((t, i) => { const z = feldZahl(t); return imBereich(brett.felder[i], z) ? z : null; }) : [], je = brett.koffer!.reihen ? w.length / 2 : w.length;
  return brett.koffer!.reihen ? [w.slice(0, je), w.slice(je)] : [w];
}
export interface Zettelstand { kg: number; haken: boolean }
/** welche Zettel haben in der anderen Liste einen Partner? Jeder höchstens einen */
export function abhaken(zettel: readonly number[], andere: readonly number[]): { zettel: Zettelstand[]; zuviel: number[] } {
  const da = [...andere];
  const liste = zettel.map((kg) => { const i = da.indexOf(kg); if (i >= 0) da.splice(i, 1); return { kg, haken: i >= 0 }; });
  return { zettel: liste, zuviel: da };
}
const voll = (r: readonly (number | null)[]): r is number[] => r.every((x) => x !== null);
/** Zettel zum Zeichnen: eine Zeile (vorgegeben) bzw. zwei Zeilen, sobald eine Reihe voll ist */
export function zettelZeilen(brett: ZahlenBrett, stand: Stand): { zettel: Zettelstand[]; zuviel: number[] }[] {
  const reihen = kofferReihen(brett, stand);
  if (!brett.koffer!.reihen) return [abhaken(brett.koffer!.zettel!, paarsummen(reihen[0].filter((x): x is number => x !== null)))];
  const summen = reihen.map((r) => (voll(r) ? paarsummen(r) : []));
  return summen.map((s, i) => ({ zettel: abhaken(s, summen[1 - i]).zettel, zuviel: [] }));
}

knobelForm("zahlen", "koffer", {
  fehlt: (_, s) => (s.texte.some((t) => feldZahl(t) === null) ? "Stelle für jeden Koffer ein Gewicht ein." : undefined),
  brettText: (brett) => (brett.koffer!.reihen
    ? `Zwei Reihen mit je ${brett.felder.length / 2} Koffern: ${brett.koffer!.reihen.map((n, r) => `${n} ${brett.felder.slice((r * brett.felder.length) / 2, ((r + 1) * brett.felder.length) / 2).map((f) => f.fest ?? "_").join(", ")}`).join("; ")} (_ = einstellen, in kg).`
    : `${brett.felder.length} Koffer. Zettel für je zwei Koffer zusammen, in kg: ${brett.koffer!.zettel!.join(", ")}. Gewicht jedes Koffers einstellen.`),
  standText: (brett, s) => { const je = brett.koffer!.reihen ? s.texte.length / 2 : s.texte.length, r = (ab: number) => s.texte.slice(ab, ab + je).map((t) => t || "?").join(", "); return brett.koffer!.reihen ? `${brett.koffer!.reihen[0]} ${r(0)}; ${brett.koffer!.reihen[1]} ${r(je)}` : `Koffer ${r(0)}`; },
  maengel: (brett) => (brett.koffer && !!brett.koffer.zettel !== !!brett.koffer.reihen && (!brett.koffer.zettel || brett.koffer.zettel.length === (brett.felder.length * (brett.felder.length - 1)) / 2) ? [] : ["Koffer: entweder ein Zettel je Paar oder zwei Reihen"]),
});

const lies = (v: Versuch) => ({ brett: v.brett as ZahlenBrett, reihen: kofferReihen(v.brett as ZahlenBrett, v.stand).map((r) => r.map((x) => x ?? 0)) });
/** Daten: von, plus: Reihe und Stelle der Größe nach (−1 = schwerster): Summe zweier Koffer, für den Satz nach dem Lösen */
knobelMessung("koffer.zwei", (v, d) => { const r = lies(v).reihen.map((x) => [...x].sort((a, b) => a - b)), nimm = (o: unknown) => { const [i, k] = o as [number, number]; return r[i]?.at(k) ?? 0; }; return nimm(d.von) + nimm(d.plus); });
/** Alle vorgegebenen Zettel kommen heraus */
knobelRegel("koffer.zettel", (v) => {
  const { brett, reihen } = lies(v), soll = brett.koffer!.zettel!, n = abhaken(soll, paarsummen(reihen[0])).zettel.filter((z) => z.haken).length;
  return n === soll.length ? null : `${n === 0 ? "Noch kein Zettel passt" : n === 1 ? `Erst 1 von ${soll.length} Zetteln passt` : `Erst ${n} von ${soll.length} Zetteln passen`} zu deinen Koffern. Es sollen alle passen.`;
});
/** Beide Reihen ergeben dieselben Zettel und haben nicht dieselben Gewichte */
knobelRegel("koffer.gleicheZettel", (v) => {
  const { brett, reihen } = lies(v), [a, b] = reihen.map((r) => [...r].sort((x, y) => x - y).join());
  if (a === b) return `${brett.koffer!.reihen!.join(" und ")} haben dieselben ${reihen[0].length === 4 ? "vier " : ""}Gewichte. Es sollen verschiedene sein.`;
  const summen = reihen.map(paarsummen), n = abhaken(summen[0], summen[1]).zettel.filter((z) => z.haken).length;
  return n === summen[0].length ? null : `${n === 0 ? "Kein Zettel stimmt" : n === 1 ? `1 von ${summen[0].length} Zetteln stimmt` : `${n} von ${summen[0].length} Zetteln stimmen`} überein. Es sollen alle sein.`;
});
