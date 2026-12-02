// Jahrgang 12/13 · Kapitel 2 (2.5, 2.6, 2.8)
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP2.md.
// Die Generatoren liegen in util-k12-k2b-prod.ts (+ prod2), -elog.ts (+ elog2), -begr.ts (+ begr2); Bausteine in util-k12-k2b.ts.

import type { BlockDef } from "../types";
import { prodBlocks } from "./util-k12-k2b-prod";
import { prod2Blocks } from "./util-k12-k2b-prod2";
import { elogBlocks } from "./util-k12-k2b-elog";
import { elog2Blocks } from "./util-k12-k2b-elog2";
import { begrBlocks } from "./util-k12-k2b-begr";
import { begr2Blocks } from "./util-k12-k2b-begr2";
import { withCardGuidance } from "./util-k12-k2a-b5";

/** Fehlerkarten um Regel, nächsten Handgriff und Kurztext ergänzen (mistakes, taskKey-neutral) */
const withCards = (b: BlockDef): BlockDef => ({ ...b, generate: (level, rng) => withCardGuidance(b.generate(level, rng)) });

export const k12ProduktGleichungBlocks: BlockDef[] = [...prodBlocks, ...prod2Blocks, ...elogBlocks, ...elog2Blocks, ...begrBlocks, ...begr2Blocks].map(withCards);
