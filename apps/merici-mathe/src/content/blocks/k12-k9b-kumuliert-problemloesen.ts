// Jahrgang 12/13 · Kapitel 9 (gA und eA): 9.4 kumulierte Wahrscheinlichkeiten, 9.5 Problemlösen, 9.6 (Zahlenblöcke)
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP9.md.

import type { BlockDef } from "../types";
import { ereignisBlock, umformenBlock, tabelleBlock } from "./util-k12-k9b-kum1";
import { rechnerBlock, sachBlock, reihenfolgeBlock } from "./util-k12-k9b-kum2";
import { ansatzBlock, nGegBlock, nTabelleBlock } from "./util-k12-k9b-prob1";
import { pBlock, kBlock } from "./util-k12-k9b-prob2";
import { ketteBlock, entscheidungBlock } from "./util-k12-k9b-prob3";
import { abhaengigkeitBlock, erwartungswertBlock, varianzBlock, rueckwaertsBlock } from "./util-k12-k9b-kenn";

export const k12KumuliertProblemBlocks: BlockDef[] = [ereignisBlock, umformenBlock, tabelleBlock, rechnerBlock, sachBlock, reihenfolgeBlock, ansatzBlock, nGegBlock, nTabelleBlock, pBlock, kBlock, ketteBlock, entscheidungBlock, abhaengigkeitBlock, erwartungswertBlock, varianzBlock, rueckwaertsBlock];
