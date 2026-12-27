// Brettart „staelle“: Tiere mit 2, 4, 6 oder 8 Beinen auf zwei oder drei Ställe verteilen. Der Stand zählt je Stall, wie viele Tiere jeder Art drin sind.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";

export interface StaelleBrett { art: "staelle"; /** Hühner, Kaninchen, Käfer, Spinnen */ tiere: number[]; staelle: 2 | 3 }
export interface StaelleStand { art: "staelle"; staelle: number[][] }
declare module "./typen" {
  interface BrettArten { staelle: StaelleBrett }
  interface StandArten { staelle: StaelleStand }
}
export const BEINE: readonly number[] = [2, 4, 6, 8];
export const TIERE: readonly (readonly [string, string])[] = [["Huhn", "Hühner"], ["Kaninchen", "Kaninchen"], ["Käfer", "Käfer"], ["Spinne", "Spinnen"]];
export const ORTE = (n: number): string[] => (n === 2 ? ["links", "rechts"] : ["links", "in der Mitte", "rechts"]);
export const koepfe = (stall: readonly number[]): number => stall.reduce((a, b) => a + b, 0);
export const beine = (stall: readonly number[]): number => stall.reduce((a, b, i) => a + b * BEINE[i], 0);
/** „5 Hühner, 2 Kaninchen und 1 Käfer“ */
export function tierliste(stall: readonly number[]): string {
  const da = stall.flatMap((n, i) => (n ? [`${n} ${TIERE[i][n === 1 ? 0 : 1]}`] : []));
  return da.length < 2 ? da[0] ?? "nichts" : `${da.slice(0, -1).join(", ")} und ${da[da.length - 1]}`;
}
export const draussenVor = (brett: StaelleBrett, s: StaelleStand): number[] => brett.tiere.map((n, i) => n - s.staelle.reduce((a, st) => a + st[i], 0));
/** ein Tier der Sorte von (−1 = draußen) nach (−1 = draußen); null = geht nicht */
export function schickeTier(brett: StaelleBrett, s: StaelleStand, sorte: number, von: number, nach: number): StaelleStand | null {
  if (von === nach || (von < 0 ? draussenVor(brett, s)[sorte] : s.staelle[von][sorte]) < 1) return null;
  return { art: "staelle", staelle: s.staelle.map((st, i) => (i === von || i === nach ? st.map((n, k) => (k === sorte ? n + (i === nach ? 1 : -1) : n)) : st)) };
}
const ganz = (n: unknown): boolean => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 20;

knobelArt("staelle", {
  leer: (brett) => ({ art: "staelle", staelle: Array.from({ length: brett.staelle }, () => [0, 0, 0, 0]) }),
  istStand: (w) => Array.isArray(w.staelle) && w.staelle.length <= 3 && w.staelle.every((s) => Array.isArray(s) && s.length === 4 && s.every(ganz)),
  passt: (brett, s) => s.staelle.length === brett.staelle && draussenVor(brett, s).every((n) => n >= 0),
  fehlt: (brett, s) => { const n = koepfe(draussenVor(brett, s)); return n === 0 ? null : `${n} ${n === 1 ? "Tier steht" : "Tiere stehen"} noch draußen. Alle Tiere sollen in einen Stall.`; },
  brettText: (brett) => `${brett.staelle} Ställe nebeneinander. Tiere: ${tierliste(brett.tiere)}. Ein Huhn hat 2 Beine, ein Kaninchen 4, ein Käfer 6, eine Spinne 8.`,
  standText: (brett, s) => s.staelle.map((st, i) => `${ORTE(brett.staelle)[i]} ${tierliste(st)}`).join("; "),
  nachbarn: (brett, l) => {
    const paare = l.staelle.flatMap((_, a) => l.staelle.flatMap((_, b) => (a === b ? [] : [[a, b]])));
    // ein Tier in einen anderen Stall, oder zwei verschiedene Tiere tauschen
    return paare.flatMap(([a, b]) => brett.tiere.flatMap((_, x) => {
      const eins = schickeTier(brett, l, x, a, b);
      return eins ? [eins, ...brett.tiere.flatMap((_, y) => { const zwei = y === x ? null : schickeTier(brett, eins, y, b, a); return zwei ? [zwei] : []; })] : [];
    }));
  },
  teile: (s) => s.staelle.flatMap((st, i) => st.flatMap((n, k) => Array.from({ length: n }, () => `${i}:${k}`))),
  verraet: (_, l, tipp) => l.staelle.every((st) => tipp.includes(tierliste(st))),
  maengel: (brett) => (brett.tiere.length !== 4 || !brett.tiere.every(ganz) ? ["Ställe: Es fehlen Zahlen für die vier Tiere."] : koepfe(brett.tiere) > 15 ? ["Ställe: mehr als 15 Tiere."] : []),
});
const da = (v: Versuch): number[][] | null => (v.stand.art === "staelle" ? v.stand.staelle : null);
/** Köpfe bzw. Beine eines Stalls. Daten: was ("koepfe" | "beine"), stall */
knobelMessung("staelle.zahl", (v, d) => { const s = da(v)?.[Number(d.stall)]; return s ? (d.was === "beine" ? beine(s) : koepfe(s)) : null; });
/** Köpfe zweier Ställe: links = mal · rechts + mehr; bei drei Ställen von links nach rechts immer einer mehr */
knobelRegel("staelle.koepfe", (v, d) => {
  const s = da(v)?.map(koepfe), mal = Number(d.mal ?? 1), mehr = Number(d.mehr ?? 0);
  if (!s) return "Die Ställe fehlen.";
  if (s.length === 3) return s[1] === s[0] + 1 && s[2] === s[1] + 1 ? null : `Köpfe sind es links ${s[0]}, in der Mitte ${s[1]} und rechts ${s[2]}. Es soll immer einer mehr sein.`;
  return s[0] === mal * s[1] + mehr ? null : `Links ${s[0] === 1 ? "ist 1 Kopf" : `sind ${s[0]} Köpfe`}, rechts ${s[1]}. Links ${mal === 2 ? "sollen es doppelt so viele sein wie rechts" : `${mehr === 1 ? "soll" : "sollen"} es ${mehr} mehr sein`}.`;
});
/** Beine: rechts = mal · links; bei drei Ställen überall gleich viele */
knobelRegel("staelle.beine", (v, d) => {
  const s = da(v)?.map(beine), mal = Number(d.mal ?? 1);
  if (!s) return "Die Ställe fehlen.";
  if (s.length === 3) return s[0] === s[1] && s[1] === s[2] ? null : `Beine sind es links ${s[0]}, in der Mitte ${s[1]} und rechts ${s[2]}. Es sollen überall gleich viele sein.`;
  return s[1] === mal * s[0] ? null : `Links sind es ${s[0]} Beine, rechts ${s[1]}. ${mal === 2 ? "Rechts sollen es doppelt so viele sein." : "Es sollen gleich viele sein."}`;
});
