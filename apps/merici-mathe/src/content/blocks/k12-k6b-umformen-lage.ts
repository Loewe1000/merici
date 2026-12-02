// Jahrgang 12/13 · Kapitel 6 (eA): 6.2 Umformen (Rest), 6.3 Schrägbild, 6.4 Lage Gerade–Ebene (erste Hälfte)
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP6.md.

import type { BlockDef } from "../types";
import { umf1Blocks } from "./util-k12-k6b-umf1";
import { umf2Blocks } from "./util-k12-k6b-umf2";
import { bildBlocks } from "./util-k12-k6b-bild";
import { lageBlocks } from "./util-k12-k6b-lage";

export const k12UmformenLageBlocks: BlockDef[] = [...umf1Blocks, ...umf2Blocks, ...bildBlocks, ...lageBlocks];
