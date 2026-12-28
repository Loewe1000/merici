// Brettart „knickfigur“: Viereck oder Fünfeck im Raum, A und B stehen fest, die übrigen Ecken bekommen Koordinaten von 0 bis feld. Es geht um rechte Winkel
// und gleich lange Seiten.
import { knobelArt } from "./arten";
import { abstand2, gleich3, istOrt, minus3, ortText, skalar, type V, type V3 } from "./raum";
import { knobelRegel } from "./regeln";

export interface KnickfigurBrett { art: "knickfigur"; feld: number; /** Ecken A und B */ fest: [V3, V3]; ecken: 4 | 5; /** so viele rechte Winkel, genau */ rechte: number; /** so viele gleich lange Seiten, genau */ gleich?: number }
/** freie Ecken C, D, E; null = noch nicht gesetzt */
export interface KnickfigurStand { art: "knickfigur"; frei: (V3 | null)[] }
declare module "./typen" {
  interface BrettArten { knickfigur: KnickfigurBrett }
  interface StandArten { knickfigur: KnickfigurStand }
}
export const ECKNAMEN = [..."ABCDE"];
/** Skalarprodukt der beiden Seitenvektoren an jeder Ecke */
export const skalare = (p: readonly V[]): number[] => p.map((q, i) => skalar(minus3(p.at(i - 1)!, q), minus3(p[(i + 1) % p.length], q)));
/** Quadrate der Seitenlängen von AB bis zur letzten */
export const seiten2 = (p: readonly V[]): number[] => p.map((q, i) => abstand2(q, p[(i + 1) % p.length]));
/** größte Zahl gleich langer Seiten */
export const gleiche = (p: readonly V[]): number => { const s = seiten2(p); return Math.max(...s.map((x) => s.filter((y) => y === x).length)); };
const doppelt = (p: readonly V[]): [number, number] | null => { for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (gleich3(p[i], p[j])) return [i, j]; return null; };
export const knickPasst = (b: Pick<KnickfigurBrett, "rechte" | "gleich">, p: readonly V[]): boolean => !doppelt(p) && skalare(p).filter((s) => s === 0).length === b.rechte && (!b.gleich || gleiche(p) === b.gleich);

