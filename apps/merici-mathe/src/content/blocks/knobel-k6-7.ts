// Klasse 6 · Kapitel 7 · Abschnitt „Knobeln und Spielen“ (fakultativ): Rätsel zu Daten, Kennwerten und Zufall, je Übung eine Datei in knobel-k6-raetsel.

import type { BlockDef } from "../types";
import { beideBesser } from "./knobel-k6-raetsel/beide-besser";
import { imGleichgewicht } from "./knobel-k6-raetsel/im-gleichgewicht";
import { wuerfelduell } from "./knobel-k6-raetsel/wuerfelduell";

export const k6Knobel7Blocks: BlockDef[] = [
  imGleichgewicht,
  wuerfelduell,
  beideBesser,
];
