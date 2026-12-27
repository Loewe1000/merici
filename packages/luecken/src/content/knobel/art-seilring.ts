// Brettart „seilring“: ein Ring aus einem Seil mit fester Zahl gleich langer Stücke, gespannt um Gitterpunkte. Rote Pflöcke müssen am Seil liegen.
import { knobelArt } from "./arten";
import { gleicherPunkt, type Punkt } from "./ebene";
import { aufStrecke, drehsinn, gitterOrt, kurzeSumme, laengenQuadrat, laengenSumme, summenText, treffenSich } from "./laengen";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface SeilringBrett { art: "seilring"; xMax: number; yMax: number; /** Stücke im Ring */ laenge: number; pfloecke: Zelle[]; /** eingeschlossene Kästchen einfärben */ flaeche?: true }
export interface SeilringStand { art: "seilring"; ecken: Zelle[]; /** Ring geschlossen */ zu: boolean }
declare module "./typen" {
  interface BrettArten { seilring: SeilringBrett }
  interface StandArten { seilring: SeilringStand }
}

export const SEIL_ECKEN = 18;
/** Ring ohne Ecken, an denen das Seil geradeaus läuft */
export function knicke(ecken: readonly Zelle[]): Zelle[] {
  let ring = ecken.filter((p, i) => !gleicherPunkt(p, ecken[(i + 1) % ecken.length]) || ecken.length === 1);
  for (let weiter = true; weiter && ring.length > 2;) {
    const i = ring.findIndex((p, k) => aufStrecke(p, ring[(k + ring.length - 1) % ring.length], ring[(k + 1) % ring.length]));
    weiter = i >= 0;
    if (weiter) ring = ring.filter((_, k) => k !== i);
  }
  return ring;
}
export const seiten = (ring: readonly Zelle[]): [Zelle, Zelle][] => ring.map((p, i) => [p, ring[(i + 1) % ring.length]]);
/** Berührt oder kreuzt sich der Ring? */
export function beruehrtSich(ecken: readonly Zelle[]): boolean {
  const s = seiten(knicke(ecken)), n = s.length;
  if (n < 3) return true;
  return s.some(([a, b], i) => s.some(([c, d], k) => {
    if (k <= i) return false;
    if (k === i + 1) return aufStrecke(d, a, b) || aufStrecke(a, c, d);
    if (i === 0 && k === n - 1) return aufStrecke(c, a, b) || aufStrecke(b, c, d);
    return treffenSich(a, b, c, d);
  }));
}
export const kaestchen = (ecken: readonly Zelle[]): number => Math.abs(seiten(ecken).reduce((s, [a, b]) => s + a[0] * b[1] - a[1] * b[0], 0)) / 2;
export const amSeil = (ecken: readonly Zelle[], p: Punkt): boolean => seiten(ecken).some(([a, b]) => aufStrecke(p, a, b));

const ringVon = (v: Versuch): Zelle[] | null => { const s = v.stand as SeilringStand; return s.zu ? s.ecken : null; };
knobelArt("seilring", {
  leer: () => ({ art: "seilring", ecken: [], zu: false }),
  istStand: (w) => typeof w.zu === "boolean" && Array.isArray(w.ecken) && w.ecken.length <= SEIL_ECKEN && w.ecken.every((p) => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isInteger(n) && n >= 0 && n <= 20)),
  passt: (b, s) => s.ecken.every(([x, y], i) => x <= b.xMax && y <= b.yMax && !s.ecken.slice(0, i).some((q) => gleicherPunkt(q, [x, y]))) && (!s.zu || s.ecken.length > 2),
  fehlt: (_, s) => (!s.ecken.length ? "Tippe an, wo das Seil herumlaufen soll." : !s.zu ? "Der Ring ist noch offen." : s.ecken.every((p) => drehsinn(s.ecken[0], s.ecken[1], p) === 0) ? "Das ist noch kein Ring." : null),
  brettText: (b) => `Gitter von (0|0) bis (${b.xMax}|${b.yMax}). Ring aus ${b.laenge} gleich langen Stücken. Rote Pflöcke: ${b.pfloecke.map(gitterOrt).join(", ")}.`,
  standText: (_, s) => (s.ecken.length ? s.ecken.map(gitterOrt).join(", ") + (s.zu ? "" : " (offen)") : "leer"),
  nachbarn: (b, l) => l.ecken.flatMap((p, i) => [[1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([dx, dy]) => { const q: Zelle = [p[0] + dx, p[1] + dy]; return q[0] >= 0 && q[1] >= 0 && q[0] <= b.xMax && q[1] <= b.yMax ? [{ ...l, ecken: l.ecken.map((r, k): Zelle => (k === i ? q : r)) }] : []; })),
  teile: (s) => s.ecken.map(String),
});
knobelMessung("seilring.flaeche", (v) => { const r = ringVon(v); return r && !beruehrtSich(r) ? kaestchen(r) : null; });
knobelMessung("seilring.laenge", (v) => { const r = ringVon(v), n = (v.brett as Brett as SeilringBrett).laenge; return r && kurzeSumme(laengenSumme(seiten(r).map(([a, b]) => laengenQuadrat(a, b))), n); });
/** kein Knoten, alle roten Pflöcke am Seil, Länge genau */
knobelRegel("seilring.gespannt", (v) => {
  const b = v.brett as Brett as SeilringBrett, r = ringVon(v);
  if (!r) return "Der Ring ist noch offen.";
  if (beruehrtSich(r)) return "Das Seil kreuzt oder berührt sich selbst.";
  const ab = b.pfloecke.filter((p) => !amSeil(r, p)).length;
  if (ab) return ab === 1 ? "Ein roter Pflock liegt nicht am Seil." : `${ab === 2 ? "Zwei" : "Drei"} rote Pflöcke liegen nicht am Seil.`;
  const summe = laengenSumme(knickSeiten(r));
  return !summe.krumm.length && summe.ganz === b.laenge ? null : `Dein Ring ist ${summenText(summe, b.laenge)} lang. Das Seil hat ${b.laenge} Stücke.`;
});
const knickSeiten = (r: readonly Zelle[]) => seiten(knicke(r)).map(([a, b]) => laengenQuadrat(a, b));
