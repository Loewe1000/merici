// Plus-Minus-Mauer: Jeder Stein ist das Produkt der zwei darunter, gerechnet wird nur mit dem Vorzeichen. Kippen lässt sich die unterste Reihe.
import { knobelArt } from "./arten";
import { kleineZahlen } from "./deckung";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface VorzeichenmauerBrett {
  art: "vorzeichenmauer";
  /** Steine in der untersten Reihe */
  steine: number;
  /** verlangte Vorzeichen: [Reihe ab 0 = unterste, Stelle ab 0 von links, 1 = Minus, 0 = Plus] */
  ringe?: [number, number, number][];
  /** feste Steine unten: [Stelle, 1 = Minus, 0 = Plus] */
  fest?: [number, number][];
}
/** unterste Reihe, 1 = Minus */
export interface VorzeichenmauerStand { art: "vorzeichenmauer"; unten: number[] }
declare module "./typen" { interface BrettArten { vorzeichenmauer: VorzeichenmauerBrett } interface StandArten { vorzeichenmauer: VorzeichenmauerStand } }

/** alle Reihen von unten nach oben, 1 = Minus */
export function mauerReihen(unten: readonly number[]): number[][] {
  const out = [[...unten]];
  while (out.at(-1)!.length > 1) { const da = out.at(-1)!; out.push(da.slice(1).map((r, i) => (r === da[i] ? 0 : 1))); }
  return out;
}
export const minusSteine = (unten: readonly number[]): number => mauerReihen(unten).flat().filter(Boolean).length;
const wort = (m: number) => (m ? "Minus" : "Plus");
export const zeichenWorte = (unten: readonly number[]): string => unten.map(wort).join(", ");
const passtRing = (reihen: number[][], [r, s, m]: [number, number, number]) => reihen[r]?.[s] === m;
/** alle unteren Reihen, die passen: zu den Ringen bzw. mit den meisten Minussteinen */
export function mauerLoesungen(b: VorzeichenmauerBrett): number[][] {
  const alle = Array.from({ length: 2 ** b.steine }, (_, n) => Array.from({ length: b.steine }, (_, i) => (n >> i) & 1)).filter((u) => (b.fest ?? []).every(([s, m]) => u[s] === m));
  if (b.ringe) return alle.filter((u) => { const r = mauerReihen(u); return b.ringe!.every((q) => passtRing(r, q)); });
  const zahl = alle.map(minusSteine), meiste = Math.max(...zahl);
  return alle.filter((_, i) => zahl[i] === meiste);
}
const von = (v: Versuch): [VorzeichenmauerBrett, VorzeichenmauerStand] => [v.brett as Brett as VorzeichenmauerBrett, v.stand as VorzeichenmauerStand];

knobelArt("vorzeichenmauer", {
  leer: (b) => ({ art: "vorzeichenmauer", unten: Array.from({ length: b.steine }, (_, i) => b.fest?.find((f) => f[0] === i)?.[1] ?? 0) }),
  istStand: (w) => kleineZahlen(w.unten, 1, 12),
  passt: (b, s) => s.unten.length === b.steine && (b.fest ?? []).every(([i, m]) => s.unten[i] === m),
  fehlt: () => null,
  brettText: (b) => `Mauer mit ${b.steine} Steinen in der untersten Reihe, dort lassen sich Vorzeichen umdrehen.${b.ringe ? ` Verlangt sind (Reihe von unten, Stein von links): ${b.ringe.map(([r, s, m]) => `${r + 1}, ${s + 1} ${wort(m)}`).join("; ")}.` : ""}${b.fest ? ` Fest liegen unten: ${b.fest.map(([s, m]) => `Stein ${s + 1} ${wort(m)}`).join(", ")}.` : ""}`,
  standText: (_, s) => s.unten.map((m) => (m ? "−" : "+")).join(""),
  nachbarn: (b, l) => l.unten.flatMap((m, i) => (b.fest?.some((f) => f[0] === i) ? [] : [{ ...l, unten: l.unten.map((q, j) => (j === i ? 1 - m : q)) }])),
  teile: (s) => s.unten.map((m, i) => `${i}:${m}`),
});
knobelMessung("vorzeichenmauer.minus", (v) => minusSteine(von(v)[1].unten));
knobelRegel("vorzeichenmauer.ringe", (v) => {
  const [b, s] = von(v), reihen = mauerReihen(s.unten), falsch = [...(b.ringe ?? [])].sort((p, q) => p[0] - q[0] || p[1] - q[1]).find((q) => !passtRing(reihen, q));
  return falsch ? { text: `Der umrandete Stein in Reihe ${falsch[0] + 1} von unten ist ${wort(1 - falsch[2])}, er soll ${wort(falsch[2])} sein.`, stellen: [[falsch[1], falsch[0]]] } : null;
});
/** so viele Minussteine wie möglich; immer mit weiter: true. Daten: beste */
knobelRegel("vorzeichenmauer.meiste", (v, d) => { const n = minusSteine(von(v)[1].unten); return n >= Number(d.beste) ? null : `Deine Mauer hat ${n === 1 ? "1 Minusstein" : `${n} Minussteine`}. Es geht noch mehr.`; });
