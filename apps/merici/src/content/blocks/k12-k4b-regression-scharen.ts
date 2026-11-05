// Jahrgang 12/13 · Kapitel 4 (alle eA): 4.3 Regression, 4.4 Funktionenscharen
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP4.md.

import type { BlockDef } from "../types";
import { reg1Blocks } from "./util-k12-k4b-reg1";
import { reg2Blocks } from "./util-k12-k4b-reg2";
import { reg3Blocks } from "./util-k12-k4b-reg3";
import { schar1Blocks } from "./util-k12-k4b-schar1";
import { schar3Blocks } from "./util-k12-k4b-schar3";
import { schar4Blocks } from "./util-k12-k4b-schar4";
import { schar5Blocks } from "./util-k12-k4b-schar5";
import { schar2Blocks } from "./util-k12-k4b-schar2";

import { tidy } from "./util-k12-k4b-fix";

export const k12RegressionScharenBlocks: BlockDef[] = [...reg1Blocks, ...reg2Blocks, ...reg3Blocks, ...schar1Blocks, ...schar2Blocks, ...schar3Blocks, ...schar4Blocks, ...schar5Blocks].map(tidy);
