// Brettart „umklappen“: Ein Graph aus gegebenen Nullstellen soll mit möglichst wenigen neuen symmetrisch werden, zu einer Achse oder einem Punkt irgendwo auf der
// x-Achse. Weil f(x) das Produkt der Klammern ist, genügt es, wenn die Nullstellen mit ihrer Vielfachheit symmetrisch liegen.
import { knobelArt } from "./arten";
import { istStellen, mitteText, RAND, stellenDaneben, vielfach } from "./nullstellen";
import { liste, zahl } from "./profil";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

/** so viele neue passen höchstens aufs Brett */
export const MEISTENS = 8;
export interface UmklappenBrett { art: "umklappen"; /** aufsteigend, doppelte zweimal */ gegeben: number[]; /** kleinste Zahl neuer Nullstellen */ dazu: number }
export interface UmklappenStand { art: "umklappen"; neu: number[] }
declare module "./typen" {
  interface BrettArten { umklappen: UmklappenBrett }
  interface StandArten { umklappen: UmklappenStand }
}
/** Summe der äußersten Nullstellen: die Mitte ist die Hälfte davon */
export const mitte2 = (alle: readonly number[]): number => Math.min(...alle) + Math.max(...alle);
/** Nullstellen ohne gleich starke Partnerin, von links */
export const ohnePartner = (alle: readonly number[]): number[] => { const m = mitte2(alle); return [...new Set(alle)].sort((a, b) => a - b).filter((a) => vielfach(alle, a) !== vielfach(alle, m - a)); };
/**
 * Punktsymmetrisch zu einem Punkt neben der x-Achse? Das geht nur bei ungerader Anzahl, die Mitte ist dann der Mittelwert der Nullstellen: Alle Potenzsummen
 * ungerader Ordnung unter dem Grad sind 0.
 */
export function punktsymmetrisch(alle: readonly number[]): boolean {
  const n = alle.length;
  if (n % 2 === 0) return false;
  const summe = alle.reduce((a, b) => a + b, 0), t = alle.map((a) => BigInt(n * a - summe));
  for (let k = 1; k < n; k += 2) if (t.reduce((s, x) => s + x ** BigInt(k), 0n) !== 0n) return false;
  return true;
}
export const symmetrisch = (alle: readonly number[]): boolean => ohnePartner(alle).length === 0 || punktsymmetrisch(alle);
/** kleinste Ergänzungen, sortiert */
export function ergaenzungen(gegeben: readonly number[], hoechstens = 4): number[][] {
  let beste: number[][] = [], n = hoechstens;
  for (let m = -2 * RAND; m <= 2 * RAND; m++) {
    const fehlt = [...new Set(gegeben)].flatMap((a) => Array.from({ length: Math.max(0, vielfach(gegeben, a) - vielfach(gegeben, m - a)) }, () => m - a));
    if (fehlt.length > n || fehlt.some((a) => Math.abs(a) > RAND)) continue;
    if (fehlt.length < n) { n = fehlt.length; beste = []; }
    beste.push(fehlt.sort((a, b) => a - b));
  }
  return beste;
}
export const mitteName = (alle: readonly number[]): string => { const m = mitteText(mitte2(alle), 2); return alle.length % 2 ? `den Punkt (${m} | 0)` : `die Achse x = ${m}`; };

knobelArt("umklappen", {
  leer: () => ({ art: "umklappen", neu: [] }),
  istStand: (w) => istStellen(w.neu, MEISTENS),
  passt: () => true,
  fehlt: (_, s) => (s.neu.length ? null : "Du hast noch keine Nullstelle dazugesetzt."),
  brettText: (b) => `Graph mit den Nullstellen ${liste(b.gegeben)}. Dazu kommen möglichst wenige ganze Nullstellen von ${zahl(-RAND)} bis ${RAND}, sodass der Graph achsen- oder punktsymmetrisch wird.`,
  standText: (_, s) => (s.neu.length ? `neu: ${[...s.neu].sort((a, b) => a - b).map(zahl).join(", ")}` : "leer"),
  nachbarn: (_, l) => stellenDaneben(l.neu).map((neu) => ({ ...l, neu })),
  teile: (s) => s.neu,
  maengel: (b) => (ergaenzungen(b.gegeben)[0]?.length === b.dazu ? [] : ["Umklappen: Es geht mit einer anderen Zahl neuer Nullstellen."]),
});
const alle = (v: Versuch) => [...(v.brett as Brett as UmklappenBrett).gegeben, ...(v.stand as UmklappenStand).neu];
knobelRegel("umklappen.passt", (v) => {
  const l = alle(v);
  if (symmetrisch(l)) return null;
  const a = ohnePartner(l).find((x) => vielfach(l, x) > vielfach(l, mitte2(l) - x))!, p = mitte2(l) - a, da = vielfach(l, p);
  const wie = `${l.length % 2 ? "Gedreht um" : "Umgeklappt an"} ${mitteName(l).replace("die Achse", "der Achse")} landet die ${["", "", "doppelte ", "dreifache "][vielfach(l, a)] ?? ""}Nullstelle ${zahl(a)} auf ${zahl(p)}.`;
  return { text: `${wie} Dort ist ${da === 0 ? "keine" : da === 1 ? "nur eine einfache" : `nur eine ${["", "", "doppelte", "dreifache"][da] ?? "schwächere"}`}.`, stellen: [[a, p]] };
});
knobelRegel("umklappen.wenige", (v) => ((v.stand as UmklappenStand).neu.length <= (v.brett as Brett as UmklappenBrett).dazu ? null : "Der Graph ist symmetrisch. Es geht mit weniger neuen Nullstellen."));
