// Jahrgang 12/13 · Kapitel 5 (gA und eA): 5.5/5.6 Lage von Geraden, Kollinearität
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP5.md.

import type { BlockDef } from "../types";
import { kolBlocks } from "./util-k12-k5c-kol";
import { lgsBlocks } from "./util-k12-k5c-lgs";
import { untBlocks } from "./util-k12-k5c-unt";
import { koBlocks } from "./util-k12-k5c-ko";
import { sachBlocks } from "./util-k12-k5c-sach";
import { raumBlocks } from "./util-k12-k5c-raum";

export const k12LageBlocks: BlockDef[] = [...kolBlocks, ...lgsBlocks, ...untBlocks, ...koBlocks, ...sachBlocks, ...raumBlocks];
