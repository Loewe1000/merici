// Klasse 10 · Kapitel 2 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Potenzen.
// Jedes Rätsel liegt in einer eigenen Datei unter knobel-k10-raetsel.

import type { BlockDef } from "../types";
import { potEndziffer } from "./knobel-k10-raetsel/pot-endziffer";
import { potFalten } from "./knobel-k10-raetsel/pot-falten";
import { potTurm } from "./knobel-k10-raetsel/hochstapler";
import { potFermi } from "./knobel-k10-raetsel/sonne-aepfel";

export const knobelK10PotenzenBlocks: BlockDef[] = [
  potEndziffer,
  potFalten,
  potTurm,
  potFermi,
];
