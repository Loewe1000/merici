// Gespiegelte Fassungen für Rätsel auf dem Gitter: Aus einem gespeicherten Eintrag werden bis zu vier, ohne dass die Liste länger wird.
import type { Rng } from "../../types";
import type { P } from "../knobel-k7-raetsel/gitterpunkte";
import { coin } from "../util-knobel5";

export const eintraege = (liste: string): string[] => liste.split(/\s+/);
/** Gitter x 0 bis xMax, y 0 bis yMax zufällig spiegeln; hoch = false: nur waagerecht */
export function spiegelung(rng: Rng, xMax: number, yMax: number, hoch = true): (p: readonly number[]) => P {
  const quer = coin(rng), um = hoch && coin(rng);
  return ([x, y]) => [quer ? xMax - x : x, um ? yMax - y : y];
}
