// Hilfen für knobel-k11-2-funktionen.ts: Scheitelform als Eingabetext, TeX und Vorschrift für Graphen.

import { fmt } from "./util-knobel-k11";

/** Faktor a als Eingabetext: 1 → "", −1 → "-", 0,5 → "0,5" */
const aIn = (a: number) => (a === 1 ? "" : a === -1 ? "-" : String(a).replace(".", ","));
const eIn = (e: number) => (e >= 0 ? `+${e}` : `-${-e}`);

/** Scheitelform a(x − d)² + e, so getippt: "2(x-3)^2+1", "-(x+2)^2-4", "0,5(x-1)^2+2" */
export const vertexIn = (a: number, d: number, e: number): string => `${aIn(a)}(x${d > 0 ? "-" : "+"}${Math.abs(d)})^2${eIn(e)}`;

/** Funktionsvorschrift für coord.graphs */
export const parabelFn = (a: number, d: number, e: number): string => `(${a})*(x-(${d}))^2+(${e})`;

/** Scheitelform als TeX; fehlt eine Zahl (undefined), steht der Buchstabe */
export function vertexTex(a?: number, d?: number, e?: number): string {
  const ta = a === undefined ? "a" : a === 1 ? "" : a === -1 ? "-" : Number.isInteger(a) ? String(a) : `${a < 0 ? "-" : ""}\\frac{1}{${Math.round(1 / Math.abs(a))}}`;
  const td = d === undefined ? "x - d" : d > 0 ? `x - ${d}` : `x + ${-d}`;
  const te = e === undefined ? "+ e" : e === 0 ? "" : e > 0 ? `+ ${e}` : `- ${-e}`;
  return `f(x) = ${ta}\\left(${td}\\right)^2${te ? ` ${te}` : ""}`;
}

export { fmt };
