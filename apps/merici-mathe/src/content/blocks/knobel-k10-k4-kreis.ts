// Klasse 10 · Kapitel 4 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Kreisberechnungen.
// Jedes Rätsel liegt in einer eigenen Datei unter knobel-k10-raetsel.

import type { BlockDef } from "../types";
import { polarkreis } from "./knobel-k10-raetsel/polarkreis";
import { kreisPizza } from "./knobel-k10-raetsel/kreis-pizza";
import { kreisSeil } from "./knobel-k10-raetsel/kreis-seil";
import { kreisKarton } from "./knobel-k10-raetsel/kreis-karton";

export const knobelK10KreisBlocks: BlockDef[] = [
  kreisSeil,
  kreisPizza,
  polarkreis,
  kreisKarton,
];
