// Qualifikationsphase · Kapitel 3 · Knobeln und Spielen (fakultativ): Knobelaufgaben zur Integralrechnung.
// Alle sind Rätsel mit Knobelbrett, je eine Datei in knobel-k12-raetsel.

import type { BlockDef } from "../types";
import { dasGroessteStueck } from "./knobel-k12-raetsel/das-groesste-stueck";
import { dasWehr } from "./knobel-k12-raetsel/das-wehr";
import { dreiTasten } from "./knobel-k12-raetsel/drei-tasten";
import { fahrtenschreiber } from "./knobel-k12-raetsel/fahrtenschreiber";
import { qintKegel } from "./knobel-k12-raetsel/qint-kegel";

export const knobelK12IntegralBlocks: BlockDef[] = [
  fahrtenschreiber,
  dasGroessteStueck,
  dreiTasten,
  dasWehr,
  qintKegel,
];
