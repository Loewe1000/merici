// Klasse 8 · Kapitel 2 · Flächen und Volumen: Rätsel mit Knobelbrett (knobel-k8-raetsel).
import type { BlockDef } from "../types";
import { kraehe } from "./knobel-k8-raetsel/kraehe";
import { naegelFangen } from "./knobel-k8-raetsel/naegel-fangen";
import { rutschendesDreieck } from "./knobel-k8-raetsel/rutschendes-dreieck";

export const k8Knobel2Blocks: BlockDef[] = [
  rutschendesDreieck,
  kraehe,
  naegelFangen,
];
