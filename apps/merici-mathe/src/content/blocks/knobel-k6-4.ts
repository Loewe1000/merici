// Klasse 6 · Kapitel 4 · Abschnitt „Knobeln und Spielen“ (fakultativ): Rätsel zum Multiplizieren und Dividieren von Brüchen und Dezimalzahlen, je Übung eine Datei in knobel-k6-raetsel.

import type { BlockDef } from "../types";
import { hundUndKekse } from "./knobel-k6-raetsel/hund-und-kekse";
import { kommafloehe } from "./knobel-k6-raetsel/kommafloehe";
import { kuchen } from "./knobel-k6-raetsel/kuchen";
import { plusOderMal } from "./knobel-k6-raetsel/plus-oder-mal";
import { zweiKnoepfe } from "./knobel-k6-raetsel/zwei-knoepfe";

export const k6Knobel4Blocks: BlockDef[] = [
  zweiKnoepfe,
  kommafloehe,
  plusOderMal,
  kuchen,
  hundUndKekse,
];
