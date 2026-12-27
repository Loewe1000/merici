// Klasse 6 · Kapitel 5 · Abschnitt „Knobeln und Spielen“ (fakultativ): Rätsel zur Symmetrie, je Übung eine Datei in knobel-k6-raetsel.

import type { BlockDef } from "../types";
import { schnippSchnapp } from "./knobel-k6-raetsel/schnipp-schnapp";
import { spiegeluhr } from "./knobel-k6-raetsel/spiegeluhr";
import { symmetrieWoerter } from "./knobel-k6-raetsel/symmetrie-woerter";
import { umgelegt } from "./knobel-k6-raetsel/umgelegt";

export const k6Knobel5Blocks: BlockDef[] = [
  symmetrieWoerter,
  spiegeluhr,
  schnippSchnapp,
  umgelegt,
];
