// Klasse 8 · Kapitel 3 · Terme: Knobelaufgaben. Jedes Rätsel liegt in einer eigenen Datei unter knobel-k8-raetsel.

import type { BlockDef } from "../types";
import { beet } from "./knobel-k8-raetsel/beet";
import { fliesen } from "./knobel-k8-raetsel/fliesen";
import { vierEcken } from "./knobel-k8-raetsel/vier-ecken";

export const k8Knobel3Blocks: BlockDef[] = [vierEcken, fliesen, beet];
