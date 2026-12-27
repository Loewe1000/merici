// Brettart „landkarte“: Auf einer Landkarte liegt dieselbe Karte in klein. Entweder sticht man eine Nadel, oder die Nadel steckt schon und man legt die
// kleine Karte. Gesucht ist immer, dass die Nadel auf beiden denselben Ort trifft. Gerechnet wird in Kästchen, x nach rechts, y nach oben.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { gleicherPunkt, type Punkt } from "./ebene";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export type OrtArt = "Turm" | "Mühle" | "Brunnen" | "Eiche" | "Haus" | "Zelt";
/** lage 0 bis 3 = so viele Vierteldrehungen nach links, 4 bis 7 = dasselbe gewendet (Spiegelbild), 8 und 9 = schräg nach links und rechts (nur mit faktor 5) */
export interface KleineKarte { lage: number; mitte: Punkt }
export interface LandkarteBrett {
  art: "landkarte"; breit: number; hoch: number; orte: { art: OrtArt; bei: Zelle }[]; /** hier verlässt der Bach oben die Karte */ bach: number;
  /** Verkleinerung: 2 = halb, 3 = ein Drittel so breit, 5 = 1 : √5 */ faktor: 2 | 3 | 5;
  /** so liegt die kleine Karte; mit nadel: ihr Anfangsplatz */ klein: KleineKarte;
  /** steckt schon fest: dann legt man die kleine Karte */ nadel?: Punkt; /** Nummern der Orte, die auf der großen Karte frei bleiben müssen */ frei?: number[];
}
export interface LandkarteStand { art: "landkarte"; nadel: Punkt | null; karte: KleineKarte | null }
declare module "./typen" {
  interface BrettArten { landkarte: LandkarteBrett }
  interface StandArten { landkarte: LandkarteStand }
}
/** Lagen mit Dritteln und Fünfteln genau genug, abgelesene Orte auf glatte Zahlen gerundet */
const rund = (x: number, stellen = 1e10) => Math.round(x * stellen) / stellen || 0;
/** Drehung, Spiegelung und Verkleinerung als Matrix [a, b, c, d]: x' = a x + b y, y' = c x + d y */
export function matrix(lage: number, faktor: number): [number, number, number, number] {
  if (lage >= 8) return lage === 8 ? [0.4, -0.2, 0.2, 0.4] : [0.4, 0.2, -0.2, 0.4];
  const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][lage % 4], m = lage >= 4 ? -1 : 1;
  return [(c * m) / faktor, -s / faktor, (s * m) / faktor, c / faktor];
}
type Karte = Pick<LandkarteBrett, "breit" | "hoch" | "faktor">;
/** Wo auf dem Tisch liegt der Ort p der kleinen Karte? */
export const hinaus = (b: Karte, k: KleineKarte, p: Punkt): Punkt => { const [a, c, d, e] = matrix(k.lage, b.faktor), x = p[0] - b.breit / 2, y = p[1] - b.hoch / 2; return [rund(k.mitte[0] + a * x + c * y), rund(k.mitte[1] + d * x + e * y)]; };
/** Welchen Ort trifft eine Nadel bei p auf der kleinen Karte? Darf außerhalb der Karte liegen */
export const ablesen = (b: Karte, k: KleineKarte, p: Punkt): Punkt => { const [a, c, d, e] = matrix(k.lage, b.faktor), n = a * e - c * d, x = p[0] - k.mitte[0], y = p[1] - k.mitte[1]; return [rund(b.breit / 2 + (e * x - c * y) / n, 1e6), rund(b.hoch / 2 + (a * y - d * x) / n, 1e6)]; };
export const aufKarte = (b: Karte, [x, y]: Punkt): boolean => Math.min(x, y, b.breit - x, b.hoch - y) >= -1e-6;
export const ecken = (b: Karte, k: KleineKarte): Punkt[] => ([[0, 0], [b.breit, 0], [b.breit, b.hoch], [0, b.hoch]] as Punkt[]).map((p) => hinaus(b, k, p));
/** So muss die kleine Karte in dieser Lage liegen, damit der Ort p genau über sich selbst liegt */
export const passend = (b: Karte, lage: number, p: Punkt): KleineKarte => { const o = hinaus(b, { lage, mitte: [0, 0] }, p); return { lage, mitte: [rund(p[0] - o[0]), rund(p[1] - o[1])] }; };
/** Knöpfe: Vierteldrehung nach links und umwenden (links wird rechts) */
export const gedreht = (lage: number): number => (lage < 4 ? (lage + 1) % 4 : 4 + ((lage + 1) % 4));
export const gewendet = (lage: number): number => (lage < 4 ? 4 : 0) + ((4 - (lage % 4)) % 4);

