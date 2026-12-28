// Brettart „raumgitter“: 27 Gitterpunkte mit Koordinaten von 0 bis 2. Zu festen Punkten kommen weitere, aber nirgends dürfen vier in einer Ebene liegen.
import { knobelArt } from "./arten";
import { gleich3, inEinerEbene, istOrt, ortText, type V, type V3 } from "./raum";
import { knobelRegel } from "./regeln";

export interface RaumgitterBrett { art: "raumgitter"; fest: V3[]; /** so viele kommen dazu */ dazu: number }
/** gesetzte Punkte, geordnet nach ihren Koordinaten */
export interface RaumgitterStand { art: "raumgitter"; punkte: V3[] }
declare module "./typen" {
  interface BrettArten { raumgitter: RaumgitterBrett }
  interface StandArten { raumgitter: RaumgitterStand }
}
/** alle 27 Punkte, x₁ zuerst */
export const GITTER: V3[] = [0, 1, 2].flatMap((a) => [0, 1, 2].flatMap((b) => [0, 1, 2].map((c): V3 => [a, b, c])));
export const nummer = (p: V): number => 9 * p[0] + 3 * p[1] + p[2];
export const geordnet = (l: readonly V3[]): V3[] => [...l].sort((a, b) => nummer(a) - nummer(b));
/** alle Vierergruppen, die ersten Punkte zuerst */
export const vierer = <T>(l: readonly T[]): [T, T, T, T][] => l.flatMap((a, i) => l.slice(i + 1).flatMap((b, j) => l.slice(i + j + 2).flatMap((c, k) => l.slice(i + j + k + 3).map((d): [T, T, T, T] => [a, b, c, d]))));
/** erste Vierergruppe in einer gemeinsamen Ebene; null = keine */
export const ersteEbene = (l: readonly V3[]): [V3, V3, V3, V3] | null => vierer(l).find(([a, b, c, d]) => inEinerEbene(a, b, c, d)) ?? null;
/** alle Lösungen: Punkt für Punkt, nie vier in einer Ebene */
export function gitterLoesungen(b: Pick<RaumgitterBrett, "fest" | "dazu">): V3[][] {
  const out: V3[][] = [], da = [...b.fest];
  const weiter = (ab: number) => {
    if (da.length === b.fest.length + b.dazu) { out.push(da.slice(b.fest.length)); return; }
    for (let i = ab; i < 27; i++) {
      const p = GITTER[i];
      if (da.some((q) => gleich3(p, q)) || da.some((x, j) => da.slice(j + 1).some((y, k) => da.slice(j + k + 2).some((z) => inEinerEbene(x, y, z, p))))) continue;
      da.push(p); weiter(i + 1); da.pop();
    }
  };
  weiter(0);
  return out;
}
const liste = (l: readonly V[]) => l.map(ortText).join(", ");

knobelArt("raumgitter", {
  leer: () => ({ art: "raumgitter", punkte: [] }),
  istStand: (w) => Array.isArray(w.punkte) && w.punkte.length <= 8 && w.punkte.every((p) => istOrt(p, 0, 2)) && (w.punkte as V3[]).every((p, i, l) => !i || nummer(l[i - 1]) < nummer(p)),
  passt: (b, s) => s.punkte.length <= b.dazu && s.punkte.every((p) => !b.fest.some((q) => gleich3(p, q))),
  fehlt: (_b, s) => (s.punkte.length ? null : "Setze zuerst einen Punkt."),
  brettText: (b) => `Drehbares Gitter aus 27 Punkten mit Koordinaten von 0 bis 2. Fest stehen ${liste(b.fest)}. Dazu kommen ${b.dazu} Punkte.`,
  standText: (_b, s) => liste(s.punkte) || "noch kein Punkt",
  // ein Punkt fehlt oder liegt woanders
  nachbarn: (b, l) => l.punkte.flatMap((p, i) => { const rest = l.punkte.filter((_, k) => k !== i); return [{ ...l, punkte: rest }, ...GITTER.filter((q) => !gleich3(p, q) && ![...b.fest, ...rest].some((x) => gleich3(x, q))).slice(4 * i, 4 * i + 4).map((q) => ({ ...l, punkte: geordnet([...rest, q]) }))]; }),
  teile: (s) => s.punkte.map(nummer),
  maengel: (b) => (b.fest.every((p) => istOrt(p, 0, 2)) && !ersteEbene(b.fest) && b.fest.length + b.dazu <= 8 ? [] : ["Raumgitter: feste Punkte von 0 bis 2, keine vier in einer Ebene, zusammen höchstens 8"]),
});

knobelRegel("raumgitter.ebene", (v) => {
  const e = ersteEbene([...(v.brett as unknown as RaumgitterBrett).fest, ...(v.stand as unknown as RaumgitterStand).punkte]);
  return e && { text: `Diese vier Punkte liegen in einer Ebene:\n${liste(e)}`, stellen: e };
});
knobelRegel("raumgitter.anzahl", (v) => {
  const n = (v.brett as unknown as RaumgitterBrett).dazu - (v.stand as unknown as RaumgitterStand).punkte.length;
  return n > 0 ? `Bisher liegen nirgends vier in einer Ebene. Es ${n === 1 ? "fehlt noch 1 Punkt" : `fehlen noch ${n} Punkte`}.` : null;
});
