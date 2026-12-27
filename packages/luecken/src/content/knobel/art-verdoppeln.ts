// Brettart „verdoppeln“: Gläser mit ganzen Bechern Saft. Umgießen geht nur so, dass sich der Saft im Zielglas verdoppelt. Der Stand ist die Liste der
// Schritte [von, nach]. Ein Schritt, der nicht geht, kommt gar nicht erst in den Stand.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";

export interface VerdoppelnBrett { art: "verdoppeln"; /** Becher am Anfang */ glaeser: number[]; /** höchstens so viele Schritte */ plaetze: number }
export interface VerdoppelnStand { art: "verdoppeln"; schritte: [number, number][] }
declare module "./typen" {
  interface BrettArten { verdoppeln: VerdoppelnBrett }
  interface StandArten { verdoppeln: VerdoppelnStand }
}
export const glasName = (nr: number): string => String.fromCharCode(65 + nr);
/** null = geht nicht: das Ziel ist leer oder im anderen Glas ist zu wenig */
export function verdopple(da: readonly number[], [von, nach]: readonly [number, number]): number[] | null {
  return von !== nach && da[nach] > 0 && da[von] >= da[nach] ? da.map((m, i) => (i === von ? m - da[nach] : i === nach ? 2 * m : m)) : null;
}
/** warum ein Schritt nicht geht */
export const gehtNicht = (da: readonly number[], von: number, nach: number): string =>
  da[nach] === 0 ? `In ${glasName(nach)} ist nichts, was sich verdoppeln könnte.` : `In ${glasName(von)} ${da[von] === 1 ? "ist nur 1 Becher" : da[von] ? `sind nur ${da[von]} Becher` : "ist nichts"}, in ${glasName(nach)} ${da[nach] === 1 ? "ist 1" : `sind ${da[nach]}`}. Das reicht nicht zum Verdoppeln.`;
/** Füllungen vom Anfang bis zum Ende; kürzer, wenn ein Schritt nicht geht */
export function saftLauf(brett: VerdoppelnBrett, schritte: readonly [number, number][]): number[][] {
  const lauf = [brett.glaeser];
  for (const s of schritte) { const neu = verdopple(lauf[lauf.length - 1], s); if (!neu) break; lauf.push(neu); }
  return lauf;
}
const reihe = (l: readonly (string | number)[]) => `${l.slice(0, -1).join(", ")} und ${l[l.length - 1]}`;
const wort = (s: readonly [number, number]) => `${glasName(s[0])} nach ${glasName(s[1])}`;
const ganz = (n: unknown, bis: number): boolean => typeof n === "number" && Number.isInteger(n) && n >= 0 && n < bis;

knobelArt("verdoppeln", {
  leer: () => ({ art: "verdoppeln", schritte: [] }),
  istStand: (w) => Array.isArray(w.schritte) && w.schritte.length <= 20 && w.schritte.every((s) => Array.isArray(s) && s.length === 2 && s.every((n) => ganz(n, 8))),
  passt: (brett, s) => s.schritte.length <= brett.plaetze && s.schritte.every((k) => k.every((n) => n < brett.glaeser.length)) && saftLauf(brett, s.schritte).length === s.schritte.length + 1,
  fehlt: (_, s) => (s.schritte.length ? null : "Gieße zuerst etwas um."),
  brettText: (brett) => `Gläser mit Saft: ${brett.glaeser.map((m, i) => `${glasName(i)} ${m}`).join(", ")} Becher. Höchstens ${brett.plaetze} Mal umgießen, immer so viel, dass sich der Saft im anderen Glas verdoppelt.`,
  standText: (brett, s) => (s.schritte.length ? `${s.schritte.map(wort).join(", ")} (am Ende ${saftLauf(brett, s.schritte).at(-1)!.join(", ")})` : "nichts umgegossen"),
  nachbarn: (brett, l) => [
    { art: "verdoppeln", schritte: l.schritte.slice(0, -1) },
    ...brett.glaeser.flatMap((_, von) => brett.glaeser.map((_, nach) => ({ art: "verdoppeln" as const, schritte: [...l.schritte.slice(0, -1), [von, nach] as [number, number]] }))).filter((s) => saftLauf(brett, s.schritte).length === s.schritte.length + 1),
  ],
  teile: (s) => s.schritte.map((k, i) => `${i}:${k.join("")}`),
  verraet: (_, l, tipp) => tipp.includes(l.schritte.map(wort).join(", ")),
  maengel: (brett) => (brett.glaeser.length < 2 || brett.glaeser.length > 4 || brett.glaeser.some((m) => !ganz(m, 100)) ? ["Saftbar: zwei bis vier Gläser mit ganzen Bechern."] : []),
});
const ende = (v: Versuch): number[] | null => (v.brett.art === "verdoppeln" && v.stand.art === "verdoppeln" ? saftLauf(v.brett, v.stand.schritte).at(-1)! : null);
/** Füllung am Ende als Text „8, 8 und 8“ */
knobelMessung("verdoppeln.ende", (v) => { const e = ende(v); return e && reihe(e); });
/** Am Ende ist überall gleich viel */
knobelRegel("verdoppeln.gleich", (v) => { const e = ende(v); return !e ? "Die Gläser fehlen." : e.every((m) => m === e[0]) ? null : `In den Gläsern sind ${reihe(e)} Becher. Es soll überall gleich viel sein.`; });
/** Am Ende ist ein Glas leer */
knobelRegel("verdoppeln.leer", (v) => { const e = ende(v); return !e ? "Die Gläser fehlen." : e.includes(0) ? null : `In den Gläsern sind ${reihe(e)} Becher. Es ist noch kein Glas leer.`; });
