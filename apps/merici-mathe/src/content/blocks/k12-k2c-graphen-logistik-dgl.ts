// Jahrgang 12/13 · Kapitel 2 (2.7, 2.9, 2.10)
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP2.md.

import type { BlockDef } from "../types";
import { ef1Blocks } from "./util-k12-k2c-ef1";
import { ef2Blocks } from "./util-k12-k2c-ef2";
import { ef3Blocks } from "./util-k12-k2c-ef3";
import { dglBlocks } from "./util-k12-k2c-dgl";
import { logBlocks } from "./util-k12-k2c-log";
import { withCardGuidance } from "./util-k12-k2a-b5";

/** Fehlerkarten um Regel, nächsten Handgriff und Kurztext ergänzen (mistakes, taskKey-neutral) */
const withCards = (b: BlockDef): BlockDef => ({ ...b, generate: (level, rng) => withCardGuidance(b.generate(level, rng)) });

export const k12GraphenLogistikBlocks: BlockDef[] = [...ef1Blocks, ...ef2Blocks, ...ef3Blocks, ...logBlocks, ...dglBlocks].map(withCards);
