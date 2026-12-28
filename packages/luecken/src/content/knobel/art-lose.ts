// Brettart „lose“: Lose zu einem Würfelwurf kaufen (oder verkaufen). Jedes Los trägt einige Augenzahlen und einen Preis; fällt eine davon, bringt es die
// Auszahlung. Gesucht ist ein Einkauf, der bei jeder Augenzahl Gewinn macht. Der Stand ist die Stückzahl je Los, verkaufte Lose zählen negativ.
import { knobelArt } from "./arten";
import { knobelRegel } from "./regeln";
import type { Brett } from "./typen";

export interface Los { zahlen: number[]; preis: number }
export interface LoseBrett { art: "lose"; lose: Los[]; auszahlung: number; /** kleinste und größte Stückzahl je Los: 0 bis 1 = antippen, unter 0 = verkaufen */ von: number; bis: number }
export interface LoseStand { art: "lose"; zahl: number[] }
declare module "./typen" {
  interface BrettArten { lose: LoseBrett }
  interface StandArten { lose: LoseStand }
}

/** Was der ganze Einkauf kostet; unter 0 = man bekommt Geld */
export const einsatz = (b: LoseBrett, zahl: readonly number[]): number => b.lose.reduce((s, l, i) => s + l.preis * zahl[i], 0);
/** So viele der Lose tragen diese Augenzahl, verkaufte negativ */
export const treffer = (b: LoseBrett, zahl: readonly number[], auge: number): number => b.lose.reduce((s, l, i) => s + (l.zahlen.includes(auge) ? zahl[i] : 0), 0);
/** Gewinn bei 1 bis 6 */
export const gewinne = (b: LoseBrett, zahl: readonly number[]): number[] => [1, 2, 3, 4, 5, 6].map((a) => b.auszahlung * treffer(b, zahl, a) - einsatz(b, zahl));
const MAL = ["", "einmal", "zweimal", "dreimal"];
export const losName = (l: Los): string => l.zahlen.join(", ");
/** „zweimal 1, 4 verkaufen“ */
export const losText = (l: Los, n: number): string => `${MAL[Math.abs(n)]} ${losName(l)} ${n < 0 ? "verkaufen" : "kaufen"}`;

knobelArt("lose", {
  leer: (b) => ({ art: "lose", zahl: b.lose.map(() => 0) }),
  istStand: (w) => Array.isArray(w.zahl) && w.zahl.length >= 1 && w.zahl.length <= 12 && w.zahl.every((n) => Number.isInteger(n) && Math.abs(n) <= 9),
  passt: (b, s) => s.zahl.length === b.lose.length && s.zahl.every((n) => n >= b.von && n <= b.bis),
  fehlt: (_, s) => (s.zahl.every((n) => n === 0) ? "Du hast noch kein Los." : null),
  brettText: (b) => `Lose zu einem Würfelwurf, Auszahlung ${b.auszahlung} €: ${b.lose.map((l) => `Zahlen ${losName(l)} für ${l.preis} €`).join("; ")}. ${b.von < 0 ? `Je Los höchstens ${b.bis} kaufen oder ${-b.von} verkaufen.` : `Je Los höchstens ${b.bis}.`}`,
  standText: (b, s) => b.lose.flatMap((l, i) => (s.zahl[i] ? [losText(l, s.zahl[i])] : [])).join("; ") || "kein Los",
  nachbarn: (b, l) => l.zahl.flatMap((n, i) => [n - 1, n + 1].filter((x) => x >= b.von && x <= b.bis).map((x) => ({ art: "lose" as const, zahl: l.zahl.map((q, j) => (j === i ? x : q)) }))),
  teile: (s) => s.zahl.map((n, i) => `${i}: ${n}`),
  maengel: (b) => [...(b.lose.length <= 7 ? [] : ["Lose: höchstens sieben passen aufs Brett."]), ...(b.lose.every((l) => l.zahlen.length <= 4 && l.zahlen.every((z) => z >= 1 && z <= 6)) ? [] : ["Lose: je Los höchstens vier Augenzahlen von 1 bis 6."])],
});

/** Gewinn bei jeder Augenzahl; gemeldet wird die schlechteste */
knobelRegel("lose.sicher", (v) => {
  const b = v.brett as Brett as LoseBrett, g = gewinne(b, v.stand.art === "lose" ? v.stand.zahl : []), schlecht = Math.min(...g), auge = g.indexOf(schlecht) + 1;
  if (schlecht > 0) return null;
  return { text: `Bei der ${auge} ${schlecht === 0 ? "bleiben dir genau 0 €" : `machst du ${-schlecht} € Verlust`}. Gesucht ist Gewinn bei jeder Zahl.`, stellen: g.flatMap((x, i) => (x <= 0 ? [[i + 1]] : [])) };
});

/** alle Einkäufe mit Gewinn bei jeder Augenzahl (höchstens 5 hoch 5 Möglichkeiten) */
export function loseLoesungen(b: LoseBrett): number[][] {
  const out: number[][] = [], zahl = b.lose.map(() => 0);
  const rec = (i: number, g: number[]) => {
    if (i === b.lose.length) { if (g.every((x) => x > 0)) out.push([...zahl]); return; }
    for (let n = b.von; n <= b.bis; n++) { zahl[i] = n; rec(i + 1, g.map((x, a) => x + n * ((b.lose[i].zahlen.includes(a + 1) ? b.auszahlung : 0) - b.lose[i].preis))); }
  };
  rec(0, [0, 0, 0, 0, 0, 0]);
  return out;
}
