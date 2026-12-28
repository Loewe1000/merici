// Qualifikationsphase · Kapitel 10 (Normalverteilung, Konfidenzintervalle, eA) · Knobeln und Spielen (fakultativ).
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Vier Rätsel auf dem Knobelbrett, je eine Datei in knobel-k12-raetsel/.

import type { BlockDef } from "../types";
import { kurzVorAbfahrt } from "./knobel-k12-raetsel/kurz-vor-abfahrt";
import { jederIrrtSich } from "./knobel-k12-raetsel/jeder-irrt-sich";
import { zittrigeWaage } from "./knobel-k12-raetsel/zittrige-waage";
import { falscherBus } from "./knobel-k12-raetsel/falscher-bus";

export const knobelK12NormalBlocks: BlockDef[] = [
  kurzVorAbfahrt,
  falscherBus,
  jederIrrtSich,
  zittrigeWaage,
];
