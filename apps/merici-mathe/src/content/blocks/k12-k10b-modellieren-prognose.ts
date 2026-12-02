// Jahrgang 12/13 · Kapitel 10 (eA): 10.2 Modellieren, 10.3 Prognoseintervalle relative Häufigkeit
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP10.md.

import type { BlockDef } from "../types";
import { parameterBlock, wahrscheinlichkeitModellBlock, sigmaAnteilBlock } from "./util-k12-k10b-mod1";
import { sachkontextBlock, simulationBlock } from "./util-k12-k10b-mod2";
import { wurzeltrichterBlock, simulationPrognoseBlock } from "./util-k12-k10b-pr3";
import { nBestimmenBlock, vertraeglichkeitBlock, deutenBlock } from "./util-k12-k10b-pr2";
import { herleitungBlock, intervallBerechnenBlock, nGesetzBlock } from "./util-k12-k10b-pr1";

export const k12ModellierenPrognoseBlocks: BlockDef[] = [parameterBlock, wahrscheinlichkeitModellBlock, sigmaAnteilBlock, sachkontextBlock, simulationBlock, herleitungBlock, intervallBerechnenBlock, nGesetzBlock, nBestimmenBlock, vertraeglichkeitBlock, deutenBlock, wurzeltrichterBlock, simulationPrognoseBlock];
