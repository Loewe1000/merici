// Klasse 10 · Kapitel 7 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Zahlbereichen und Grenzprozessen.
// Jedes Rätsel liegt in einer eigenen Datei unter knobel-k10-raetsel.

import type { BlockDef } from "../types";
import { hotel } from "./knobel-k10-raetsel/hotel";
import { kaefer } from "./knobel-k10-raetsel/kaefer";
import { zahlWurzel } from "./knobel-k10-raetsel/zahl-wurzel";
import { zahlNeuner } from "./knobel-k10-raetsel/zahl-neuner";
import { zahlKoch } from "./knobel-k10-raetsel/zahl-koch";

export const knobelK10ZahlbereicheBlocks: BlockDef[] = [
  hotel,
  zahlNeuner,
  kaefer,
  zahlKoch,
  zahlWurzel,
];
