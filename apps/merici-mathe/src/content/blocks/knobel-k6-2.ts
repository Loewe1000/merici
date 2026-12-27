// Klasse 6 · Kapitel 2 · Abschnitt „Knobeln und Spielen“ (fakultativ): Rätsel zum Addieren und Subtrahieren von Brüchen und Dezimalzahlen, je Übung eine Datei in knobel-k6-raetsel.

import type { BlockDef } from "../types";
import { bruchmauer } from "./knobel-k6-raetsel/bruchmauer";
import { buntesFenster } from "./knobel-k6-raetsel/buntes-fenster";
import { kleingeld } from "./knobel-k6-raetsel/kleingeld";
import { krugOhneStrich } from "./knobel-k6-raetsel/krug-ohne-strich";
import { ungenaueWaage } from "./knobel-k6-raetsel/ungenaue-waage";

export const k6Knobel2Blocks: BlockDef[] = [
  bruchmauer,
  buntesFenster,
  ungenaueWaage,
  krugOhneStrich,
  kleingeld,
];