/** alle Lösungen (freie Ecken) */
export function knickLoesungen(b: KnickfigurBrett): V3[][] {
  const n = b.feld + 1, alle: V3[] = Array.from({ length: n ** 3 }, (_, i) => [Math.floor(i / n / n), Math.floor(i / n) % n, i % n]), [A, B] = b.fest, out: V3[][] = [];
  const recht = (a: V, q: V, c: V) => skalar(minus3(a, q), minus3(c, q)) === 0;
  if (b.ecken === 4) { for (const C of alle) for (const D of alle) if (knickPasst(b, [A, B, C, D])) out.push([C, D]); return out; }
  // Fünfeck mit lauter rechten Winkeln: C liegt senkrecht an B, E senkrecht an A
  const cs = alle.filter((p) => !gleich3(p, B) && recht(A, B, p)), es = alle.filter((p) => !gleich3(p, A) && recht(B, A, p));
  for (const C of cs) { const ds = alle.filter((p) => !gleich3(p, C) && recht(B, C, p)); for (const D of ds) for (const E of es) if (recht(C, D, E) && recht(D, E, A) && knickPasst(b, [A, B, C, D, E])) out.push([C, D, E]); }
  return out;
}
const reihe = (l: readonly string[]) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} und ${l.at(-1)}`), ZAHL = ["null", "eine", "zwei", "drei", "vier", "fünf"], figur = (n: number) => (n === 4 ? "Viereck" : "Fünfeck");
const alleEcken = (b: KnickfigurBrett, s: KnickfigurStand): (V3 | null)[] => [...b.fest, ...s.frei];

knobelArt("knickfigur", {
  leer: (b) => ({ art: "knickfigur", frei: Array.from({ length: b.ecken - 2 }, () => null) }),
  istStand: (w) => Array.isArray(w.frei) && w.frei.length <= 3 && w.frei.every((p) => p === null || istOrt(p, 0, 9)),
  passt: (b, s) => s.frei.length === b.ecken - 2 && s.frei.every((p) => p === null || istOrt(p, 0, b.feld)),
  fehlt: (_b, s) => { const l = s.frei.flatMap((p, i) => (p ? [] : [ECKNAMEN[i + 2]])); return l.length ? `${l.length === 1 ? "Die Ecke" : "Die Ecken"} ${reihe(l)} ${l.length === 1 ? "fehlt" : "fehlen"} noch.` : null; },
  brettText: (b) => `Drehbares Bild mit Koordinaten von 0 bis ${b.feld}. ${figur(b.ecken)} ${ECKNAMEN.slice(0, b.ecken).join("")}, fest sind A${ortText(b.fest[0])} und B${ortText(b.fest[1])}.`,
  standText: (_b, s) => s.frei.map((p, i) => ECKNAMEN[i + 2] + (p ? ortText(p) : " fehlt")).join(", "),
  // eine Ecke einen Schritt weiter
  nachbarn: (b, l) => l.frei.flatMap((p, i) => (p ? [0, 1, 2].flatMap((k) => [-1, 1].map((d) => p.map((x, a) => (a === k ? x + d : x)) as V3)).filter((q) => istOrt(q, 0, b.feld)).map((q) => ({ ...l, frei: l.frei.map((x, j) => (j === i ? q : x)) })) : [])),
  teile: (s) => s.frei.flatMap((p, i) => (p ? p.map((x, k) => `${i}${k}${x}`) : [])),
  verraet: (_b, l, tipp) => l.frei.every((p) => !!p && tipp.includes(ortText(p))),
  maengel: (b) => (b.fest.length === 2 && b.fest.every((p) => istOrt(p, 0, b.feld)) && !gleich3(b.fest[0], b.fest[1]) ? [] : ["Knickfigur: A und B verschieden, im Feld"]),
});

knobelRegel("knickfigur.verschieden", (v) => {
  const p = alleEcken(v.brett as unknown as KnickfigurBrett, v.stand as unknown as KnickfigurStand) as V3[], d = doppelt(p);
  return d && `${ECKNAMEN[d[0]]} und ${ECKNAMEN[d[1]]} liegen auf demselben Punkt. Alle Ecken sollen verschieden sein.`;
});
knobelRegel("knickfigur.winkel", (v) => {
  const b = v.brett as unknown as KnickfigurBrett, p = alleEcken(b, v.stand as unknown as KnickfigurStand) as V3[], bei = skalare(p).flatMap((s, i) => (s === 0 ? [ECKNAMEN[i]] : [])), n = bei.length;
  if (n === b.rechte) return null;
  const ziel = b.rechte === b.ecken ? `Gesucht sind alle ${ZAHL[b.ecken]} Ecken.` : `Gesucht sind genau ${ZAHL[b.rechte]}.`;
  return `${!n ? `Dein ${figur(b.ecken)} hat keinen rechten Winkel.` : n === b.ecken ? `Dein ${figur(b.ecken)} hat ${ZAHL[n]} rechte Winkel.` : n === 1 ? `Einen rechten Winkel gibt es bei ${bei[0]}.` : `Rechte Winkel gibt es bei ${reihe(bei)}.`} ${ziel}`;
});
knobelRegel("knickfigur.seiten", (v) => {
  const b = v.brett as unknown as KnickfigurBrett, n = gleiche(alleEcken(b, v.stand as unknown as KnickfigurStand) as V3[]);
  return n === b.gleich ? null : n === 1 ? `Alle Winkel sind rechte. Gesucht sind noch genau ${ZAHL[b.gleich!]} gleich lange Seiten.` : `Alle Winkel sind rechte. Gleich lang sind ${ZAHL[n]} Seiten, gesucht sind genau ${ZAHL[b.gleich!]}.`;
});
