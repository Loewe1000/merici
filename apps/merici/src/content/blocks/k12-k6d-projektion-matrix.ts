// Jahrgang 12/13 · Kapitel 6 (eA): 6.5/6.6 Aussagen, Projektion, Streifzug Matrizen
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP6.md.

import type { BlockDef } from "../types";
import { ausBlocks } from "./util-k12-k6d-aus";
import { fehlBlocks } from "./util-k12-k6d-fehl";
import { proj1Blocks } from "./util-k12-k6d-proj1";
import { proj2Blocks } from "./util-k12-k6d-proj2";
import { mat3Blocks } from "./util-k12-k6d-mat3";

export const k12ProjektionMatrixBlocks: BlockDef[] = [...ausBlocks, ...fehlBlocks, ...proj1Blocks, ...proj2Blocks, ...mat3Blocks];
