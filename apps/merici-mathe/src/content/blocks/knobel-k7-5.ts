// Klasse 7 · Kapitel 5 · Abschnitt „Knobeln und Spielen“ (fakultativ): Rätsel zu geometrischen Konstruktionen, je Übung eine Datei in knobel-k7-raetsel.

import type { BlockDef } from "../types";
import { brunnen } from "./knobel-k7-raetsel/brunnen";
import { fingerspitze } from "./knobel-k7-raetsel/fingerspitze";
import { pfloecke } from "./knobel-k7-raetsel/pfloecke";
import { seifenblase } from "./knobel-k7-raetsel/seifenblase";
import { umDieEcke } from "./knobel-k7-raetsel/um-die-ecke";

export const k7Knobel5Blocks: BlockDef[] = [
  brunnen,
  pfloecke,
  fingerspitze,
  umDieEcke,
  seifenblase,
];
