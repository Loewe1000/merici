// Klasse 7 · Kapitel 4 · Abschnitt „Knobeln und Spielen“ (fakultativ): Rätsel zu kongruenten Figuren, je Übung eine Datei in knobel-k7-raetsel.

import type { BlockDef } from "../types";
import { schatzkarteZerteilen } from "./knobel-k7-raetsel/schatzkarte-zerteilen";
import { stange } from "./knobel-k7-raetsel/stange";
import { wackelgestell } from "./knobel-k7-raetsel/wackelgestell";
import { zweimal } from "./knobel-k7-raetsel/zweimal";

export const k7Knobel4Blocks: BlockDef[] = [
  wackelgestell,
  stange,
  schatzkarteZerteilen,
  zweimal,
];
