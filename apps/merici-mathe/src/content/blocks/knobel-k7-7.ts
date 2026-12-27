// Klasse 7 · Kapitel 7 · Abschnitt „Knobeln und Spielen“: Rätsel zu Gleichungen, je eine Datei in knobel-k7-raetsel/.

import { zaubertrick } from "./knobel-k7-raetsel/zaubertrick";
import { werStehtAuf } from "./knobel-k7-raetsel/wer-steht-auf";
import { hoelzchen } from "./knobel-k7-raetsel/hoelzchen";
import { koffer } from "./knobel-k7-raetsel/koffer";
import { blitzlicht } from "./knobel-k7-raetsel/blitzlicht";
import type { BlockDef } from "../types";

export const k7Knobel7Blocks: BlockDef[] = [
  zaubertrick,
  werStehtAuf,
  hoelzchen,
  blitzlicht,
  koffer,
];

