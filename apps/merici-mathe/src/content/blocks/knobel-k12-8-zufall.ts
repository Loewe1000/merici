// Qualifikationsphase · Kapitel 8 (Zufallsexperimente und Zufallsgrößen) · Knobeln und Spielen (fakultativ).
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Fünf Rätsel auf dem Knobelbrett, je eine Datei in knobel-k12-raetsel/.

import type { BlockDef } from "../types";
import { zweiRinge } from "./knobel-k12-raetsel/zwei-ringe";
import { sichereSache } from "./knobel-k12-raetsel/sichere-sache";
import { imRichtigenMoment } from "./knobel-k12-raetsel/im-richtigen-moment";
import { umJedenEuro } from "./knobel-k12-raetsel/um-jeden-euro";
import { dreiHuete } from "./knobel-k12-raetsel/drei-huete";

export const knobelK12ZufallBlocks: BlockDef[] = [
  sichereSache,
  umJedenEuro,
  dreiHuete,
  zweiRinge,
  imRichtigenMoment,
];
