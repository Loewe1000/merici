// Jahrgang 12/13 · Kapitel 8 (gA und eA): 8.5 Unabhängigkeit, 8.6 Simulation, Streifzug Bayes
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP8.md.

import type { BlockDef } from "../types";
import { baumBlock, pruefenBlock, vierfeldBlock, modellBlock } from "./util-k12-k8c-u1";
import { zufallszahlenBlock, planBlock, ergebnisBlock } from "./util-k12-k8c-s1";
import { kenngroessenBlock, beurteilenBlock } from "./util-k12-k8c-s2";
import { gesamtBlock, posterioriBlock, folgeBlock } from "./util-k12-k8c-b1";
import { lernenBlock, aequivalenzBlock, kausalBlock, beguenstigungBlock } from "./util-k12-k8c-u2";

export const k12UnabhSimulBayesBlocks: BlockDef[] = [baumBlock, pruefenBlock, vierfeldBlock, modellBlock, lernenBlock, aequivalenzBlock, kausalBlock, beguenstigungBlock, zufallszahlenBlock, planBlock, ergebnisBlock, kenngroessenBlock, beurteilenBlock, gesamtBlock, posterioriBlock, folgeBlock];
