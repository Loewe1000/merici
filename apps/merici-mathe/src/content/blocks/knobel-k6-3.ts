// Klasse 6 · Kapitel 3 · Abschnitt „Knobeln und Spielen“ (fakultativ): Rätsel zu Kreis und Winkel, je Übung eine Datei in knobel-k6-raetsel.

import type { BlockDef } from "../types";
import { raederwerkRaetsel } from "./knobel-k6-raetsel/raederwerk";
import { schablone } from "./knobel-k6-raetsel/schablone";
import { schatzsuche } from "./knobel-k6-raetsel/schatzsuche";
import { uhrOhneZahlen } from "./knobel-k6-raetsel/uhr-ohne-zahlen";

export const k6Knobel3Blocks: BlockDef[] = [
  uhrOhneZahlen,
  schatzsuche,
  schablone,
  raederwerkRaetsel,
];
