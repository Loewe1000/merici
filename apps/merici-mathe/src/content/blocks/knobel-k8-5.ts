// Klasse 8 · Kapitel 5 · Lineare Gleichungssysteme: Knobelaufgaben. Jedes Rätsel liegt in einer eigenen Datei unter knobel-k8-raetsel.

import type { BlockDef } from "../types";
import { bons } from "./knobel-k8-raetsel/bons";
import { mobile } from "./knobel-k8-raetsel/mobile";
import { schloss } from "./knobel-k8-raetsel/schloss";
import { staelle } from "./knobel-k8-raetsel/staelle";

export const k8Knobel5Blocks: BlockDef[] = [schloss, staelle, bons, mobile];
