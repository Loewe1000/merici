// Brettart „lottoschein“: wenige Lottoscheine so ausfüllen, dass bei jeder möglichen Ziehung einer davon genug Richtige hat.
import { knobelArt } from "./arten";
import { kleineZahlen } from "./deckung";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export interface LottoscheinBrett {
  art: "lottoschein";
  /** Zahlen 1 bis … auf jedem Schein */
  zahlen: number;
  /** Kreuze je Schein */
  je: number;
  /** so viele Zahlen werden gezogen */
  gezogen: number;
  /** so viele davon soll mindestens ein Schein haben */
  richtige: number;
  /** je Schein und Zahl „.“ = frei, x = Kreuz steht fest, - = gesperrt */
  fest: string[];
}
/** Schein für Schein je Zahl 1 = Kreuz */
export interface LottoscheinStand { art: "lottoschein"; kreuze: number[] }
declare module "./typen" { interface BrettArten { lottoschein: LottoscheinBrett } interface StandArten { lottoschein: LottoscheinStand } }

const gemerkt = new Map<string, number[][]>();
/** alle Ziehungen: k Zahlen aus 1 bis n, der Reihe nach */
export function ziehungen(n: number, k: number): number[][] {
  const s = `${n}.${k}`;
  if (!gemerkt.has(s)) { const out: number[][] = [], geh = (ab: number, da: number[]) => { if (da.length === k) out.push(da); else for (let z = ab; z <= n; z++) geh(z + 1, [...da, z]); }; geh(1, []); gemerkt.set(s, out); }
  return gemerkt.get(s)!;
}
/** Zahlen auf Schein i */
export const scheinZahlen = (zahlen: number, kreuze: readonly number[], i: number): number[] => Array.from({ length: zahlen }, (_, z) => z + 1).filter((z) => kreuze[i * zahlen + z - 1]);
export const treffer = (zahlen: number, kreuze: readonly number[], i: number, zug: readonly number[]): number => zug.filter((z) => kreuze[i * zahlen + z - 1]).length;
/** je Ziehung die meisten Richtigen auf einem Schein */
export const beste = (b: LottoscheinBrett, kreuze: readonly number[]): number[] => ziehungen(b.zahlen, b.gezogen).map((zug) => Math.max(...b.fest.map((_, i) => treffer(b.zahlen, kreuze, i, zug))));

const WORT = ["null", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben"], von = (v: Versuch): [LottoscheinBrett, number[]] => [v.brett as Brett as LottoscheinBrett, (v.stand as LottoscheinStand).kreuze];
const zeichen = (b: LottoscheinBrett, i: number) => b.fest[Math.floor(i / b.zahlen)][i % b.zahlen];
knobelArt("lottoschein", {
  leer: (b) => ({ art: "lottoschein", kreuze: [...b.fest.join("")].map((z) => (z === "x" ? 1 : 0)) }),
  istStand: (w) => kleineZahlen(w.kreuze, 1, 60),
  passt: (b, s) => s.kreuze.length === b.fest.length * b.zahlen && s.kreuze.every((q, i) => zeichen(b, i) === "." || q === (zeichen(b, i) === "x" ? 1 : 0)),
  fehlt: (b, s) => {
    const n = b.fest.map((_, i) => scheinZahlen(b.zahlen, s.kreuze, i).length), i = n.findIndex((x) => x !== b.je);
    return i < 0 ? null : `Schein ${i + 1} hat ${n[i] === 1 ? "ein Kreuz" : n[i] ? `${WORT[n[i]] ?? n[i]} Kreuze` : "kein Kreuz"}, es sollen ${WORT[b.je]} sein.`;
  },
  brettText: (b) => `${b.fest.length} Lottoscheine mit den Zahlen 1 bis ${b.zahlen}, je ${b.je} Kreuze. Gezogen werden ${b.gezogen} Zahlen, mindestens ein Schein soll ${b.richtige} Richtige haben. Vorgaben je Schein (x = Kreuz fest, - = gesperrt): ${b.fest.join(" ")}.`,
  standText: (b, s) => b.fest.map((_, i) => `Schein ${i + 1}: ${scheinZahlen(b.zahlen, s.kreuze, i).join(", ") || "leer"}`).join("; "),
  // ein Kreuz desselben Scheins auf eine andere freie Zahl
  nachbarn: (b, l) => l.kreuze.flatMap((q, i) => (!q || zeichen(b, i) !== "." ? [] : l.kreuze.flatMap((r, j) => (r || zeichen(b, j) !== "." || Math.floor(i / b.zahlen) !== Math.floor(j / b.zahlen) ? [] : [{ ...l, kreuze: l.kreuze.map((x, k) => (k === i ? 0 : k === j ? 1 : x)) }])))),
  teile: (s) => s.kreuze.map((q, i) => `${i}:${q}`),
  maengel: (b) => (b.fest.some((f) => f.length !== b.zahlen || !/^[.x-]+$/.test(f)) ? ["Lottoschein: Jeder Schein braucht für jede Zahl ein Zeichen."] : []),
});
knobelMessung("lottoschein.durch", (v) => { const [b, k] = von(v); return beste(b, k).filter((x) => x < b.richtige).length; });
/** keine Ziehung rutscht durch; stellen = [[Nummer der Ziehung]] der ersten */
knobelRegel("lottoschein.sicher", (v) => {
  const [b, k] = von(v), schlecht = beste(b, k).flatMap((x, i) => (x < b.richtige ? [i] : [])), alle = ziehungen(b.zahlen, b.gezogen);
  return schlecht.length ? { text: `${schlecht.length} von ${alle.length} Ziehungen ${schlecht.length === 1 ? "rutscht" : "rutschen"} durch, zum Beispiel ${alle[schlecht[0]].join(", ")}.`, stellen: [[schlecht[0]]] } : null;
});
