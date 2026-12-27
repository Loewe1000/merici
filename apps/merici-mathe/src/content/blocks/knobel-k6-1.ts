// Klasse 6 · Kapitel 1 · Abschnitt „Knobeln und Spielen“ (fakultativ): Rätsel zu Brüchen, Prozenten, Mischungen und Dezimalzahlen, je Übung eine Datei in knobel-k6-raetsel.

import type { BlockDef } from "../types";
import { bildformat } from "./knobel-k6-raetsel/bildformat";
import { brotFuerAlle } from "./knobel-k6-raetsel/brot-fuer-alle";
import { preisAchterbahn } from "./knobel-k6-raetsel/preis-achterbahn";
import { schorle } from "./knobel-k6-raetsel/schorle";
import { torwand } from "./knobel-k6-raetsel/torwand";
import { voegel } from "./knobel-k6-raetsel/voegel";

export const k6Knobel1Blocks: BlockDef[] = [
  brotFuerAlle,
  torwand,
  preisAchterbahn,
  schorle,
  voegel,
  bildformat,
];
