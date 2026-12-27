// Qualifikationsphase · Kapitel 1 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu linearen Gleichungssystemen.
// Alle vier sind Rätsel mit Knobelbrett, je eine Datei in knobel-k12-raetsel.

import type { BlockDef } from "../types";
import { qlgsDritte } from "./knobel-k12-raetsel/qlgs-dritte";
import { zweiGlocken } from "./knobel-k12-raetsel/zwei-glocken";
import { halbUndHalb } from "./knobel-k12-raetsel/halb-und-halb";
import { amScannerVorbei } from "./knobel-k12-raetsel/am-scanner-vorbei";

export const knobelK12LgsBlocks: BlockDef[] = [
  halbUndHalb,
  zweiGlocken,
  amScannerVorbei,
  qlgsDritte,
];
