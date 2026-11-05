// Jahrgang 12/13 · Kapitel 6 (eA): 6.4/6.5 Lage Gerade–Ebene, Lage von Ebenen
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP6.md.

import type { BlockDef } from "../types";
import { ge1Blocks } from "./util-k12-k6c-ge1";
import { ge2Blocks } from "./util-k12-k6c-ge2";
import { ee1Blocks } from "./util-k12-k6c-ee1";
import { ee2Blocks } from "./util-k12-k6c-ee2";
import { ee3Blocks } from "./util-k12-k6c-ee3";

export const k12GeradeEbenenBlocks: BlockDef[] = [...ge1Blocks, ...ge2Blocks, ...ee1Blocks, ...ee2Blocks, ...ee3Blocks];
