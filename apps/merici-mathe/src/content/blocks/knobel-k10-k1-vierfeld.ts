// Klasse 10 · Kapitel 1 · Knobeln und Spielen (fakultativ): Knobelaufgaben zu Vierfeldertafeln.
// Jedes Rätsel liegt in einer eigenen Datei unter knobel-k10-raetsel.

import type { BlockDef } from "../types";
import { vfSimpson } from "./knobel-k10-raetsel/simpson";
import { vfSpamfilter } from "./knobel-k10-raetsel/spamfilter";
import { vfUnabhaengig } from "./knobel-k10-raetsel/vf-unabhaengig";
import { vfFehlt } from "./knobel-k10-raetsel/vf-fehlt";

export const knobelK10VierfeldBlocks: BlockDef[] = [
  vfSimpson,
  vfSpamfilter,
  vfUnabhaengig,
  vfFehlt,
];
