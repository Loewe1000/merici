// Klasse 10 · Kapitel 6 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu periodischen Vorgängen.
// Jedes Rätsel liegt in einer eigenen Datei unter knobel-k10-raetsel.

import type { BlockDef } from "../types";
import { riesenrad } from "./knobel-k10-raetsel/riesenrad";
import { hafen } from "./knobel-k10-raetsel/hafen";
import { zeichner } from "./knobel-k10-raetsel/zeichner";
import { perLoesungen } from "./knobel-k10-raetsel/per-loesungen";

export const knobelK10PeriodischBlocks: BlockDef[] = [
  riesenrad,
  hafen,
  perLoesungen,
  zeichner,
];
