// Klasse 7 · Kapitel 6 · Abschnitt „Knobeln und Spielen“ (fakultativ): Rätsel zu Zufall und Wahrscheinlichkeit, je Übung eine Datei in knobel-k7-raetsel.

import type { BlockDef } from "../types";
import { alleOderKeiner } from "./knobel-k7-raetsel/alle-oder-keiner";
import { beutel } from "./knobel-k7-raetsel/beutel";
import { mitEinemDreh } from "./knobel-k7-raetsel/mit-einem-dreh";
import { zweiRaeder } from "./knobel-k7-raetsel/zwei-raeder";

export const k7Knobel6Blocks: BlockDef[] = [
  zweiRaeder,
  beutel,
  mitEinemDreh,
  alleOderKeiner,
];
