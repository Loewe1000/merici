// Klasse 11 · Kapitel 4 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Ableitung und Differenzialrechnung.
// Jedes Rätsel liegt in einer eigenen Datei unter knobel-k11-raetsel.

import type { BlockDef } from "../types";
import { betrag } from "./knobel-k11-raetsel/betrag";
import { rakete } from "./knobel-k11-raetsel/rakete";
import { achterbahn } from "./knobel-k11-raetsel/achterbahn";

export const knobelK11AbleitungBlocks: BlockDef[] = [
  achterbahn,
  rakete,
  betrag,
];
