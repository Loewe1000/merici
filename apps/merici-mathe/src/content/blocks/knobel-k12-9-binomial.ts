// Qualifikationsphase · Kapitel 9 (Binomialverteilung) · Knobeln und Spielen (fakultativ).
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Fünf Rätsel auf dem Knobelbrett, je eine Datei in knobel-k12-raetsel/.

import type { BlockDef } from "../types";
import { nurJaOderNein } from "./knobel-k12-raetsel/nur-ja-oder-nein";
import { gegenDenWind } from "./knobel-k12-raetsel/gegen-den-wind";
import { sichererSchein } from "./knobel-k12-raetsel/sicherer-schein";
import { verbeulteMuenze } from "./knobel-k12-raetsel/verbeulte-muenze";
import { brieftauben } from "./knobel-k12-raetsel/brieftauben";

export const knobelK12BinomialBlocks: BlockDef[] = [
  sichererSchein,
  brieftauben,
  nurJaOderNein,
  verbeulteMuenze,
  gegenDenWind,
];
