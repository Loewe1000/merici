// Klasse 11 · Kapitel 5 · Knobeln und Spielen (fakultativ): Knobelaufgaben zum Untersuchen von Funktionen.
// Jedes Rätsel liegt in einer eigenen Datei unter knobel-k11-raetsel.

import type { BlockDef } from "../types";
import { wendestelle } from "./knobel-k11-raetsel/wendestelle";
import { aufGleicherHoehe } from "./knobel-k11-raetsel/auf-gleicher-hoehe";
import { kippbrett } from "./knobel-k11-raetsel/kippbrett";
import { werHatRecht } from "./knobel-k11-raetsel/wer-hat-recht";

export const knobelK11UntersuchenBlocks: BlockDef[] = [
  aufGleicherHoehe,
  kippbrett,
  werHatRecht,
  wendestelle,
];
