// Jahrgang 12/13 · Kapitel 7 (eA): 7.1 Abstand Punkt–Ebene, Streifzug Kugelgeometrie
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP7.md.

import type { BlockDef } from "../types";
import { pe1Blocks } from "./util-k12-k7a-1";
import { pe2Blocks } from "./util-k12-k7a-2";
import { pe3Blocks } from "./util-k12-k7a-3";
import { pe4Blocks } from "./util-k12-k7a-4";
import { pe5Blocks } from "./util-k12-k7a-5";
import { kg1Blocks } from "./util-k12-k7a-6";
import { kg2Blocks } from "./util-k12-k7a-7";

export const k12AbstandEbeneBlocks: BlockDef[] = [...pe1Blocks, ...pe2Blocks, ...pe3Blocks, ...pe4Blocks, ...pe5Blocks, ...kg1Blocks, ...kg2Blocks];
