// Jahrgang 12/13 · Kapitel 9 (gA und eA): 9.6 (Diagramme), 9.7 Sigma-Regeln, 9.8 Simulation, Streifzug
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP9.md.

import type { BlockDef } from "../types";
import { histogrammParameterBlock, skizzeBlock, histogrammVergleichenBlock } from "./util-k12-k9c-bars";
import { umgebungBlock, regelnBlock, intervallBlock } from "./util-k12-k9c-sig1";
import { prognoseDeutenBlock, vertraeglichkeitBlock, mehrereStichprobenBlock } from "./util-k12-k9c-sig2";
import { hypergeometrischBlock, hyperBinomialBlock, poissonBlock } from "./util-k12-k9c-weit";
import { ablaufBlock, zufallswerteBlock, intervallSimBlock, vertraeglichkeitSimBlock, nichtBinomialBlock } from "./util-k12-k9c-sim";

export const k12SigmaSimulationBlocks: BlockDef[] = [
  histogrammParameterBlock, umgebungBlock,
  regelnBlock, intervallBlock, prognoseDeutenBlock, skizzeBlock, vertraeglichkeitBlock, mehrereStichprobenBlock,
  histogrammVergleichenBlock, ablaufBlock, zufallswerteBlock, intervallSimBlock, vertraeglichkeitSimBlock, nichtBinomialBlock,
  hypergeometrischBlock, hyperBinomialBlock, poissonBlock,
];
