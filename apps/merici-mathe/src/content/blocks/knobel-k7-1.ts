// Klasse 7 · Kapitel 1 · Abschnitt „Knobeln und Spielen“ (fakultativ): Rätsel zu Zuordnungen, je Übung eine Datei in knobel-k7-raetsel.

import type { BlockDef } from "../types";
import { getriebe } from "./knobel-k7-raetsel/getriebe";
import { raupen } from "./knobel-k7-raetsel/raupen";
import { taxi } from "./knobel-k7-raetsel/taxi";
import { teppich } from "./knobel-k7-raetsel/teppich";

export const k7Knobel1Blocks: BlockDef[] = [
  raupen,
  teppich,
  taxi,
  getriebe,
];
