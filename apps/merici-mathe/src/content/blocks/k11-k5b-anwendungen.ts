// Klasse 11 · Kapitel 5 Untersuchen von Funktionen (5.5–5.7, Streifzug)
// Siehe docs/AUFGABEN-LEITFADEN.md, docs/KATALOG-KLASSE-11.md und scratchpad k11/DESIGN-KAP5.md.
// Die Generatoren liegen in util-k11-k5b-kurvendisk.ts (5.5), -sach.ts (5.6), -extremwert.ts (5.7), -stetig.ts (Streifzug); Helfer in util-k11-k5b.ts und util-k11-k5.ts.

import type { BlockDef } from "../types";
import { kurvendiskBlocks } from "./util-k11-k5b-kurvendisk";
import { sachBlocks } from "./util-k11-k5b-sach";
import { extremwertBlocks } from "./util-k11-k5b-extremwert";
import { extremwert2Blocks } from "./util-k11-k5b-extremwert2";
import { stetigBlocks } from "./util-k11-k5b-stetig";
import { texFixBlocks } from "./util-texfix";

export const k11AnwendungenBlocks: BlockDef[] = texFixBlocks([...kurvendiskBlocks, ...sachBlocks, ...extremwertBlocks, ...extremwert2Blocks, ...stetigBlocks]);
