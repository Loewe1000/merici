// Stufen für phasen.typ: Zeit t in Achteln der Periodendauer (k = 0 bis 8), Bruch t/T gekürzt
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";

const ggt = (a: number, b: number): number => (b === 0 ? a : ggt(b, a % b));

export const stufen: Stufe[] = Array.from({ length: 9 }, (_, k) => {
  const g = k === 0 ? 1 : ggt(k, 8);
  return { schluessel: String(k), inputs: { k, num: k / g, den: 8 / g } };
});
