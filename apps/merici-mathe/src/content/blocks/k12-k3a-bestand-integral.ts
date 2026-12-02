// Jahrgang 12/13 · Kapitel 3 (3.1–3.3, Streifzug)
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP3.md.
// Generatoren: util-k12-k3a-b1.ts / -b1b.ts (3.1), -b2.ts (3.2), -b3.ts / -b3b.ts (3.3), -b4.ts (Streifzug); Bausteine util-k12-k3a.ts.

import type { BlockDef } from "../types";
import { deepMinus } from "./util-k12-k2a";
import { k12K3aPart1 } from "./util-k12-k3a-b1";
import { k12K3aPart1b } from "./util-k12-k3a-b1b";
import { k12K3aPart2 } from "./util-k12-k3a-b2";
import { k12K3aPart2b } from "./util-k12-k3a-b2b";
import { k12K3aPart3 } from "./util-k12-k3a-b3";
import { k12K3aPart3b } from "./util-k12-k3a-b3b";
import { k12K3aPart4 } from "./util-k12-k3a-b4";

/** Lesetexte: Bindestrich vor Zahlen wird zum Minuszeichen (außerhalb von Formeln) */
const withMinus = (b: BlockDef): BlockDef => ({ ...b, generate: (level, rng) => deepMinus(b.generate(level, rng)) });

export const k12BestandIntegralBlocks: BlockDef[] = [...k12K3aPart1, ...k12K3aPart1b, ...k12K3aPart2, ...k12K3aPart2b, ...k12K3aPart3, ...k12K3aPart3b, ...k12K3aPart4].map(withMinus);
