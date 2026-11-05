// Jahrgang 12/13 · Kapitel 10 (eA): 10.1 Normalverteilung (+ Glockenform, Histogramm)
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP10.md.

import type { BlockDef } from "../types";
import { diskretStetigBlock, glockenkurveBlock, ereignisFlaecheBlock } from "./util-k12-k10a-1";
import { naeherungParameterBlock, stetigkeitskorrekturBlock, naeherungRechnenBlock, glockenfunktionBlock } from "./util-k12-k10a-3";
import { glockenformBlock, histogrammDichteBlock } from "./util-k12-k10a-4";
import { sigmaRegelnBlock, rechnerBlock, intervallUmkehrBlock, muSigmaBlock } from "./util-k12-k10a-2";

export const k12NormalverteilungBlocks: BlockDef[] = [diskretStetigBlock, glockenkurveBlock, ereignisFlaecheBlock, sigmaRegelnBlock, rechnerBlock, intervallUmkehrBlock, muSigmaBlock, naeherungParameterBlock, stetigkeitskorrekturBlock, naeherungRechnenBlock, glockenfunktionBlock, glockenformBlock, histogrammDichteBlock];
