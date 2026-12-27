// Brettart „balance“: Auf einem Gitter liegen Punkte mit Buchstaben und eine Fingerspitze. Je drei angetippte Punkte sind die Ecken eines
// Pappdreiecks. Es balanciert, wenn sein Schwerpunkt genau auf dem Finger liegt. Gerechnet wird mit der dreifachen Koordinatensumme, also ganz.
import { knobelArt } from "./arten";
import type { Punkt } from "./ebene";
import { knobelRegel } from "./regeln";

type P = [x: number, y: number];
export interface BalanceBrett { art: "balance"; xMax: number; yMax: number; finger: P; punkte: P[]; /** so viele Dreiecke, kein Punkt zweimal */ dreiecke: number }
/** je Dreieck die Nummern seiner Punkte, höchstens drei */
export interface BalanceStand { art: "balance"; gruppen: number[][] }
declare module "./typen" {
  interface BrettArten { balance: BalanceBrett }
  interface StandArten { balance: BalanceStand }
}

export const balanceName = (i: number): string => String.fromCharCode(65 + i);
export const dreieckName = (g: readonly number[]): string => [...g].sort((a, b) => a - b).map(balanceName).join("");
/** Punkt antippen: frei → in das Dreieck, das gerade entsteht (sonst in das erste leere); vergeben → wieder heraus. null = alle Dreiecke sind fertig */
export function waehlePunkt(s: BalanceStand, i: number): BalanceStand | null {
  if (s.gruppen.some((g) => g.includes(i))) return { ...s, gruppen: s.gruppen.map((g) => g.filter((x) => x !== i)) };
  const an = aktivesDreieck(s);
  return an < 0 ? null : { ...s, gruppen: s.gruppen.map((g, k) => (k === an ? [...g, i] : g)) };
}
export const aktivesDreieck = (s: BalanceStand): number => { const halb = s.gruppen.findIndex((g) => g.length > 0 && g.length < 3); return halb >= 0 ? halb : s.gruppen.findIndex((g) => !g.length); };
export interface Kipp { platt: boolean; /** Schwerpunkt minus Finger, mal 3 */ dx: number; dy: number }
/** Wohin kippt das Dreieck? dx = dy = 0: es balanciert */
export function kippt(brett: BalanceBrett, g: readonly number[]): Kipp {
  const [a, b, c] = g.map((i) => brett.punkte[i]);
  return { platt: (b[0] - a[0]) * (c[1] - a[1]) === (b[1] - a[1]) * (c[0] - a[0]), dx: a[0] + b[0] + c[0] - 3 * brett.finger[0], dy: a[1] + b[1] + c[1] - 3 * brett.finger[1] };
}
const wohin = ({ dx, dy }: Kipp): string => {
  const w = [dy > 0 ? "oben" : "unten", dx > 0 ? "rechts" : "links"], klein = Math.min(Math.abs(dx), Math.abs(dy)) / Math.max(Math.abs(dx), Math.abs(dy));
  return klein > 0.41 ? `nach ${w[1]} ${w[0]}` : `nach ${Math.abs(dx) > Math.abs(dy) ? w[1] : w[0]}`;
};

const ort = ([x, y]: Punkt) => `(${x}|${y})`;
knobelArt("balance", {
  leer: (b) => ({ art: "balance", gruppen: Array.from({ length: b.dreiecke }, () => []) }),
  istStand: (w) => Array.isArray(w.gruppen) && w.gruppen.length <= 4 && w.gruppen.every((g) => Array.isArray(g) && g.length <= 3 && g.every((x) => Number.isInteger(x) && x >= 0 && x < 26)),
  passt: (b, s) => { const alle = s.gruppen.flat(); return s.gruppen.length === b.dreiecke && alle.every((i) => i < b.punkte.length) && new Set(alle).size === alle.length; },
  fehlt: (b, s) => {
    const n = s.gruppen.flat().length, soll = 3 * b.dreiecke;
    if (!n) return b.dreiecke === 1 ? "Wähle zuerst drei Punkte." : `Wähle zuerst Punkte für ${b.dreiecke === 2 ? "zwei" : "drei"} Dreiecke.`;
    if (n === soll) return null;
    return b.punkte.length === soll ? `${soll - n === 1 ? "Ein Punkt gehört" : `${soll - n} Punkte gehören`} noch zu keinem Dreieck.` : `Es fehl${soll - n === 1 ? "t noch eine Ecke" : `en noch ${soll - n} Ecken`}.`;
  },
  brettText: (b) => `Gitter, Fingerspitze bei ${ort(b.finger)}, Punkte ${b.punkte.map((p, i) => balanceName(i) + ort(p)).join(", ")}. Gesucht: ${b.dreiecke} Pappdreieck${b.dreiecke > 1 ? "e" : ""}, das auf dem Finger balanciert.`,
  standText: (_, s) => s.gruppen.filter((g) => g.length).map(dreieckName).sort().join(", ") || "leer",
  nachbarn: (b, l) => l.gruppen.flatMap((g, k) => g.flatMap((x, i) => b.punkte.flatMap((_, neu) => { const wo = l.gruppen.findIndex((h) => h.includes(neu)); return wo === k ? [] : [{ ...l, gruppen: l.gruppen.map((h, m) => (m === k ? h.map((y, j) => (j === i ? neu : y)) : h.map((y) => (y === neu ? x : y)))) }]; }))),
  teile: (s) => s.gruppen.map((g) => dreieckName(g)),
  verraet: (_, l, tipp) => l.gruppen.every((g) => new RegExp(`\\b${dreieckName(g)}\\b`).test(tipp)),
});
/** Alle Dreiecke balancieren; gemeldet wird, wohin sie kippen */
knobelRegel("balance.alle", (v) => {
  const brett = v.brett as BalanceBrett, gruppen = (v.stand as BalanceStand).gruppen;
  const alle = gruppen.map((g) => ({ name: dreieckName(g), k: kippt(brett, g) }));
  const platt = alle.filter(({ k }) => k.platt), schief = alle.filter(({ k }) => !k.platt && (k.dx || k.dy)), gut = alle.filter(({ k }) => !k.platt && !k.dx && !k.dy);
  if (gut.length === alle.length) return null;
  if (alle.length === 1) return platt.length ? "Diese drei Punkte liegen auf einer Linie." : `Das Dreieck ${alle[0].name} kippt ${wohin(alle[0].k)}.`;
  return [
    ...platt.map(({ name }) => `${[...name].join(", ").replace(/, (?=.$)/, " und ")} liegen auf einer Linie.`),
    ...(schief.length ? [`${schief.map(({ name, k }, i) => `${name} ${i ? "" : "kippt "}${wohin(k)}`).join(", ")}.`] : []),
    ...(gut.length ? [`${gut.map(({ name }) => name).join(" und ")} balancier${gut.length > 1 ? "en" : "t"}.`] : []),
  ].join(" ");
});
