// Brettart „tasten“: Aus einer ganzrationalen Funktion soll mit nur drei Tasten eine andere werden: ableiten, Stammfunktion ohne Konstante, mal x. Eine Funktion ist
// die Liste ihrer Summanden [Hochzahl, Zähler, Nenner]; keine Taste fasst zwei Summanden zusammen, also behält jeder seine Bahn, bis er als Konstante verschwindet.
import { knobelArt } from "./arten";
import { bruch } from "./bruch";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

/** Summand [Hochzahl, Zähler, Nenner] */
export type Summand = readonly [hoch: number, z: number, n: number];
/** hoechstens so viele Tipper; start und ziel mit der kleinsten Hochzahl zuerst */
export interface TastenBrett { art: "tasten"; start: Summand[]; ziel: Summand[]; hoechstens: number }
/** gedrückte Tasten: Nummern aus TASTEN */
export interface TastenStand { art: "tasten"; schritte: number[] }
declare module "./typen" {
  interface BrettArten { tasten: TastenBrett }
  interface StandArten { tasten: TastenStand }
}
export const TASTEN = [
  { tex: "f'", wort: "ableiten", zeichen: "′" },
  { tex: "\\int\\! f", wort: "Stammfunktion", zeichen: "∫" },
  { tex: "f \\cdot x", wort: "mal x", zeichen: "· x" },
] as const;
/** wirkt auf einen Summanden; null = er verschwindet */
export function tasteAuf([h, z, n]: Summand, taste: number): Summand | null {
  if (taste === 2) return [h + 1, z, n];
  if (taste === 0) return h ? [h - 1, ...bruch(z * h, n)] : null;
  return [h + 1, ...bruch(z, n * (h + 1))];
}
export const druecke = (f: readonly Summand[], taste: number): Summand[] => f.flatMap((s) => { const neu = tasteAuf(s, taste); return neu ? [neu] : []; });
/** Funktionen der Reihe nach, vorn der Start; ist eine 0 (leere Liste), endet der Lauf dort */
export function tastenLauf(start: readonly Summand[], schritte: readonly number[]): Summand[][] {
  const lauf: Summand[][] = [[...start]];
  for (const s of schritte) { const neu = druecke(lauf[lauf.length - 1], s); lauf.push(neu); if (!neu.length) break; }
  return lauf;
}
export const gleicheFunktion = (a: readonly Summand[], b: readonly Summand[]): boolean => a.length === b.length && a.every((s, i) => s.every((q, j) => q === b[i][j]));
/** „\\frac{3}{2}x^2 + 4“ */
export const funktionTex = (f: readonly Summand[]): string => (!f.length ? "0" : [...f].reverse().map(([h, z, n]) => `${z === 1 && n === 1 && h ? "" : n === 1 ? z : `\\frac{${z}}{${n}}`}${h ? `x${h > 1 ? `^{${h}}` : ""}` : ""}`).join(" + "));
const klar = (f: readonly Summand[]): string => (!f.length ? "0" : [...f].reverse().map(([h, z, n]) => `${z === 1 && n === 1 && h ? "" : n === 1 ? z : `${z}/${n}`}${h ? `x${h > 1 ? `^${h}` : ""}` : ""}`).join(" + "));

knobelArt("tasten", {
  leer: () => ({ art: "tasten", schritte: [] }),
  istStand: (w) => Array.isArray(w.schritte) && w.schritte.length <= 12 && w.schritte.every((s) => s === 0 || s === 1 || s === 2),
  passt: (b, s) => s.schritte.length <= b.hoechstens,
  fehlt: (_, s) => (s.schritte.length ? null : "Tippe zuerst auf eine Taste."),
  brettText: (b) => `Start ${klar(b.start)}, Ziel ${klar(b.ziel)}. Tasten: ableiten, Stammfunktion ohne Konstante, mal x. Höchstens ${b.hoechstens} Schritte.`,
  standText: (b, s) => { const lauf = tastenLauf(b.start, s.schritte); return `${s.schritte.map((k) => TASTEN[k].zeichen).join("  ") || "leer"} (${lauf.map(klar).join(" → ")})`; },
  nachbarn: (_, l) => l.schritte.flatMap((k, i) => [0, 1, 2].filter((q) => q !== k).map((q) => ({ ...l, schritte: l.schritte.map((x, j) => (j === i ? q : x)) }))),
  teile: (s) => s.schritte.map((k, i) => `${i}:${k}`),
});
knobelRegel("tasten.ziel", (v: Versuch) => {
  const b = v.brett as Brett as TastenBrett, lauf = tastenLauf(b.start, (v.stand as TastenStand).schritte), ende = lauf[lauf.length - 1];
  return !ende.length ? "Die Ableitung ist 0. Von dort führt keine Taste mehr weg." : gleicheFunktion(ende, b.ziel) ? null : `Du hast $${funktionTex(ende)}$. Gesucht ist $${funktionTex(b.ziel)}$.`;
});
