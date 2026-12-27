// Klasse 11 · Kapitel 2 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Funktionen.
// Jedes Rätsel liegt in einer eigenen Datei unter knobel-k11-raetsel.

import type { BlockDef } from "../types";
import { beruehren } from "./knobel-k11-raetsel/beruehren";
import { scheitelLenken } from "./knobel-k11-raetsel/scheitel";
import { schiefGewachsen } from "./knobel-k11-raetsel/schief-gewachsen";
import { laserstrahl } from "./knobel-k11-raetsel/laserstrahl";

export const knobelK11FunktionenBlocks: BlockDef[] = [
  scheitelLenken,
  beruehren,
  schiefGewachsen,
  laserstrahl,
];
