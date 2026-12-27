// Gespiegelte Fassungen: Aus einem gespeicherten Rätsel werden bis zu vier, ohne dass die Liste länger wird.
import type { Rng } from "../../types";
import { coin } from "../util-knobel5";
import type { P } from "../knobel-k7-raetsel/gitterpunkte";

/** Brett x 0 bis 10, y 0 bis 7 zufällig waagerecht und senkrecht spiegeln */
export function gespiegelt(rng: Rng): (p: readonly number[]) => P {
  const quer = coin(rng), hoch = coin(rng);
  return ([x, y]) => [quer ? 10 - x : x, hoch ? 7 - y : y];
}
