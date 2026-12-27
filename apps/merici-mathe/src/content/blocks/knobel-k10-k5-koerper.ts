// Klasse 10 · Kapitel 5 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Körperberechnungen.
// Jedes Rätsel liegt in einer eigenen Datei unter knobel-k10-raetsel.

import type { BlockDef } from "../types";
import { enten } from "./knobel-k10-raetsel/enten";
import { sanduhren } from "./knobel-k10-raetsel/sanduhren";
import { flasche } from "./knobel-k10-raetsel/flasche";
import { koerperPyramiden } from "./knobel-k10-raetsel/koerper-pyramiden";

export const knobelK10KoerperBlocks: BlockDef[] = [
  enten,
  sanduhren,
  flasche,
  koerperPyramiden,
];
