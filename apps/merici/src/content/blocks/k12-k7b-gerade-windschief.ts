// Jahrgang 12/13 · Kapitel 7 (eA): 7.2 Abstand Punkt–Gerade, 7.3 windschiefe Geraden
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP7.md.

import type { BlockDef } from "../types";
import { pg1Blocks } from "./util-k12-k7b-1";
import { pg2Blocks } from "./util-k12-k7b-2";
import { wg1Blocks } from "./util-k12-k7b-3";
import { wg2Blocks } from "./util-k12-k7b-4";

export const k12AbstandGeradeBlocks: BlockDef[] = [...pg1Blocks, ...pg2Blocks, ...wg1Blocks, ...wg2Blocks];
