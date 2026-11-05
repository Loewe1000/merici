// Klasse 11 · Kapitel 5 Untersuchen von Funktionen (5.1–5.4)
// Siehe docs/AUFGABEN-LEITFADEN.md, docs/KATALOG-KLASSE-11.md und scratchpad k11/DESIGN-KAP5.md.
// Die Generatoren liegen in util-k11-k5a-mono.ts (5.1), -extrem.ts (5.2), -nachweis.ts (5.3), -wende.ts (5.4); Helfer in util-k11-k5.ts.

import type { BlockDef } from "../types";
import { monoBlocks } from "./util-k11-k5a-mono";
import { extremBlocks } from "./util-k11-k5a-extrem";
import { nachweisBlocks } from "./util-k11-k5a-nachweis";
import { wendeBlocks } from "./util-k11-k5a-wende";
import { texFixBlocks } from "./util-texfix";

export const k11ExtremBlocks: BlockDef[] = texFixBlocks([...monoBlocks, ...extremBlocks, ...nachweisBlocks, ...wendeBlocks]);
