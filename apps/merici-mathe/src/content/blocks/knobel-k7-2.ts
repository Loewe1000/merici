// Klasse 7 · Kapitel 2 · Abschnitt „Knobeln und Spielen“ (fakultativ): Rätsel zur Prozentrechnung, je Übung eine Datei in knobel-k7-raetsel.

import type { BlockDef } from "../types";
import { drachengold } from "./knobel-k7-raetsel/drachengold";
import { mitVierzigProzent } from "./knobel-k7-raetsel/mit-40-prozent";
import { umfrage } from "./knobel-k7-raetsel/umfrage";
import { zeitungsente } from "./knobel-k7-raetsel/zeitungsente";
import { zweiZettel } from "./knobel-k7-raetsel/zwei-zettel";

export const k7Knobel2Blocks: BlockDef[] = [
  umfrage,
  zweiZettel,
  drachengold,
  zeitungsente,
  mitVierzigProzent,
];
