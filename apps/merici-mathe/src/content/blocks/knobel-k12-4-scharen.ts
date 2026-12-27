// Qualifikationsphase · Kapitel 4 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Kurvenscharen und Regression.
// Alle sind Rätsel mit Knobelbrett, je eine Datei in knobel-k12-raetsel.

import type { BlockDef } from "../types";
import { bitteAnschnallen } from "./knobel-k12-raetsel/bitte-anschnallen";
import { dasRoheEi } from "./knobel-k12-raetsel/das-rohe-ei";
import { lichtspur } from "./knobel-k12-raetsel/lichtspur";
import { verbogen } from "./knobel-k12-raetsel/verbogen";

export const knobelK12ScharenBlocks: BlockDef[] = [
  bitteAnschnallen,
  dasRoheEi,
  verbogen,
  lichtspur,
];
