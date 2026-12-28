// Brettart „schnur“: gerade Stangen im Raum mit Marken, auf jeder sitzt eine Perle. Durch alle Perlen läuft eine Schnur, und sie soll ganz gerade sein.
// Perlen wandern nur auf ganzen Koordinaten, also ist alles ganzzahlig genau.
import { knobelArt } from "./arten";
import { knobelRegel } from "./regeln";
import { kreuz, minus3, mal3, ortText, plus3, skalar, type V, type V3 } from "./raum";

/** p = Marke 0, u = Schritt von Marke zu Marke */
export interface Stange { p: V3; u: V3 }
export interface SchnurBrett { art: "schnur"; /** Koordinaten von 0 bis feld */ feld: number; /** Marken je Stange */ marken: number; stangen: Stange[] }
/** je Stange die Marke ihrer Perle, ab 0 */
export interface SchnurStand { art: "schnur"; lagen: number[] }
declare module "./typen" {
  interface BrettArten { schnur: SchnurBrett }
  interface StandArten { schnur: SchnurStand }
}

/** Stangen und Rohre im Raum heißen nach ihrer Farbe */
export const FARBNAMEN = ["rot", "blau", "grün", "gelb"] as const;
const weg = (a: V, b: V): V3 => minus3(b, a);
export const perle = ({ p, u }: Stange, t: number): V3 => plus3(p, mal3(u, t));
export const perlen = (b: Pick<SchnurBrett, "stangen">, lagen: readonly number[]): V3[] => b.stangen.map((s, i) => perle(s, lagen[i]));

/** Reihenfolge, in der die Schnur durch die Perlen läuft: der kürzeste Weg. Liegen alle auf einer Geraden, ist das ihre Reihenfolge dort. */
export function faden(orte: readonly V[]): number[] {
  let beste: number[] = [], kurz = Infinity;
  const geh = (folge: number[], lang: number) => {
    if (lang >= kurz - 1e-9) return;
    if (folge.length === orte.length) { beste = folge; kurz = lang; return; }
    orte.forEach((o, i) => { if (!folge.includes(i)) geh([...folge, i], lang + (folge.length ? Math.hypot(...weg(orte[folge.at(-1)!], o)) : 0)); });
  };
  geh([], 0);
  return beste;
}
export const aufGerade = (orte: readonly V[]): boolean => orte.slice(2).every((o) => kreuz(weg(orte[0], orte[1]), weg(orte[0], o)).every((x) => x === 0));
/** Stangen, an denen die Schnur knickt, in der Reihenfolge der Schnur; grad = so weit weicht sie von geradeaus ab */
export function knicke(orte: readonly V[]): { stange: number; grad: number }[] {
  const f = faden(orte);
  return f.slice(1, -1).flatMap((s, i) => {
    const a = weg(orte[f[i]], orte[s]), b = weg(orte[s], orte[f[i + 2]]);
    return kreuz(a, b).every((x) => x === 0) && skalar(a, b) > 0 ? [] : [{ stange: s, grad: Math.max(1, Math.round((Math.atan2(Math.hypot(...kreuz(a, b)), skalar(a, b)) * 180) / Math.PI)) }];
  });
}
/** alle geraden Schnüre, durch Probieren aller Marken */
export function schnurLoesungen({ stangen, marken }: Pick<SchnurBrett, "stangen" | "marken">): number[][] {
  const out: number[][] = [], alle = stangen.map((s) => Array.from({ length: marken }, (_, t) => perle(s, t)));
  const geh = (lagen: number[]) => {
    const k = lagen.length;
    if (k > 2) { const [a, b, c] = [alle[0][lagen[0]], alle[1][lagen[1]], alle[k - 1][lagen[k - 1]]]; if (kreuz(weg(a, b), weg(a, c)).some((x) => x !== 0)) return; }
    if (k === stangen.length) { out.push(lagen); return; }
    for (let t = 0; t < marken; t++) geh([...lagen, t]);
  };
  geh([]);
  return out;
}

const ganz = (n: unknown, bis: number): boolean => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= bis;
knobelArt("schnur", {
  leer: (b) => ({ art: "schnur", lagen: b.stangen.map(() => 0) }),
  istStand: (w) => Array.isArray(w.lagen) && w.lagen.length >= 3 && w.lagen.length <= 4 && w.lagen.every((t) => ganz(t, 20)),
  passt: (b, s) => s.lagen.length === b.stangen.length && s.lagen.every((t) => t < b.marken),
  fehlt: (_, s) => (s.lagen.every((t) => t === 0) ? "Schieb zuerst eine Perle auf ihrer Stange." : null),
  brettText: (b) => `${b.stangen.length} Stangen im Raum mit je ${b.marken} Marken: ${b.stangen.map((s, i) => `${FARBNAMEN[i]} von ${ortText(s.p)} bis ${ortText(perle(s, b.marken - 1))}`).join("; ")}. Auf jeder sitzt eine Perle, durch alle läuft eine Schnur.`,
  standText: (b, s) => perlen(b, s.lagen).map((p, i) => `${FARBNAMEN[i]} ${ortText(p)}`).join(", "),
  nachbarn: (b, l) => l.lagen.flatMap((t, i) => [t - 1, t + 1].filter((n) => n >= 0 && n < b.marken).map((n) => ({ ...l, lagen: l.lagen.map((x, k) => (k === i ? n : x)) }))),
  teile: (s) => s.lagen.map((t, i) => `${i}:${t}`),
  verraet: (b, l, tipp) => perlen(b, l.lagen).every((p) => tipp.includes(ortText(p))),
  maengel: (b) => (b.stangen.length >= 3 && b.stangen.length <= 4 && b.stangen.every((s) => [s.p, perle(s, b.marken - 1)].every((p) => p.every((n) => n >= 0 && n <= b.feld))) ? [] : ["Schnur: drei oder vier Stangen, ganz im Feld"]),
});
/** Alle Perlen liegen auf einer Geraden */
knobelRegel("schnur.gerade", (v) => {
  const b = v.brett as unknown as SchnurBrett, k = knicke(perlen(b, (v.stand as unknown as SchnurStand).lagen));
  return k.length ? `Die Schnur knickt ${k.map(({ stange, grad }) => `bei ${FARBNAMEN[stange][0].toUpperCase()}${FARBNAMEN[stange].slice(1)} um ${grad}°`).join(" und ")}. Sie soll gerade sein.` : null;
});
