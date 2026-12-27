// Brettart „wanderweg“: Karte mit Höhenlinien (Geraden am Hang oder geschlossene Ringe um einen Berg). Auf jeder Linie zwischen Start und Hütte liegt
// ein Wegpunkt. Ein Kästchen ist 100 m breit, deshalb gilt: Steigung in Prozent = Höhe je Linie (m) durch Länge des Stücks (Kästchen).
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { gleicherPunkt, type Punkt } from "./ebene";
import { aufStrecke, drehsinn, gitterOrt, laengenQuadrat, rundNeben, treffenSich } from "./laengen";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface WanderwegBrett {
  art: "wanderweg"; xMax: number; yMax: number;
  /** Hang: Lage (y) der waagerechten Linien von unten nach oben */ linien?: number[];
  /** Berg: Ringe von außen nach innen als Vielecke */ ringe?: Zelle[][];
  start: Zelle; huette: Zelle; /** [links, unten, rechts, oben] */ seen?: [number, number, number, number][];
  /** Höhe je Linie in m */ hoehe: number; prozent: number; /** Kästchen */ hoechstens: number;
}
export interface WanderwegStand { art: "wanderweg"; /** je Linie zwischen Start und Hütte ein Punkt */ punkte: (Zelle | null)[] }
declare module "./typen" {
  interface BrettArten { wanderweg: WanderwegBrett }
  interface StandArten { wanderweg: WanderwegStand }
}

