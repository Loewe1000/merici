// Jahrgang 12/13 · Kapitel 3 (3.4, 3.5)
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP3.md.
// Generatoren: util-k12-k3b-a.ts (3.4 Teil 1) … ; gemeinsame Bausteine util-k12-k3.ts (Stammfunktion, exakte Integrale), util-k12-k3b.ts.

import type { BlockDef } from "../types";
import { deepMinus } from "./util-k12-k2a";
import { k12StammfPart1 } from "./util-k12-k3b-a";
import { k12StammfPart2Partial } from "./util-k12-k3b-b";
import { k12StammfPart3 } from "./util-k12-k3b-c";
import { k12FlaechenPart1 } from "./util-k12-k3b-d";
import { k12FlaechenPart2 } from "./util-k12-k3b-e";
import { k12FlaechenPart3 } from "./util-k12-k3b-f";

/** Lesetexte: Bindestrich vor Zahlen wird zum Minuszeichen (außerhalb von Formeln) */
const withMinus = (b: BlockDef): BlockDef => ({ ...b, generate: (level, rng) => deepMinus(robust(b, level, rng)) });
/** Zufallsdraws, bei denen die exakte Rechnung nicht aufgeht (Brüche zu groß, Definitionslücke), werden neu gezogen */
function robust(b: BlockDef, level: Parameters<BlockDef["generate"]>[0], rng: Parameters<BlockDef["generate"]>[1]): ReturnType<BlockDef["generate"]> {
  let last: unknown = null;
  for (let i = 0; i < 40; i++) { try { return b.generate(level, rng); } catch (e) { last = e; } }
  throw last;
}

export const k12StammfunktionenBlocks: BlockDef[] = [...k12StammfPart1, ...k12StammfPart2Partial, ...k12StammfPart3, ...k12FlaechenPart1, ...k12FlaechenPart2, ...k12FlaechenPart3].map(withMinus);