const DER: Record<OrtArt, string> = { Turm: "Der", Mühle: "Die", Brunnen: "Der", Eiche: "Die", Haus: "Das", Zelt: "Das" };
export const mitArtikel = (o: OrtArt): string => `${DER[o]} ${o}`;
const LAGEN = ["gerade", "Vierteldrehung nach links", "auf dem Kopf", "Vierteldrehung nach rechts", "gewendet", "gewendet, Vierteldrehung nach links", "gewendet, auf dem Kopf", "gewendet, Vierteldrehung nach rechts", "schräg nach links", "schräg nach rechts"];
export const lageText = (lage: number): string => LAGEN[lage];
const ort = ([x, y]: Punkt) => `(${formatNumber(x)}|${formatNumber(y)})`;
export const karteVon = (b: LandkarteBrett, s: LandkarteStand): KleineKarte => s.karte ?? b.klein;
export const nadelVon = (b: LandkarteBrett, s: LandkarteStand): Punkt | null => b.nadel ?? s.nadel;

const halb = (p: unknown): p is [number, number] => Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === "number" && Number.isInteger(2 * n) && n >= 0 && n <= 30);
const gleicheKarte = (a: KleineKarte, b: KleineKarte) => a.lage === b.lage && gleicherPunkt(a.mitte, b.mitte);
const von = (v: Versuch) => { const b = v.brett as Brett as LandkarteBrett, s = v.stand as LandkarteStand; return { b, k: karteVon(b, s), n: nadelVon(b, s)! }; };
knobelArt("landkarte", {
  leer: (b) => ({ art: "landkarte", nadel: null, karte: b.nadel ? { lage: b.klein.lage, mitte: [...b.klein.mitte] } : null }),
  istStand: (w) => {
    const k = w.karte as Record<string, unknown> | null;
    return (w.nadel === null || halb(w.nadel)) && (k === null || (typeof k === "object" && Number.isInteger(k.lage) && (k.lage as number) >= 0 && (k.lage as number) < 8 && halb(k.mitte)));
  },
  passt: (b, s) => (b.nadel ? s.nadel === null && s.karte !== null && aufKarte(b, s.karte.mitte) : s.karte === null && (s.nadel === null || aufKarte(b, s.nadel))),
  fehlt: (b, s) => (b.nadel ? (gleicheKarte(s.karte!, b.klein) ? "Bewege zuerst die kleine Karte." : null) : s.nadel ? null : "Stich zuerst die Nadel ein."),
  brettText: (b) => `Karte ${b.breit} mal ${b.hoch}. ${b.orte.map((o) => `${o.art} bei ${ort(o.bei)}`).join(", ")}. Darauf liegt dieselbe Karte, ${b.faktor === 5 ? "1 : √5 verkleinert" : b.faktor === 2 ? "halb so breit" : "ein Drittel so breit"}, ${lageText(b.klein.lage)}, Ecken bei ${ecken(b, b.klein).map(ort).join(", ")}.${b.nadel ? ` Die Nadel steckt bei ${ort(b.nadel)}. Frei bleiben: ${(b.frei ?? []).map((i) => b.orte[i].art).join(", ")}.` : ""}`,
  standText: (_, s) => (s.karte ? `${lageText(s.karte.lage)}, Mitte ${ort(s.karte.mitte)}` : s.nadel ? `Nadel ${ort(s.nadel)}` : "leer"),
  nachbarn: (b, l) => [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].flatMap(([dx, dy]): LandkarteStand[] => {
    const p = l.karte ? l.karte.mitte : l.nadel!, neu: Punkt = [p[0] + dx, p[1] + dy];
    return !aufKarte(b, neu) ? [] : [l.karte ? { ...l, karte: { ...l.karte, mitte: neu } } : { ...l, nadel: neu }];
  }),
  teile: (s) => (s.karte ? [`l${s.karte.lage}`, `m${s.karte.lage % 4}`] : []),
  verraet: (_, l, tipp) => !!l.nadel && tipp.includes(ort(l.nadel)),
  maengel: (b) => (b.nadel || ecken(b, b.klein).every((p) => aufKarte(b, p)) ? [] : ["die kleine Karte ragt über den Rand"]),
});
/** Die Nadel trifft auf beiden Karten denselben Ort */
knobelRegel("landkarte.nadel", (v) => {
  const { b, k, n } = von(v), q = ablesen(b, k, n);
  return !aufKarte(b, q) ? "Die Nadel steckt nicht in der kleinen Karte." : gleicherPunkt(q, n) ? null : `Auf der großen Karte steckt die Nadel bei ${ort(n)}, auf der kleinen bei ${ort(q)}.`;
});
knobelRegel("landkarte.rand", (v) => { const { b, k } = von(v); return ecken(b, k).every((p) => aufKarte(b, p)) ? null : "Die kleine Karte ragt über den Rand."; });
/** umrandete Orte liegen nicht unter der kleinen Karte */
knobelRegel("landkarte.frei", (v) => { const { b, k } = von(v), zu = (b.frei ?? []).filter((i) => aufKarte(b, ablesen(b, k, b.orte[i].bei))); return !zu.length ? null : zu.length === 1 ? `${mitArtikel(b.orte[zu[0]].art)} ist verdeckt.` : `${mitArtikel(b.orte[zu[0]].art)} und ${mitArtikel(b.orte[zu[1]].art).replace(/^D/, "d")} sind verdeckt.`; });
