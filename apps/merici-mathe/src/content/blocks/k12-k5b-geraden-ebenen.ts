// Jahrgang 12/13 · Kapitel 5 (gA und eA): 5.3 (Teil: Pfeilbild, Quader, Beweis), 5.4 Geraden, 5.7 Ebenen in Parameterform
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP5.md.

import type { BlockDef } from "../types";
import { geraden1Blocks } from "./util-k12-k5b-geraden1";
import { geraden2Blocks } from "./util-k12-k5b-geraden2";
import { ebene1Blocks } from "./util-k12-k5b-ebene1";
import { ebene2Blocks } from "./util-k12-k5b-ebene2";
import { vekBlocks } from "./util-k12-k5b-vek";

export const k12GeradenEbenenBlocks: BlockDef[] = [...geraden1Blocks, ...geraden2Blocks, ...ebene1Blocks, ...ebene2Blocks, ...vekBlocks];
