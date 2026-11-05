// Jahrgang 12/13 · Kapitel 3 (3.6–3.8, alle eA): Integralfunktionen, Rotationskörper, uneigentliche Integrale
// Siehe docs/KATALOG-KLASSE-12.md, docs/EAGA.md und scratchpad q/DESIGN-KAP3.md.

import type { BlockDef } from "../types";
import { intfktBlocks1 } from "./util-k12-k3c-intfkt1";
import { intfktBlocks2 } from "./util-k12-k3c-intfkt2";
import { intfktBlocks3 } from "./util-k12-k3c-intfkt3";
import { rotBlocks1 } from "./util-k12-k3c-rot1";
import { rotBlocks2 } from "./util-k12-k3c-rot2";
import { uneiBlocks1 } from "./util-k12-k3c-unei1";
import { uneiBlocks2 } from "./util-k12-k3c-unei2";

export const k12IntegralfunktionBlocks: BlockDef[] = [...intfktBlocks1, ...intfktBlocks2, ...intfktBlocks3, ...rotBlocks1, ...rotBlocks2, ...uneiBlocks1, ...uneiBlocks2];
