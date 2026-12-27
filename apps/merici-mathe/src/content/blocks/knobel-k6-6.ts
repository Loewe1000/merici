// Klasse 6 · Kapitel 6 · Abschnitt „Knobeln und Spielen“ (fakultativ): Rätsel zu Winkeln und Vierecken, je Übung eine Datei in knobel-k6-raetsel.

import type { BlockDef } from "../types";
import { achtWinkel } from "./knobel-k6-raetsel/acht-winkel";
import { kranz } from "./knobel-k6-raetsel/kranz";
import { vieleckWinkelsumme } from "./knobel-k6-raetsel/vieleck-winkelsumme";
import { viereckVerwandeln } from "./knobel-k6-raetsel/viereck-steckbrief";
import { zweiMoeglichkeiten } from "./knobel-k6-raetsel/zwei-moeglichkeiten";

export const k6Knobel6Blocks: BlockDef[] = [
  zweiMoeglichkeiten,
  vieleckWinkelsumme,
  achtWinkel,
  viereckVerwandeln,
  kranz,
];
