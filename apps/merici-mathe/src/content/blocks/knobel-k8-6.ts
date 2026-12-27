// Klasse 8 · Kapitel 6 · Mehrstufige Zufallsexperimente: Rätsel mit Knobelbrett (knobel-k8-raetsel).
import type { BlockDef } from "../types";
import { abwasch } from "./knobel-k8-raetsel/abwasch";
import { kugelbrett } from "./knobel-k8-raetsel/kugelbrett";
import { sturm } from "./knobel-k8-raetsel/sturm";
import { wortgitter } from "./knobel-k8-raetsel/wortgitter";

export const k8Knobel6Blocks: BlockDef[] = [
  wortgitter,
  sturm,
  abwasch,
  kugelbrett,
];
