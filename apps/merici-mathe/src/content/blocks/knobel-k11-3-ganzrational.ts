// Klasse 11 · Kapitel 3 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu ganzrationalen Funktionen.
// Jedes Rätsel liegt in einer eigenen Datei unter knobel-k11-raetsel.

import type { BlockDef } from "../types";
import { gebuegelt } from "./knobel-k11-raetsel/gebuegelt";
import { faeden } from "./knobel-k11-raetsel/faeden";
import { eineFrage } from "./knobel-k11-raetsel/eine-frage";
import { durchDieRinge } from "./knobel-k11-raetsel/durch-die-ringe";

export const knobelK11GanzrationalBlocks: BlockDef[] = [
  durchDieRinge,
  gebuegelt,
  faeden,
  eineFrage,
];
