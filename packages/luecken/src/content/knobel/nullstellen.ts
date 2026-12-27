// Gemeinsames für Bretter, auf denen man Nullstellen auf die x-Achse setzt (Durch die Ringe, Schief gewachsen): f(x) ist das Produkt aller Klammern (x − Nullstelle).
import { zahl } from "./profil";

/** die x-Achse reicht von −RAND bis RAND */
export const RAND = 8;
export const produkt = (nullstellen: readonly number[], x: number): number => nullstellen.reduce((p, a) => p * (x - a), 1);
/** „(x + 6)“, „x“ */
export const klammer = (a: number): string => (a === 0 ? "x" : `(x ${a < 0 ? "+" : "−"} ${Math.abs(a)})`);
export const istStellen = (w: unknown, hoechstens: number): boolean => Array.isArray(w) && w.length <= hoechstens && w.every((n) => Number.isInteger(n) && Math.abs(n as number) <= RAND);
/** eine Stelle nach links oder rechts */
export const stellenDaneben = (l: readonly number[]): number[][] => l.flatMap((a, i) => [a - 1, a + 1].filter((x) => Math.abs(x) <= RAND).map((x) => l.map((y, j) => (j === i ? x : y))));
export const vielfach = (l: readonly number[], a: number): number => l.filter((x) => x === a).length;
/** große Zahlen in Dreiergruppen: „−46 080“ */
export const gross = (n: number): string => zahl(n).replace(/\d{5,}/, (z) => z.replace(/\B(?=(\d{3})+$)/g, "\u202f"));
/** halbe Zahl als Kommazahl, andere Teiler als Bruch */
export const mitteText = (zaehler: number, nenner: number): string => (zaehler % nenner === 0 ? zahl(zaehler / nenner) : nenner === 2 ? zahl(zaehler / 2) : `${zahl(zaehler)}/${nenner}`);
