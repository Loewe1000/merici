// Türen: Tabelle Kinder × Türen, ein Kreuz heißt „dieses Kind öffnet diese Tür“. Gezählt wird, in wie vielen Verteilungen der Namen jedes Kind
// seinen Namen findet.
import { knobelArt } from "./arten";
import { feldText, kleineZahlen } from "./deckung";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface TuerenBrett {
  art: "tueren";
  /** ein Kind je Zeile; es gibt genauso viele Türen */
  namen: string[];
  /** hier hat das Kind keinen Schlüssel: [Tür, Kind] ab 0 */
  schloesser: Zelle[];
  /** so viele Türen öffnet jedes Kind */
  je?: number[];
  /** so viele Kreuze gibt es zusammen */
  zusammen?: number;
}
/** zeilenweise je Kind und Tür, 1 = Kreuz */
export interface TuerenStand { art: "tueren"; kreuze: number[] }
declare module "./typen" { interface BrettArten { tueren: TuerenBrett } interface StandArten { tueren: TuerenStand } }

const gemerkt = new Map<number, number[][]>();
/** alle Verteilungen der Namen: je Kind die Tür, hinter der sein Name hängt */
export function faelleVon(n: number): number[][] {
  if (!gemerkt.has(n)) {
    const out: number[][] = [], weiter = (da: number[]) => { if (da.length === n) out.push(da); else for (let t = 0; t < n; t++) if (!da.includes(t)) weiter([...da, t]); };
    weiter([]);
    gemerkt.set(n, out);
  }
  return gemerkt.get(n)!;
}
export const fallGut = (n: number, kreuze: readonly number[], fall: readonly number[]): boolean => fall.every((tuer, kind) => kreuze[kind * n + tuer] === 1);
export const guteFaelle = (n: number, kreuze: readonly number[]): number => faelleVon(n).filter((f) => fallGut(n, kreuze, f)).length;
export const hatSchloss = (b: TuerenBrett, i: number): boolean => b.schloesser.some(([t, k]) => k * b.namen.length + t === i);
export const kreuzeVon = (n: number, kreuze: readonly number[], kind: number): number => kreuze.slice(kind * n, kind * n + n).filter(Boolean).length;
const von = (v: Versuch): [TuerenBrett, TuerenStand] => [v.brett as Brett as TuerenBrett, v.stand as TuerenStand];

knobelArt("tueren", {
  leer: (b) => ({ art: "tueren", kreuze: Array.from({ length: b.namen.length ** 2 }, () => 0) }),
  istStand: (w) => kleineZahlen(w.kreuze, 1),
  passt: (b, s) => s.kreuze.length === b.namen.length ** 2 && s.kreuze.every((q, i) => !q || !hatSchloss(b, i)),
  fehlt: (b, s) => {
    const n = b.namen.length, i = b.je?.findIndex((soll, k) => kreuzeVon(n, s.kreuze, k) !== soll) ?? -1;
    if (i >= 0) { const ist = kreuzeVon(n, s.kreuze, i); return `${b.namen[i]} hat ${ist === 0 ? "noch keine Tür" : ist === 1 ? "1 Tür" : `${ist} Türen`}, ${b.je![i] === 1 ? "erlaubt ist genau 1" : `erlaubt sind genau ${b.je![i]}`}.`; }
    const ist = s.kreuze.filter(Boolean).length;
    return b.zusammen === undefined || ist === b.zusammen ? null : `Es ${ist === 1 ? "ist 1 Kreuz" : `sind ${ist} Kreuze`}. Gesucht sind genau ${b.zusammen}.`;
  },
  brettText: (b) => `Tabelle mit ${b.namen.length} Kindern (Zeilen: ${b.namen.map((n, i) => (b.je ? `${n}, ${b.je[i]} ${b.je[i] === 1 ? "Tür" : "Türen"}` : n)).join("; ")}) und ${b.namen.length} Türen (Spalten), S = Schloss: ${feldText(Array.from({ length: b.namen.length ** 2 }, () => 0), b.namen.length, (_, i) => (hatSchloss(b, i) ? "S" : "."))}.`,
  standText: (b, s) => b.namen.map((n, k) => `${n}: ${s.kreuze.slice(k * b.namen.length, (k + 1) * b.namen.length).flatMap((q, t) => (q ? [t + 1] : [])).join(", ") || "keine"}`).join("; "),
  // ein Kreuz desselben Kindes an eine andere Tür
  nachbarn: (b, l) => l.kreuze.flatMap((q, i) => (q ? l.kreuze.flatMap((r, j) => (r || hatSchloss(b, j) || Math.floor(i / b.namen.length) !== Math.floor(j / b.namen.length) ? [] : [{ ...l, kreuze: l.kreuze.map((x, k) => (k === i ? 0 : k === j ? 1 : x)) }])) : [])),
  teile: (s) => s.kreuze.map((q, i) => `${i}:${q}`),
});
knobelMessung("tueren.kreuze", (v) => von(v)[1].kreuze.filter(Boolean).length);
/** in so vielen Fällen geht das Tor auf */
knobelMessung("tueren.faelle", (v) => { const [b, s] = von(v); return guteFaelle(b.namen.length, s.kreuze); });
/** so oft wie möglich; immer mit weiter: true. Daten: beste */
knobelRegel("tueren.oft", (v, d) => { const [b, s] = von(v), n = guteFaelle(b.namen.length, s.kreuze); return n >= Number(d.beste) ? null : n === 0 ? "Das Tor geht nie auf. Es geht öfter." : `Das Tor geht in ${n} von ${faelleVon(b.namen.length).length} Fällen auf. Es geht noch öfter.`; });
