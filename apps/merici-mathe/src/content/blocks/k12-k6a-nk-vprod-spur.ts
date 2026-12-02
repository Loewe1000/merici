// Jahrgang 12/13 · Kapitel 6 (eA): 6.1 Normalen-/Koordinatengleichung, Vektorprodukt, Spurpunkte
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP6.md.

import type { BlockDef } from "../types";
import { nkBlocks } from "./util-k12-k6a-nk";
import { nk2Blocks } from "./util-k12-k6a-nk2";
import { vprodBlocks } from "./util-k12-k6a-vprod";
import { spurBlocks } from "./util-k12-k6a-spur";

export const k12NkVprodSpurBlocks: BlockDef[] = [...nkBlocks, ...nk2Blocks, ...vprodBlocks, ...spurBlocks];
