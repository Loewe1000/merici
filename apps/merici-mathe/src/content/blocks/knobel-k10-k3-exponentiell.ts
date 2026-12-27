// Klasse 10 · Kapitel 3 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu exponentiellen Zusammenhängen.
// Jedes Rätsel liegt in einer eigenen Datei unter knobel-k10-raetsel.

import type { BlockDef } from "../types";
import { exp72 } from "./knobel-k10-raetsel/exp-72";
import { expSeerosen } from "./knobel-k10-raetsel/exp-seerosen";
import { expUeberholt } from "./knobel-k10-raetsel/jeder-vorn";
import { expPlusminus } from "./knobel-k10-raetsel/rauf-runter";
import { expKurve } from "./knobel-k10-raetsel/windstoss";

export const knobelK10ExponentiellBlocks: BlockDef[] = [
  expSeerosen,
  expUeberholt,
  expPlusminus,
  exp72,
  expKurve,
];
