// Klasse 8 · Kapitel 1 · Gleichungen (Wiederholung): Knobelaufgaben. Jedes Rätsel liegt in einer eigenen Datei unter knobel-k8-raetsel.

import type { BlockDef } from "../types";
import { kamele } from "./knobel-k8-raetsel/kamele";
import { parameter } from "./knobel-k8-raetsel/parameter";
import { rundbahn } from "./knobel-k8-raetsel/rundbahn";
import { saft } from "./knobel-k8-raetsel/saft";

export const k8Knobel1Blocks: BlockDef[] = [kamele, parameter, saft, rundbahn];
