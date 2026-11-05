// Jahrgang 12/13 · Kapitel 5 (gA und eA): 5.1 Punkte im Raum, 5.2 Vektoren, 5.3 (Teil)
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP5.md.

import type { BlockDef } from "../types";
import { raumBlocks1 } from "./util-k12-k5a-raum";
import { raumBlocks2 } from "./util-k12-k5a-raum2";
import { vek1Blocks } from "./util-k12-k5a-vek1";
import { vek2Blocks } from "./util-k12-k5a-vek2";
import { vek3Blocks } from "./util-k12-k5a-vek3";
import { pfeileBlocks } from "./util-k12-k5a-pfeile";

export const k12RaumVektorenBlocks: BlockDef[] = [...raumBlocks1, ...raumBlocks2, ...vek1Blocks, ...vek2Blocks, ...vek3Blocks, ...pfeileBlocks];
