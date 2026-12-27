// Klasse 11 · Kapitel 1 · Knobeln und Spielen (fakultativ): Knobelaufgaben zur beschreibenden Statistik.
// Jedes Rätsel liegt in einer eigenen Datei unter knobel-k11-raetsel.

import type { BlockDef } from "../types";
import { muenzdieb } from "./knobel-k11-raetsel/muenzdieb";
import { lohnrunde } from "./knobel-k11-raetsel/lohnrunde";
import { ansichtssache } from "./knobel-k11-raetsel/ansichtssache";

export const knobelK11StatistikBlocks: BlockDef[] = [
  muenzdieb,
  lohnrunde,
  ansichtssache,
];
