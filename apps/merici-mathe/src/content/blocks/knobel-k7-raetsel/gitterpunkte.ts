// Kurzform für Rätsel auf dem Gitter: je Punkt zwei Zeichen, x und y, ab 10 mit Buchstaben (a = 10). „34a0“ sind (3|4) und (10|0).
import { fmt } from "../util-knobel5";

export type P = [x: number, y: number];
export const ziffern = (s: string): number[] => [...s].map((z) => parseInt(z, 36));
export const punkte = (s: string): P[] => Array.from({ length: s.length / 2 }, (_, i) => ziffern(s.slice(2 * i, 2 * i + 2)) as P);
/** „(5|3)“ */
export const ort = ([x, y]: readonly [number, number]): string => `(${fmt(x)}|${fmt(y)})`;
/** Mitte der Strecke */
export const mitte = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
/** alle Punkte des Bretts x 0 bis 10, y 0 bis 7 */
export const GITTER: P[] = Array.from({ length: 88 }, (_, i) => [i % 11, Math.floor(i / 11)]);
export const BRETT = { art: "setzen", xMax: 10, yMax: 7 } as const;
