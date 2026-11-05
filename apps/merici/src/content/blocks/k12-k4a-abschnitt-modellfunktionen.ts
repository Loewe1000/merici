// Jahrgang 12/13 · Kapitel 4 (alle eA): 4.1, 4.2 und Streifzug Splines
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP4.md.

import type { BlockDef } from "../types";
import { abschnBlocks1 } from "./util-k12-k4a-abschn1";
import { abschnBlocks2 } from "./util-k12-k4a-abschn2";
import { trasseBlocks } from "./util-k12-k4a-trasse";
import { modfkt1Blocks } from "./util-k12-k4a-modfkt1";
import { modfkt2Blocks } from "./util-k12-k4a-modfkt2";
import { modfkt3Blocks } from "./util-k12-k4a-modfkt3";
import { splineBlocks } from "./util-k12-k4a-spline";

export const k12AbschnittModellBlocks: BlockDef[] = [...abschnBlocks1, ...abschnBlocks2, ...trasseBlocks, ...modfkt1Blocks, ...modfkt2Blocks, ...modfkt3Blocks, ...splineBlocks];
