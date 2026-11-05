// Jahrgang 12/13 · Kapitel 8 (gA und eA): 8.3 Varianz, 8.4 Vierfeldertafel/bedingte Wahrscheinlichkeit
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP8.md.
// Generatoren: util-k12-k8b-var1.ts / -var2.ts (8.3), -bed1.ts / -bed2.ts / -bed3.ts (8.4); Bausteine util-k12-k8b.ts, util-k12-k8-tafel.ts.

import type { BlockDef } from "../types";
import { deepMinus } from "./util-k12-k2a";
import { k8bVar1 } from "./util-k12-k8b-var1";
import { k8bVar2 } from "./util-k12-k8b-var2";
import { k8bBed1 } from "./util-k12-k8b-bed1";
import { k8bBed2 } from "./util-k12-k8b-bed2";
import { k8bBed3 } from "./util-k12-k8b-bed3";

/** Lesetexte: Bindestrich vor Zahlen wird zum Minuszeichen (außerhalb von Formeln) */
const withMinus = (b: BlockDef): BlockDef => ({ ...b, generate: (level, rng) => deepMinus(b.generate(level, rng)) });

export const k12VarianzBedingtBlocks: BlockDef[] = [...k8bVar1, ...k8bVar2, ...k8bBed1, ...k8bBed2, ...k8bBed3].map(withMinus);
