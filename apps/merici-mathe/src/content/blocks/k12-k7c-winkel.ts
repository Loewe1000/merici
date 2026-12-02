// Jahrgang 12/13 · Kapitel 7 (eA): 7.3 (Körper, Parameter), 7.4 Schnittwinkel
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP7.md.

import type { BlockDef } from "../types";
import { sw1Blocks } from "./util-k12-k7c-1";
import { sw2Blocks } from "./util-k12-k7c-2";
import { sw3Blocks } from "./util-k12-k7c-3";
import { sw4Blocks } from "./util-k12-k7c-4";
import { sw5Blocks } from "./util-k12-k7c-5";
import { sw6Blocks } from "./util-k12-k7c-6";

export const k12SchnittwinkelBlocks: BlockDef[] = [...sw1Blocks, ...sw2Blocks, ...sw3Blocks, ...sw4Blocks, ...sw5Blocks, ...sw6Blocks];
