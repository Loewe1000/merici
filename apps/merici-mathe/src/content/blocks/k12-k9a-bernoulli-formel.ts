// Jahrgang 12/13 · Kapitel 9 (gA und eA): 9.1 Bernoulli-Experimente, 9.2 Binomialkoeffizienten, 9.3 Formel von Bernoulli
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP9.md.

import type { BlockDef } from "../types";
import { ketteBlock, parameterBlock, ergebnisseBlock, pfadBlock, naehrungBlock } from "./util-k12-k9a-b1";
import { pfadeBlock, herleitungBlock, formelBlock, rechnerBlock } from "./util-k12-k9a-b2";
import { eigenschaftenBlock, auswahlBlock, laplaceBlock } from "./util-k12-k9a-b2b";
import { faktorenBlock, termBlock, exaktBlock } from "./util-k12-k9a-b3";
import { rechnerBlock as formRechnerBlock, tabelleBlock, fehlersucheBlock } from "./util-k12-k9a-b3b";

export const k12BernoulliFormelBlocks: BlockDef[] = [ketteBlock, parameterBlock, ergebnisseBlock, pfadBlock, naehrungBlock, pfadeBlock, herleitungBlock, formelBlock, rechnerBlock, eigenschaftenBlock, auswahlBlock, laplaceBlock, faktorenBlock, termBlock, exaktBlock, formRechnerBlock, tabelleBlock, fehlersucheBlock];
