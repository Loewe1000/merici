// Klasse 5 · Kapitel 3 · „Knobeln und Spielen“ (fakultativ): Rätsel zu Grundbegriffen der Geometrie, je Übung eine Datei in knobel-k5-raetsel.

import type { BlockDef } from "../types";
import { versteckteRechtecke } from "./knobel-k5-raetsel/rechtecke";
import { vieleVierecke } from "./knobel-k5-raetsel/viereck-steckbrief";
import { keinQuadrat } from "./knobel-k5-raetsel/vierter-punkt";
import { achtEcken } from "./knobel-k5-raetsel/wuerfelnetze";

export const knobelK5Kap3Blocks: BlockDef[] = [versteckteRechtecke, achtEcken, keinQuadrat, vieleVierecke];
