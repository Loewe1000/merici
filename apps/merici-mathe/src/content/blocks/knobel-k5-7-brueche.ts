// Klasse 5 · Kapitel 7 · „Knobeln und Spielen“ (fakultativ): Rätsel zu Brüchen und Dezimalzahlen, je Übung eine Datei in knobel-k5-raetsel.

import type { BlockDef } from "../types";
import { bruchAutomat } from "./knobel-k5-raetsel/bruch-automat";
import { flagge } from "./knobel-k5-raetsel/flagge";
import { frosch } from "./knobel-k5-raetsel/frosch";
import { gleichViel } from "./knobel-k5-raetsel/gleich-viel";
import { pflaumendiebe } from "./knobel-k5-raetsel/pflaumendiebe";

export const knobelK5Kap7Blocks: BlockDef[] = [frosch, gleichViel, pflaumendiebe, flagge, bruchAutomat];
