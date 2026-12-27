// Brettart „faltstreifen“: ein Papierstreifen mit Zahlen von −12 bis 12, darauf Käfer. Ein Knick bei k klappt den linken Teil nach rechts, die Knickstelle
// wird zur neuen 0: aus x wird |x − k|. Dazu manchmal eine Spinne, auf der nie ein Käfer landen darf, oder ein Blatt, auf dem alle sitzen sollen.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";

export interface FaltstreifenBrett { art: "faltstreifen"; kaefer: number[]; /** so viele Knicke */ knicke: number; spinne?: number; blatt?: number }
export interface FaltstreifenStand { art: "faltstreifen"; knicke: number[] }
declare module "./typen" {
  interface BrettArten { faltstreifen: FaltstreifenBrett }
  interface StandArten { faltstreifen: FaltstreifenStand }
}
export const RAND = 12;
/** erlaubte Stellen für Knick nr */
export const bereich = (nr: number): [number, number] => (nr ? [0, 2 * RAND] : [-RAND, RAND]);
/** Stelle nach den ersten nr Knicken */
export const nach = (x: number, knicke: readonly number[], nr = knicke.length): number => knicke.slice(0, nr).reduce((s, k) => Math.abs(s - k), x);
/** besetzte Stellen nach den ersten nr Knicken, der Größe nach */
export const stellenNach = (b: FaltstreifenBrett, knicke: readonly number[], nr = knicke.length): number[] => [...new Set(b.kaefer.map((x) => nach(x, knicke, nr)))].sort((x, y) => x - y);
/** nach welchem Knick (ab 1) sitzt zuerst ein Käfer auf der Spinne? 0 = nie */
export const spinneTrifft = (b: FaltstreifenBrett, knicke: readonly number[]): number => (b.spinne === undefined ? 0 : knicke.findIndex((_, i) => stellenNach(b, knicke, i + 1).includes(nach(b.spinne!, knicke, i + 1))) + 1);
export const mitMinus = (x: number): string => (x < 0 ? `−${-x}` : String(x));
export const aufzaehlen = (z: readonly number[]): string => (z.length < 2 ? z.map(mitMinus).join("") : `${z.slice(0, -1).map(mitMinus).join(", ")} und ${mitMinus(z[z.length - 1])}`);

knobelArt("faltstreifen", {
  leer: () => ({ art: "faltstreifen", knicke: [] }),
  istStand: (w) => Array.isArray(w.knicke) && w.knicke.length <= 9 && w.knicke.every((k) => Number.isInteger(k)),
  passt: (b, s) => s.knicke.length <= b.knicke && s.knicke.every((k, i) => { const [von, bis] = bereich(i); return k >= von && k <= bis; }),
  fehlt: (b, s) => { const n = b.knicke - s.knicke.length; return n < 1 ? null : n === b.knicke ? "Knicke zuerst den Streifen." : n === 1 ? "Es fehlt noch 1 Knick." : `Es fehlen noch ${n} Knicke.`; },
  brettText: (b) => `Papierstreifen von −${RAND} bis ${RAND}, Käfer auf ${aufzaehlen(b.kaefer)}${b.spinne === undefined ? "" : `, Spinne auf ${mitMinus(b.spinne)}`}${b.blatt === undefined ? "" : `, Blatt auf ${b.blatt}`}. ${b.knicke} Knicke, jeder klappt den linken Teil nach rechts um und wird zur neuen 0.`,
  standText: (b, s) => (s.knicke.length ? `Knicke bei ${s.knicke.map(mitMinus).join(", ")}; Käfer auf ${aufzaehlen(stellenNach(b, s.knicke))}` : "noch kein Knick"),
  nachbarn: (b, l) => l.knicke.flatMap((_, i) => [-2, -1, 1, 2].map((d) => ({ ...l, knicke: l.knicke.map((x, j) => (j === i ? x + d : x)) }))).filter((s) => s.knicke.every((k, i) => k >= bereich(i)[0] && k <= bereich(i)[1]) && b.knicke === s.knicke.length),
  maengel: (b) => (b.kaefer.every((x) => Math.abs(x) <= RAND) && new Set(b.kaefer).size === b.kaefer.length && !(b.spinne !== undefined && b.kaefer.includes(b.spinne)) ? [] : ["Faltstreifen: Käfer verschieden, auf dem Streifen und nicht auf der Spinne"]),
});

const daten = (v: Versuch) => ({ b: v.brett as FaltstreifenBrett, k: (v.stand as FaltstreifenStand).knicke });
/** Nach keinem Knick sitzt ein Käfer auf der Spinne; stellen = [[Knick ab 0]] */
knobelRegel("falten.spinne", (v) => { const { b, k } = daten(v), nr = spinneTrifft(b, k); return nr ? { text: `Nach Knick ${nr} sitzt ein Käfer auf der Spinne.`, stellen: [[nr - 1]] } : null; });
/** Am Ende ist nur eine Stelle besetzt */
knobelRegel("falten.fleck", (v) => { const { b, k } = daten(v), s = stellenNach(b, k); return s.length === 1 ? null : `Die Käfer sitzen auf ${aufzaehlen(s)}. Alle sollen auf derselben Stelle sitzen.`; });
/** … und zwar auf dem Blatt */
knobelRegel("falten.blatt", (v) => { const { b, k } = daten(v), [s] = stellenNach(b, k); return s === b.blatt ? null : `Alle Käfer sitzen auf ${s}, das Blatt liegt auf ${b.blatt}.`; });
/** nr-te besetzte Stelle (ab 0) vor dem letzten Knick */
knobelMessung("falten.vorher", (v, d) => { const { b, k } = daten(v); return stellenNach(b, k, k.length - 1)[Number(d.nr)] ?? 0; });
