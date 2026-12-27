// Klasse 7 · Kapitel 3 · Streifzug „Knobeln und Spielen“ (fakultativ): Rätsel zu rationalen Zahlen, je Übung eine Datei in knobel-k7-raetsel.

import type { BlockDef } from "../types";
import { aufzug } from "./knobel-k7-raetsel/aufzug";
import { kleinsteZahl } from "./knobel-k7-raetsel/kleinste-zahl";
import { lichterkette } from "./knobel-k7-raetsel/lichterkette";
import { plusMinusMauer } from "./knobel-k7-raetsel/plus-minus-mauer";
import { vorzeichenKippen } from "./knobel-k7-raetsel/vorzeichen-kippen";

export const f7KnobelnBlocks: BlockDef[] = [
  vorzeichenKippen,
  plusMinusMauer,
  aufzug,
  lichterkette,
  kleinsteZahl,
];