export const zwischenlinien = (b: WanderwegBrett): number => (b.linien ?? b.ringe!).length - 2;
const kanten = (ring: readonly Zelle[]) => ring.map((p, i): [Zelle, Zelle] => [p, ring[(i + 1) % ring.length]]);
/** Gitterpunkte auf Linie Nr. i + 1 (i = Nummer des Wegpunkts) */
export function stellenAuf(b: WanderwegBrett, i: number): Zelle[] {
  if (b.linien) return Array.from({ length: b.xMax + 1 }, (_, x): Zelle => [x, b.linien![i + 1]]);
  const out: Zelle[] = [], ring = kanten(b.ringe![i + 1]);
  for (let y = 0; y <= b.yMax; y++) for (let x = 0; x <= b.xMax; x++) if (ring.some(([p, q]) => aufStrecke([x, y], p, q))) out.push([x, y]);
  return out;
}
export const wegpunkte = (b: WanderwegBrett, s: WanderwegStand): (Zelle | null)[] => [b.start, ...s.punkte, b.huette];
/** Berührt das Stück einen See, auch nur am Ufer? */
export const imSee = (b: WanderwegBrett, p: Punkt, q: Punkt): boolean => (b.seen ?? []).some(([x0, y0, x1, y1]) => {
  const e: Zelle[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  return [p, q].some(([x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1) || kanten(e).some(([c, d]) => treffenSich(p, q, c, d));
});
/** Läuft Stück Nr. i (ab 0) schon vor seinem Ende über die nächste Linie? Nur beim Berg möglich. */
export function kreuztLinie(b: WanderwegBrett, i: number, p: Punkt, q: Punkt): boolean {
  if (!b.ringe) return false;
  return kanten(b.ringe[i + 1]).some(([c, d]) => {
    if (!treffenSich(p, q, c, d)) return false;
    // nur der Endpunkt gemeinsam: dann liegt q auf der Kante und die Kante läuft nicht auf dem Stück zurück
    if (!aufStrecke(q, c, d)) return true;
    return drehsinn(p, q, c) === 0 && drehsinn(p, q, d) === 0 && [c, d].some((e) => !gleicherPunkt(e, q) && aufStrecke(e, p, q));
  });
}
export const zuSteil = (b: WanderwegBrett, p: Punkt, q: Punkt): boolean => b.hoehe ** 2 > b.prozent ** 2 * laengenQuadrat(p, q);
/** „12 %“; zu steile Stücke nie so gerundet, dass es erlaubt aussieht */
export function steigungText(b: WanderwegBrett, p: Punkt, q: Punkt): string {
  const s = b.hoehe / Math.sqrt(laengenQuadrat(p, q));
  return `${zuSteil(b, p, q) && Math.round(s) <= b.prozent ? rundNeben(s, b.prozent) : formatNumber(Math.round(s))}\u202f%`;
}
export const weglaengeVon = (weg: readonly (Zelle | null)[]): number => weg.slice(1).reduce((s, q, i) => s + (q && weg[i] ? Math.sqrt(laengenQuadrat(weg[i]!, q)) : 0), 0);
/** Erstes Stück (ab 0), das nicht gilt */
export function wegPatzer(b: WanderwegBrett, weg: readonly Zelle[]): { i: number; art: "see" | "linie" | "steil"; text: string } | null {
  for (let i = 0; i < weg.length - 1; i++) {
    const [p, q] = [weg[i], weg[i + 1]];
    if (imSee(b, p, q)) return { i, art: "see", text: `Das ${i + 1}. Stück berührt einen See.` };
    if (kreuztLinie(b, i, p, q)) return { i, art: "linie", text: `Das ${i + 1}. Stück läuft über eine Höhenlinie hinweg.` };
    if (zuSteil(b, p, q)) return { i, art: "steil", text: `Das ${i + 1}. Stück steigt ${steigungText(b, p, q)}. Erlaubt sind ${b.prozent}\u202f%.` };
  }
  return null;
}
/** Alle Wege, die gelten */
export function wanderwege(b: WanderwegBrett): Zelle[][] {
  const n = zwischenlinien(b), stellen = Array.from({ length: n }, (_, i) => stellenAuf(b, i)), out: Zelle[][] = [];
  const gut = (i: number, p: Zelle, q: Zelle) => !zuSteil(b, p, q) && !imSee(b, p, q) && !kreuztLinie(b, i, p, q);
  const geh = (weg: Zelle[], l: number) => {
    const i = weg.length - 1, p = weg[i];
    if (l + Math.sqrt(laengenQuadrat(p, b.huette)) > b.hoechstens + 1e-9) return;
    if (i === n) { if (gut(i, p, b.huette)) out.push(weg.slice(1)); return; }
    for (const q of stellen[i]) if (gut(i, p, q)) geh([...weg, q], l + Math.sqrt(laengenQuadrat(p, q)));
  };
  geh([b.start], 0);
  return out;
}

const voll = (weg: readonly (Zelle | null)[]): weg is Zelle[] => weg.every(Boolean);
knobelArt("wanderweg", {
  leer: (b) => ({ art: "wanderweg", punkte: Array<null>(zwischenlinien(b)).fill(null) }),
  istStand: (w) => Array.isArray(w.punkte) && w.punkte.length <= 8 && w.punkte.every((p) => p === null || (Array.isArray(p) && p.length === 2 && p.every((n) => Number.isInteger(n) && n >= 0 && n <= 20))),
  passt: (b, s) => s.punkte.length === zwischenlinien(b) && s.punkte.every((p, i) => !p || stellenAuf(b, i).some((q) => gleicherPunkt(p, q))),
  fehlt: (_, s) => { const n = s.punkte.filter((p) => !p).length; return n ? (n === s.punkte.length ? "Tippe auf die Linien, durch die der Weg gehen soll." : `Auf ${n === 1 ? "einer Linie" : `${["", "", "zwei", "drei"][n]} Linien`} fehlt noch ein Punkt.`) : null; },
  brettText: (b) => `Karte von (0|0) bis (${b.xMax}|${b.yMax}). ${b.linien ? `Waagerechte Höhenlinien bei y = ${b.linien.join(", ")}.` : `${b.ringe!.length} Höhenringe um einen Berg.`} Start ${gitterOrt(b.start)}, Hütte ${gitterOrt(b.huette)}.${b.seen?.length ? ` Seen: ${b.seen.map(([x, y, u, v]) => `${gitterOrt([x, y])} bis ${gitterOrt([u, v])}`).join("; ")}.` : ""}`,
  standText: (_, s) => s.punkte.map((p) => (p ? gitterOrt(p) : "?")).join(", "),
  nachbarn: (b, l) => l.punkte.flatMap((p, i) => { const s = stellenAuf(b, i); return s.filter((q) => !gleicherPunkt(p, q)).map((q) => ({ ...l, punkte: l.punkte.map((r, k) => (k === i ? q : r)) })); }),
  teile: (s) => s.punkte.map((p, i) => `${i} ${p}`),
  verraet: (_, l, tipp) => l.punkte.every((p) => !!p && tipp.includes(gitterOrt(p))),
});
const lies = (v: Versuch) => { const b = v.brett as Brett as WanderwegBrett; return { b, weg: wegpunkte(b, v.stand as WanderwegStand) }; };
/** Länge der Stücke, deren beide Enden schon da sind */
knobelMessung("wanderweg.laenge", (v) => { const { b, weg } = lies(v), l = weglaengeVon(weg); return l === 0 ? "0" : rundNeben(l, b.hoechstens); });
knobelRegel("wanderweg.geht", (v) => {
  const { b, weg } = lies(v);
  if (!voll(weg)) return "Der Weg ist noch nicht fertig.";
  const patzer = wegPatzer(b, weg), l = weglaengeVon(weg);
  return patzer ? patzer.text : l > b.hoechstens + 1e-9 ? `Der Weg ist ${rundNeben(l, b.hoechstens)} Kästchen lang. Erlaubt sind ${formatNumber(b.hoechstens)}.` : null;
});
