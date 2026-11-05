// Klasse 11 · Kapitel 2 Funktionen (2.4, 2.5, Streifzug Umkehrfunktion)
// Siehe docs/AUFGABEN-LEITFADEN.md, docs/KATALOG-KLASSE-11.md und scratchpad k11/DESIGN-KAP*.md.
// Die Blöcke liegen in util-k11-k2b-wurzel.ts (2.4), util-k11-k2b-param.ts (2.5) und util-k11-k2b-umkehr.ts (Streifzug).

import type { BlockDef } from "../types";
import { paramBlocksA } from "./util-k11-k2b-param";
import { paramBlocksB } from "./util-k11-k2b-param2";
import { umkehrBlocks } from "./util-k11-k2b-umkehr";
import { wurzelBlocks } from "./util-k11-k2b-wurzel";
import { texFixBlocks } from "./util-texfix";

export const k11WurzelParamBlocks: BlockDef[] = texFixBlocks([...wurzelBlocks, ...paramBlocksA, ...paramBlocksB, ...umkehrBlocks]);
