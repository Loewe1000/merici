// Jahrgang 12/13 · Kapitel 1 LGS (1.1, 1.2)
// Siehe docs/AUFGABEN-LEITFADEN.md, docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP1.md.
// Die Generatoren liegen in util-k12-k1a-b1.ts (1.1: Stufenform bis Eliminationsschritt), -b2.ts (1.1: von Hand bis Sachaufgabe)
// und -b3.ts (1.2: Lösbarkeit); gemeinsame Bausteine in util-k12-k1a.ts.

import type { BlockDef } from "../types";
import { gaussB1 } from "./util-k12-k1a-b1";
import { gaussB2 } from "./util-k12-k1a-b2";
import { gaussB3 } from "./util-k12-k1a-b3";
import { gaussB4 } from "./util-k12-k1a-b4";
import { gaussB5 } from "./util-k12-k1a-b5";
import { gaussB6 } from "./util-k12-k1a-b6";

export const k12GaussBlocks: BlockDef[] = [...gaussB1, ...gaussB2, ...gaussB3, ...gaussB4, ...gaussB5, ...gaussB6];
