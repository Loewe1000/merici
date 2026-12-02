// Jahrgang 12/13 · Kapitel 5 (gA und eA): 5.8 Skalarprodukt, 5.9 Winkel, Streifzug
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP5.md.

import type { BlockDef } from "../types";
import { skalar1Blocks } from "./util-k12-k5d-skalar1";
import { skalar2Blocks } from "./util-k12-k5d-skalar2";
import { winkel1Blocks } from "./util-k12-k5d-winkel1";
import { winkel2Blocks } from "./util-k12-k5d-winkel2";
import { kraefteBlocks } from "./util-k12-k5d-kraefte";

export const k12SkalarWinkelBlocks: BlockDef[] = [...skalar1Blocks, ...skalar2Blocks, ...winkel1Blocks, ...winkel2Blocks, ...kraefteBlocks];
