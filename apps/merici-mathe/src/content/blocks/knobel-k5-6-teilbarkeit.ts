// Klasse 5 · Kapitel 6 · „Knobeln und Spielen“ (fakultativ): Rätsel zur Teilbarkeit, je Übung eine Datei in knobel-k5-raetsel.

import type { BlockDef } from "../types";
import { abreisszahl } from "./knobel-k5-raetsel/abreisszahl";
import { lampen } from "./knobel-k5-raetsel/lampen";
import { startzahlen } from "./knobel-k5-raetsel/startzahlen";
import { werBinIch } from "./knobel-k5-raetsel/wer-bin-ich";

export const knobelK5Kap6Blocks: BlockDef[] = [abreisszahl, werBinIch, lampen, startzahlen];
